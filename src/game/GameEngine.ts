import * as THREE from 'three';
import { GLBAssetSystem } from './assets/GLBAssetSystem';
import { createProceduralTextures, TextureBundle } from './assets/ProceduralTextures';
import { SoundEngine } from './audio/SoundEngine';
import { InputManager } from './core/InputManager';
import { LightingRig } from './core/LightingRig';
import { ThirdPersonCamera } from './core/ThirdPersonCamera';
import { groundHeightAt, WorldTerrain } from './core/WorldTerrain';
import { EnemyManager } from './entities/EnemyManager';
import { ParticleSystem } from './entities/ParticleSystem';
import { PlayerController } from './entities/PlayerController';
import {
  EnemyArchetype,
  GamePhase,
  GameSettings,
  GLBCategory,
  ImportedAssetSummary,
  PlayerHudStats,
} from './types';

const BEST_SCORE_STORAGE_KEY = 'aetheria_best_score_v1';

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface EngineCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onHudUpdate: (stats: PlayerHudStats) => void;
  onContextLost?: (lost: boolean) => void;
}

export class GameEngine {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly thirdPersonCam: ThirdPersonCamera;
  public readonly input: InputManager;
  public readonly sound: SoundEngine;
  public readonly glbSystem: GLBAssetSystem;

  private textures: TextureBundle;
  private lighting: LightingRig;
  private terrain: WorldTerrain;
  private player: PlayerController;
  private enemyManager: EnemyManager;
  private particles: ParticleSystem;

  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private phase: GamePhase = 'menu';
  private settings: GameSettings = {
    controlMode: 'auto',
    audioEnabled: true,
    quality: 'high',
    cameraSensitivity: 1.0,
  };

  private score = 0;
  private bestScore = 0;
  private combo = 0;
  private comboTimer = 0;
  private wave = 1;
  private waveDelayTimer = 0;
  private kills = 0;
  private importedPropsCount = 0;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  // FPS & HUD throttle
  private hudEmitTimer = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const savedBest = Number(localStorage.getItem(BEST_SCORE_STORAGE_KEY) || '0');
    this.bestScore = Number.isFinite(savedBest) ? savedBest : 0;

    // 1. Renderer setup with Software WebGL Guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.classList.add('touch-none-zone');
    container.appendChild(this.renderer.domElement);

    // WebGL context loss safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.callbacks.onContextLost?.(false);
    });

    // 2. Scene, Lighting, Textures, World
    this.scene = new THREE.Scene();
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
    );
    this.lighting = new LightingRig(this.scene, this.renderer);

    this.terrain = new WorldTerrain(this.textures);
    this.scene.add(this.terrain.group);

    this.particles = new ParticleSystem();
    this.scene.add(this.particles.group);

    // 3. GLB System, Player, Enemies
    this.glbSystem = new GLBAssetSystem();
    this.player = new PlayerController(this.textures);
    this.scene.add(this.player.root);

    this.enemyManager = new EnemyManager(this.textures, this.glbSystem);
    this.scene.add(this.enemyManager.group);

    // 4. Camera, Input, Sound
    this.thirdPersonCam = new ThirdPersonCamera(width / Math.max(height, 1));
    this.thirdPersonCam.snapTo(this.player.root.position);

    this.sound = new SoundEngine();
    this.input = new InputManager();
    this.input.attach(this.renderer.domElement, {
      onPause: () => {
        if (this.phase === 'playing') {
          this.setPhase('paused');
        }
      },
      onPointerLockChange: () => {
        this.emitHudSnapshot();
      },
      isPlaying: () => this.phase === 'playing',
    });

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.thirdPersonCam.camera);
    }

    window.addEventListener('resize', this.handleResize);

    // Start loop
    this.clock.start();
    this.emitHudSnapshot();
    this.tick();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.thirdPersonCam.setAspect(w / Math.max(h, 1));
    this.renderer.setSize(w, h);
  };

  public updateSettings(next: GameSettings) {
    this.settings = { ...next };
    this.sound.enabled = next.audioEnabled;
    this.input.sensitivity = next.cameraSensitivity;

    if (!this.isSoftwareGl) {
      const cap = next.quality === 'high' ? 2 : 1.25;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      this.renderer.shadowMap.enabled = next.quality === 'high';
    }
  }

  public startNewGame() {
    this.sound.unlock();
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.wave = 1;
    this.kills = 0;
    this.waveDelayTimer = 0;

    this.player.reset();
    this.enemyManager.clearAll();
    this.particles.clear();

    for (const s of this.terrain.shrines) {
      s.purified = false;
      s.setPurified(false);
    }

    this.thirdPersonCam.yaw = 0;
    this.thirdPersonCam.pitch = 0.36;
    this.thirdPersonCam.snapTo(this.player.root.position);

    this.enemyManager.spawnWave(this.wave, this.player.root.position);
    this.setPhase('playing');
    this.emitHudSnapshot();
  }

  public resumeGame() {
    this.sound.unlock();
    this.setPhase('playing');
  }

  public pauseGame() {
    if (this.phase === 'playing') {
      this.input.exitPointerLock();
      this.setPhase('paused');
    }
  }

  private setPhase(phase: GamePhase) {
    this.phase = phase;
    if (phase !== 'playing') {
      this.input.exitPointerLock();
    }
    this.callbacks.onPhaseChange(phase);
    this.emitHudSnapshot();
  }

  /**
   * Imports a .glb / .gltf File into the modular asset registry and places/swaps it live.
   */
  public async importGLBFile(
    file: File,
    category: GLBCategory,
    targetArchetype?: EnemyArchetype,
  ): Promise<ImportedAssetSummary> {
    const model = await this.glbSystem.loadFromFile(file, category, targetArchetype);

    if (category === 'player') {
      this.player.applyGLBModel(this.glbSystem);
    } else if (category === 'monster') {
      this.enemyManager.refreshArchetypeModels(targetArchetype ?? 'golem');
    } else {
      // Place imported prop cleanly near player in the world
      const inst = this.glbSystem.instantiate(model);
      const angle = this.player.root.rotation.y;
      const px = this.player.root.position.x + Math.sin(angle) * 3.8;
      const pz = this.player.root.position.z + Math.cos(angle) * 3.8;
      const rad = Math.max(0.6, Math.min(2.4, Math.max(model.boundsSize.x, model.boundsSize.z) * 0.42));
      this.terrain.addImportedProp(inst.group, px, pz, rad);
      this.importedPropsCount += 1;
    }

    this.emitHudSnapshot();
    return {
      id: model.id,
      name: model.name,
      category: model.category,
      animationNames: model.animations.map((a) => a.name),
      targetArchetype,
    };
  }

  public restoreProceduralPlayer() {
    this.glbSystem.clearPlayerOverride();
    this.player.restoreProceduralModel();
    this.emitHudSnapshot();
  }

  public restoreProceduralMonsters() {
    this.glbSystem.clearMonsterOverride();
    (['golem', 'stalker', 'sentinel'] as EnemyArchetype[]).forEach((arch) =>
      this.enemyManager.refreshArchetypeModels(arch),
    );
    this.emitHudSnapshot();
  }

  private isNearCorruptedShrine(): (typeof this.terrain.shrines)[0] | null {
    const px = this.player.root.position.x;
    const pz = this.player.root.position.z;
    for (const s of this.terrain.shrines) {
      if (s.purified) continue;
      if (Math.hypot(px - s.x, pz - s.z) < 3.6) {
        return s;
      }
    }
    return null;
  }

  private addScore(points: number) {
    this.combo += 1;
    this.comboTimer = 4.2;
    const mult = 1 + Math.min(this.combo - 1, 8) * 0.25;
    this.score += Math.round(points * mult);
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(this.bestScore));
    }
  }

  private stepSimulation(dt: number) {
    this.elapsed += dt;
    this.terrain.update(this.elapsed);
    this.particles.update(dt);

    if (this.phase === 'menu') {
      // Gentle scenic orbit around the sanctuary dais
      const orbitAngle = this.elapsed * 0.18;
      this.thirdPersonCam.camera.position.set(
        Math.sin(orbitAngle) * 14,
        5.8,
        Math.cos(orbitAngle) * 14,
      );
      this.thirdPersonCam.camera.lookAt(0, 1.4, 0);
      this.lighting.followTarget(0, 0, 0);
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Consume input & update camera
    const inputState = this.input.consumeState();
    this.thirdPersonCam.addInput(
      inputState.lookDeltaX,
      inputState.lookDeltaY,
      inputState.zoomDelta,
    );

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Check Shrine interaction
    const nearbyShrine = this.isNearCorruptedShrine();
    if (nearbyShrine && inputState.interactPressed) {
      nearbyShrine.purified = true;
      nearbyShrine.setPurified(true);
      this.sound.playShrinePurify();
      this.player.heal(35);
      this.addScore(450);
      this.particles.spawnShockwave(
        new THREE.Vector3(nearbyShrine.x, nearbyShrine.y, nearbyShrine.z),
        0x38bdf8,
        7.5,
      );
      this.particles.spawnBurst(
        new THREE.Vector3(nearbyShrine.x, nearbyShrine.y + 2.1, nearbyShrine.z),
        0x38bdf8,
        20,
        6.5,
      );
      this.thirdPersonCam.triggerShake(0.22);

      // Check victory condition: all 3 shrines purified!
      if (this.terrain.shrines.every((s) => s.purified)) {
        this.addScore(1000);
        this.setPhase('victory');
      }
    }

    // Update Player
    this.player.update(
      dt,
      this.elapsed,
      inputState,
      this.thirdPersonCam.yaw,
      this.terrain,
      this.sound,
      this.particles,
      (attackEvt) => {
        this.enemyManager.handlePlayerAttack(
          attackEvt,
          this.sound,
          this.particles,
          (killData) => {
            this.kills += 1;
            this.addScore(killData.score);
          },
          () => {
            this.thirdPersonCam.triggerShake(attackEvt.isSkill ? 0.34 : 0.16);
          },
        );
      },
    );

    // Update Enemies
    this.enemyManager.update(
      dt,
      this.elapsed,
      this.thirdPersonCam.camera,
      this.player,
      this.terrain,
      this.sound,
      this.particles,
      () => {
        this.thirdPersonCam.triggerShake(0.32);
        if (this.player.hp <= 0) {
          this.setPhase('gameover');
        }
      },
      (kind) => {
        if (kind === 'aether') this.addScore(60);
      },
    );

    // Wave progression
    if (this.enemyManager.aliveCount === 0 && this.phase === 'playing') {
      if (this.waveDelayTimer <= 0) {
        this.waveDelayTimer = 2.4;
      } else {
        this.waveDelayTimer -= dt;
        if (this.waveDelayTimer <= 0) {
          this.wave += 1;
          this.enemyManager.spawnWave(this.wave, this.player.root.position);
        }
      }
    }

    // Camera & Light follow
    this.thirdPersonCam.update(
      dt,
      this.player.root.position,
      this.player.isSprinting,
      this.terrain.cameraColliders,
    );

    const pPos = this.player.root.position;
    this.lighting.followTarget(pPos.x, pPos.y, pPos.z);

    // Ensure groundHeightAt reference stays smooth on spawn/props
    void groundHeightAt;
  }

  private emitHudSnapshot() {
    const shrinesPurified = this.terrain.shrines.filter((s) => s.purified).length;
    const golemOverride = this.glbSystem.getMonsterOverride('golem');
    const stalkerOverride = this.glbSystem.getMonsterOverride('stalker');
    const sentinelOverride = this.glbSystem.getMonsterOverride('sentinel');
    const anyMonster = golemOverride ?? stalkerOverride ?? sentinelOverride;

    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      skillCooldown: Number(this.player.skillCooldown.toFixed(1)),
      skillMaxCooldown: this.player.skillMaxCooldown,
      score: this.score,
      bestScore: this.bestScore,
      combo: this.combo,
      comboTimer: this.comboTimer,
      wave: this.wave,
      enemiesRemaining: this.enemyManager.aliveCount,
      shrinesPurified,
      totalShrines: this.terrain.shrines.length,
      kills: this.kills,
      nearShrinePrompt: Boolean(this.isNearCorruptedShrine()),
      isPointerLocked: this.input.isPointerLocked,
      playerModelLabel: this.player.modelLabel,
      monsterOverrideLabel: anyMonster ? anyMonster.name : null,
      importedPropsCount: this.importedPropsCount,
      fps: this.currentFps,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05); // Cap delta for physics stability

    this.fpsFrames += 1;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.thirdPersonCam.camera);

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);

    this.input.dispose();
    this.sound.dispose();
    this.enemyManager.dispose();
    this.particles.dispose();
    this.lighting.dispose();
    this.textures.dispose();
    this.glbSystem.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
