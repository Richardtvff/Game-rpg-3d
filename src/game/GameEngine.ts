import * as THREE from 'three';
import { getSkinConfig } from './assets/CustomizationCatalog';
import { GLBAssetSystem } from './assets/GLBAssetSystem';
import { createProceduralTextures, TextureBundle } from './assets/ProceduralTextures';
import { SoundEngine } from './audio/SoundEngine';
import { InputManager } from './core/InputManager';
import { LightingRig } from './core/LightingRig';
import { PhotoModeController } from './core/PhotoModeController';
import { ThirdPersonCamera } from './core/ThirdPersonCamera';
import { getZoneAt, groundHeightAt, WorldTerrain } from './core/WorldTerrain';
import { EnemyManager } from './entities/EnemyManager';
import { ParticleSystem } from './entities/ParticleSystem';
import { PlayerController } from './entities/PlayerController';
import { getItemById, rollChestLoot } from './rpg/ItemCatalog';
import { getMerchantStockKey, MERCHANTS_CATALOG } from './rpg/MerchantsCatalog';
import { getImplementedMonsterSpecies } from './rpg/MonsterCatalog';
import {
  addItemToInventory,
  applyQuestEvent,
  computeCharacterAttributes,
  countItemQuantity,
  discardInventorySlot,
  discoverZoneInProfile,
  grantXpToProfile,
  moveOrSwapInventorySlot,
  removeItemFromInventory,
  splitInventoryStack,
} from './rpg/ProgressionSystem';
import { QUEST_CATALOG } from './rpg/QuestCatalog';
import {
  ACTIVE_SKILLS_CATALOG,
  getSkillDef,
  getSpecializationDef,
} from './rpg/SkillsCatalog';
import { saveService } from './services/SaveService';
import {
  ActiveSkillHudInfo,
  ActiveSkillId,
  ClassSpecializationId,
  EquipSlot,
  FloatingCombatTextEvent,
  GamePhase,
  GameSettings,
  GLBCategory,
  ImportedAssetSummary,
  MerchantId,
  MonsterSpeciesId,
  NpcSummary,
  PhotoModeSettings,
  PlayerCustomization,
  PlayerHudStats,
  PlayerRpgProfile,
  RpgAttributes,
  WorldZoneId,
} from './types';
import { BIOME_DEFINITIONS } from './world/BiomeSystem';
import { getBiomeAt } from './world/WorldNoise';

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
  onRpgUpdate?: (profile: PlayerRpgProfile, attributes: RpgAttributes) => void;
  onFloatingToast?: (evt: FloatingCombatTextEvent) => void;
  onOpenNpcDialogue?: (npc: NpcSummary) => void;
  onPhotoSettingsChange?: (settings: PhotoModeSettings) => void;
  onContextLost?: (lost: boolean) => void;
}

export class GameEngine {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly thirdPersonCam: ThirdPersonCamera;
  public readonly photoMode: PhotoModeController;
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
  private returnPhaseFromPhoto: GamePhase = 'playing';
  private customization: PlayerCustomization;
  private rpgProfile: PlayerRpgProfile;
  private attributes: RpgAttributes;
  private settings: GameSettings;

  private lobbyPreviewYaw = 0.15;
  private lobbySpinTimer = 0;

  private score = 0;
  private bestScore = 0;
  private combo = 0;
  private comboTimer = 0;
  private wave = 1;
  private waveDelayTimer = 0;
  private kills = 0;
  private importedPropsCount = 0;
  private lastZoneId: WorldZoneId = 'village';
  private toastIdCounter = 1;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  private hudEmitTimer = 0;
  private posSaveTimer = 0;
  private worldHour = 10.5;
  private ambientParticleTimer = 0;
  private frameAccumulator = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const defaultTouch =
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    const savedDoc = saveService.loadSync(defaultTouch);
    this.customization = savedDoc.customization;
    this.rpgProfile = savedDoc.rpg;
    this.settings = savedDoc.settings;
    this.bestScore = savedDoc.bestScore;
    this.attributes = this.computeCurrentAttributes();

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
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && this.settings.shadowQuality !== 'off';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.classList.add('touch-none-zone');
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.callbacks.onContextLost?.(false);
    });

    // 2. Scene, Lighting, Textures, Infinite Chunk World
    this.scene = new THREE.Scene();
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
      this.settings.textureQuality,
    );
    this.lighting = new LightingRig(this.scene, this.renderer);

    this.terrain = new WorldTerrain(this.textures, this.rpgProfile.harvestedNodes);
    this.scene.add(this.terrain.group);

    this.particles = new ParticleSystem();
    this.scene.add(this.particles.group);

    // 3. GLB System, Stylized Player, Enemies
    this.glbSystem = new GLBAssetSystem();
    this.player = new PlayerController(
      this.textures,
      this.customization,
      this.rpgProfile.equipped,
    );
    this.player.applyAttributes(this.attributes, true);
    this.scene.add(this.player.root);

    this.enemyManager = new EnemyManager(
      this.textures,
      this.glbSystem,
      this.rpgProfile.defeatedBosses ?? {},
    );
    this.scene.add(this.enemyManager.group);

    this.syncNpcMarkers();

    // 4. Camera, PhotoMode, Input, Sound
    this.thirdPersonCam = new ThirdPersonCamera(width / Math.max(height, 1));
    this.thirdPersonCam.camera.position.set(0, 1.82, 3.75);
    this.thirdPersonCam.camera.lookAt(0, 1.24, 0);

    this.photoMode = new PhotoModeController(
      this.renderer,
      this.scene,
      this.thirdPersonCam.camera,
      this.isSoftwareGl,
    );

    this.sound = new SoundEngine();
    this.input = new InputManager();
    this.input.attach(this.renderer.domElement, {
      onPause: () => {
        if (this.phase === 'playing') {
          this.pauseGame();
        } else if (this.phase === 'photo') {
          this.exitPhotoMode();
        }
      },
      onPointerLockChange: () => {
        this.emitHudSnapshot();
      },
      isPlaying: () => this.phase === 'playing',
    });

    this.updateSettings(this.settings);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.thirdPersonCam.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('beforeunload', this.handleBeforeUnload);

    this.clock.start();
    this.emitHudSnapshot();
    this.emitRpgUpdate();
    this.tick();
  }

  private computeCurrentAttributes(): RpgAttributes {
    return computeCharacterAttributes(
      this.customization.avatarId,
      this.rpgProfile.level,
      this.rpgProfile.equipped,
      this.rpgProfile.allocatedAttributes,
      this.rpgProfile.specialization,
    );
  }

  private handleBeforeUnload = () => {
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.rpgProfile = {
        ...this.rpgProfile,
        savedPosition: {
          x: Number(this.player.root.position.x.toFixed(2)),
          z: Number(this.player.root.position.z.toFixed(2)),
        },
        harvestedNodes: this.terrain.chunkManager.harvestedNodes,
      };
    }
    this.persistAll();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.thirdPersonCam.setAspect(w / Math.max(h, 1));
    this.renderer.setSize(w, h);
    this.photoMode.setSize(w, h);
  };

  private persistAll() {
    saveService.saveSync({
      schemaVersion: 2,
      updatedAtIso: new Date().toISOString(),
      accountId: 'local_offline_hero',
      customization: this.customization,
      rpg: this.rpgProfile,
      settings: this.settings,
      bestScore: this.bestScore,
    });
  }

  private emitToast(text: string, tone: FloatingCombatTextEvent['tone']) {
    this.callbacks.onFloatingToast?.({
      id: this.toastIdCounter++,
      text,
      tone,
    });
  }

  private emitRpgUpdate() {
    this.attributes = this.computeCurrentAttributes();
    this.player.applyAttributes(this.attributes, false);
    this.callbacks.onRpgUpdate?.(
      { ...this.rpgProfile },
      { ...this.attributes },
    );
  }

  private getNpcMarkerMap(): Record<string, 'none' | 'available' | 'turnin'> {
    const map: Record<string, 'none' | 'available' | 'turnin'> = {};
    for (const qDef of QUEST_CATALOG) {
      const state = this.rpgProfile.quests[qDef.id];
      if (!state) continue;
      if (state.status === 'ready') {
        map[qDef.giverNpcId] = 'turnin';
      } else if (
        state.status === 'available' &&
        map[qDef.giverNpcId] !== 'turnin' &&
        this.rpgProfile.level >= qDef.levelReq
      ) {
        map[qDef.giverNpcId] = 'available';
      }
    }
    return map;
  }

  private syncNpcMarkers() {
    this.terrain.syncNpcQuestMarkers(
      this.rpgProfile.quests,
      this.getNpcMarkerMap(),
    );
  }

  public getSettings(): GameSettings {
    return { ...this.settings };
  }

  public getRpgProfile(): { profile: PlayerRpgProfile; attributes: RpgAttributes } {
    return {
      profile: { ...this.rpgProfile },
      attributes: { ...this.attributes },
    };
  }

  private applyPixelRatioForSettings() {
    if (this.isSoftwareGl) return;
    const baseCap =
      this.settings.quality === 'high' ? 1.85 : 1.15;
    let dpr = Math.min(window.devicePixelRatio || 1, baseCap);
    if (this.settings.batterySaver) dpr = Math.min(dpr, 1.0);
    if (this.settings.dynamicResolution && this.currentFps < 36) {
      dpr = Math.max(0.75, dpr * 0.78);
    }
    this.renderer.setPixelRatio(dpr);
  }

  public updateSettings(next: GameSettings) {
    this.settings = { ...next };
    this.sound.setEnabled(next.audioEnabled);
    this.sound.masterVolume = next.masterVolume;
    this.input.sensitivity = next.cameraSensitivity;
    this.input.invertY = next.invertCameraY;

    this.terrain.chunkManager.setSettings(next.renderDistance, next.foliageDensity);
    this.lighting.setShadowQuality(next.shadowQuality, this.isSoftwareGl);
    this.enemyManager.setMaxEnemies(
      next.performancePreset === 'low'
        ? 10
        : next.performancePreset === 'medium'
          ? 14
          : 18,
    );

    if (!this.isSoftwareGl) {
      this.applyPixelRatioForSettings();
      this.photoMode.setSize(
        this.container.clientWidth || window.innerWidth,
        this.container.clientHeight || window.innerHeight,
      );
    }
    this.persistAll();
  }

  private getWorldTimeMeta(): { isNight: boolean; label: string } {
    const h = ((this.worldHour % 24) + 24) % 24;
    const isNight = h < 6 || h >= 19.5;
    const hh = Math.floor(h);
    const mm = Math.floor((h - hh) * 60);
    const period =
      h >= 5 && h < 7.5
        ? 'Amanhecer'
        : h >= 7.5 && h < 12
          ? 'Manhã'
          : h >= 12 && h < 17.5
            ? 'Tarde'
            : h >= 17.5 && h < 20
              ? 'Entardecer'
              : 'Noite';
    return {
      isNight,
      label: `${period} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    };
  }

  public startNewGame(useSavedPosition = true) {
    this.sound.unlock();
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.wave = 1;
    this.kills = 0;
    this.waveDelayTimer = 0;

    this.attributes = this.computeCurrentAttributes();
    const spawnPos = useSavedPosition ? this.rpgProfile.savedPosition : null;
    this.player.reset(this.attributes, spawnPos);
    this.enemyManager.clearAll();
    this.particles.clear();

    this.terrain.update(
      this.elapsed,
      this.player.root.position.x,
      this.player.root.position.z,
      this.getWorldTimeMeta().isNight,
    );

    for (const s of this.terrain.shrines) {
      s.purified = false;
      s.setPurified(false);
    }

    this.lastZoneId = getZoneAt(
      this.player.root.position.x,
      this.player.root.position.z,
    ).id;

    this.thirdPersonCam.yaw = Math.PI;
    this.thirdPersonCam.pitch = 0.34;
    this.thirdPersonCam.snapTo(this.player.root.position);

    this.enemyManager.spawnWorldRegions(this.wave, this.sound);
    this.syncNpcMarkers();
    this.setPhase('playing');
    this.emitHudSnapshot();
    this.emitRpgUpdate();
  }

  public respawnAtVillage() {
    this.sound.unlock();
    this.attributes = this.computeCurrentAttributes();
    this.player.reset(this.attributes, null);
    this.rpgProfile = { ...this.rpgProfile, savedPosition: null };
    this.lastZoneId = 'village';
    this.thirdPersonCam.yaw = Math.PI;
    this.thirdPersonCam.pitch = 0.34;
    this.thirdPersonCam.snapTo(this.player.root.position);
    this.setPhase('playing');
    this.emitHudSnapshot();
    this.persistAll();
    this.emitToast('Renascido na Vila de Aetheria', 'quest');
  }

  public resumeGame() {
    this.sound.unlock();
    this.setPhase('playing');
  }

  public pauseGame() {
    if (this.phase === 'playing') {
      this.rpgProfile = {
        ...this.rpgProfile,
        savedPosition: {
          x: Number(this.player.root.position.x.toFixed(2)),
          z: Number(this.player.root.position.z.toFixed(2)),
        },
        harvestedNodes: this.terrain.chunkManager.harvestedNodes,
      };
      this.persistAll();
      this.input.exitPointerLock();
      this.setPhase('paused');
    }
  }

  public enterPhotoMode() {
    if (this.phase === 'photo') return;
    this.sound.unlock();
    this.input.exitPointerLock();
    this.returnPhaseFromPhoto =
      this.phase === 'paused' ? 'playing' : this.phase;

    this.photoMode.activate(this.player.root.position, () => {
      this.callbacks.onPhotoSettingsChange?.({ ...this.photoMode.settings });
    });
    this.setPhase('photo');
    this.callbacks.onPhotoSettingsChange?.({ ...this.photoMode.settings });
  }

  public exitPhotoMode() {
    if (this.phase !== 'photo') return;
    this.photoMode.deactivate(58, 1.08);
    if (this.returnPhaseFromPhoto === 'playing') {
      this.thirdPersonCam.snapTo(this.player.root.position);
    }
    this.setPhase(this.returnPhaseFromPhoto);
  }

  public updatePhotoSettings(next: PhotoModeSettings) {
    this.photoMode.applySettings(next);
    this.callbacks.onPhotoSettingsChange?.({ ...this.photoMode.settings });
  }

  public focusPhotoOnHero() {
    this.photoMode.focusOnHero(this.player.root.position);
    this.callbacks.onPhotoSettingsChange?.({ ...this.photoMode.settings });
  }

  public captureScreenshot(): string {
    this.sound.unlock();
    this.sound.playShutter();
    return this.photoMode.captureScreenshotDataURL();
  }

  public returnToLobby() {
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.rpgProfile = {
        ...this.rpgProfile,
        savedPosition: {
          x: Number(this.player.root.position.x.toFixed(2)),
          z: Number(this.player.root.position.z.toFixed(2)),
        },
        harvestedNodes: this.terrain.chunkManager.harvestedNodes,
      };
    }
    if (this.phase === 'photo') {
      this.photoMode.deactivate(58, 1.08);
    }
    this.enemyManager.clearAll();
    this.particles.clear();
    this.player.placeInLobby();
    this.lobbyPreviewYaw = 0.15;
    this.setPhase('menu');
    this.persistAll();
  }

  public getCustomization(): PlayerCustomization {
    return { ...this.customization };
  }

  public setCustomization(next: PlayerCustomization, spawnEffect = true) {
    const prevKey = JSON.stringify(this.customization);
    const nextKey = JSON.stringify(next);
    if (prevKey === nextKey) return;

    this.customization = { ...next };
    this.player.setAppearance(
      this.customization,
      this.rpgProfile.equipped,
      this.glbSystem,
    );
    this.emitRpgUpdate();
    this.persistAll();

    if (spawnEffect && this.phase === 'menu') {
      const skin = getSkinConfig(next.skinId);
      this.particles.spawnShockwave(
        new THREE.Vector3(0, 0.42, 0),
        skin.glowHex,
        2.5,
      );
      this.particles.spawnBurst(
        new THREE.Vector3(0, 1.35, 0),
        skin.glowHex,
        10,
        4.0,
        5,
      );
      this.sound.playPickup(false);
    }
    this.emitHudSnapshot();
  }

  public rotateLobbyPreview(deltaX: number) {
    this.lobbyPreviewYaw += deltaX * 0.012;
    this.lobbySpinTimer = 2.8;
  }

  public hasCustomGLBPlayer(): boolean {
    return Boolean(this.glbSystem.getPlayerOverride());
  }

  // =========================================================================
  // RPG INVENTORY GRID, 6 MERCHANTS, SKILLS & ATTRIBUTE ALLOCATION
  // =========================================================================

  public equipItem(itemId: string): { ok: boolean; reason?: string } {
    const def = getItemById(itemId);
    if (!def || !def.equipSlot) {
      return { ok: false, reason: 'Item não equipável.' };
    }
    if (this.rpgProfile.level < def.levelReq) {
      return { ok: false, reason: `Requer nível ${def.levelReq}.` };
    }
    const owned = countItemQuantity(this.rpgProfile.inventory, itemId);
    if (owned <= 0) {
      return { ok: false, reason: 'Item não encontrado na mochila.' };
    }

    const nextEquipped = {
      ...this.rpgProfile.equipped,
      [def.equipSlot]: itemId,
    };
    this.rpgProfile = { ...this.rpgProfile, equipped: nextEquipped };
    this.player.setAppearance(
      this.customization,
      this.rpgProfile.equipped,
      this.glbSystem,
    );
    this.sound.playPickup(false);
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return { ok: true };
  }

  public unequipSlot(slot: EquipSlot) {
    if (!this.rpgProfile.equipped[slot]) return;
    this.rpgProfile = {
      ...this.rpgProfile,
      equipped: { ...this.rpgProfile.equipped, [slot]: null },
    };
    this.player.setAppearance(
      this.customization,
      this.rpgProfile.equipped,
      this.glbSystem,
    );
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
  }

  public splitInventoryStack(instanceId: string) {
    this.rpgProfile = {
      ...this.rpgProfile,
      inventory: splitInventoryStack(this.rpgProfile.inventory, instanceId),
    };
    this.emitRpgUpdate();
    this.persistAll();
  }

  public moveInventorySlot(fromSlot: number, toSlot: number) {
    this.rpgProfile = {
      ...this.rpgProfile,
      inventory: moveOrSwapInventorySlot(this.rpgProfile.inventory, fromSlot, toSlot),
    };
    this.emitRpgUpdate();
    this.persistAll();
  }

  public discardInventoryItem(instanceId: string) {
    const entry = this.rpgProfile.inventory.find((e) => e.instanceId === instanceId);
    if (!entry) return;
    const def = getItemById(entry.itemId);
    let nextEquipped = this.rpgProfile.equipped;
    if (def?.equipSlot && nextEquipped[def.equipSlot] === def.id) {
      const remainingQty =
        countItemQuantity(this.rpgProfile.inventory, def.id) - entry.quantity;
      if (remainingQty <= 0) {
        nextEquipped = { ...nextEquipped, [def.equipSlot]: null };
      }
    }
    this.rpgProfile = {
      ...this.rpgProfile,
      equipped: nextEquipped,
      inventory: discardInventorySlot(this.rpgProfile.inventory, instanceId),
    };
    if (nextEquipped !== this.rpgProfile.equipped) {
      this.player.setAppearance(
        this.customization,
        this.rpgProfile.equipped,
        this.glbSystem,
      );
    }
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
  }

  public useItem(itemId: string): boolean {
    const def = getItemById(itemId);
    if (!def || def.category !== 'potion') return false;
    const qty = countItemQuantity(this.rpgProfile.inventory, itemId);
    if (qty <= 0) return false;

    this.rpgProfile = {
      ...this.rpgProfile,
      inventory: removeItemFromInventory(this.rpgProfile.inventory, itemId, 1),
    };

    if (def.healHp) {
      this.player.heal(def.healHp);
      this.emitToast(`+${def.healHp} Vida`, 'loot');
    }
    if (def.restoreMana) {
      this.player.restoreMana(def.restoreMana);
      this.emitToast(`+${def.restoreMana} Mana`, 'xp');
    }

    this.sound.unlock();
    this.sound.playPickup(Boolean(def.healHp), this.player.root.position);
    this.particles.spawnBurst(
      new THREE.Vector3(
        this.player.root.position.x,
        this.player.root.position.y + 1.0,
        this.player.root.position.z,
      ),
      def.healHp ? 0x22c55e : 0x38bdf8,
      12,
      5,
    );

    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return true;
  }

  public buyItem(
    itemId: string,
    merchantId: MerchantId = 'geral',
  ): { ok: boolean; reason?: string } {
    const def = getItemById(itemId);
    if (!def) return { ok: false, reason: 'Item inválido.' };
    const merchant = MERCHANTS_CATALOG[merchantId] ?? MERCHANTS_CATALOG.geral;
    const stockSlot = merchant.stock.find((s) => s.itemId === itemId);
    const stockKey = getMerchantStockKey(merchant.id, itemId);
    const currentStock =
      this.rpgProfile.merchantStocks?.[stockKey] ?? stockSlot?.maxStock ?? 1;

    if (currentStock <= 0) {
      return { ok: false, reason: 'Estoque esgotado neste mercador.' };
    }

    const price = Math.max(1, Math.round(def.price * merchant.buyMultiplier));
    if (this.rpgProfile.coins < price) {
      return { ok: false, reason: 'Moedas insuficientes.' };
    }

    this.rpgProfile = {
      ...this.rpgProfile,
      coins: this.rpgProfile.coins - price,
      inventory: addItemToInventory(this.rpgProfile.inventory, itemId, 1),
      merchantStocks: {
        ...this.rpgProfile.merchantStocks,
        [stockKey]: currentStock - 1,
      },
    };
    this.sound.unlock();
    this.sound.playPickup(false);
    this.emitToast(`Comprou: ${def.name}`, 'loot');
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return { ok: true };
  }

  public sellItem(
    instanceId: string,
    merchantId: MerchantId = 'geral',
  ): { ok: boolean; coinsEarned?: number } {
    const entry = this.rpgProfile.inventory.find(
      (e) => e.instanceId === instanceId,
    );
    if (!entry) return { ok: false };
    const def = getItemById(entry.itemId);
    if (!def) return { ok: false };

    const merchant = MERCHANTS_CATALOG[merchantId] ?? MERCHANTS_CATALOG.geral;
    const sellValue = Math.max(
      1,
      Math.round(def.sellPrice * merchant.sellMultiplier),
    );

    let nextEquipped = this.rpgProfile.equipped;
    if (def.equipSlot && nextEquipped[def.equipSlot] === def.id) {
      const totalCopies = countItemQuantity(this.rpgProfile.inventory, def.id);
      if (totalCopies <= 1) {
        nextEquipped = { ...nextEquipped, [def.equipSlot]: null };
      }
    }

    this.rpgProfile = {
      ...this.rpgProfile,
      coins: this.rpgProfile.coins + sellValue,
      equipped: nextEquipped,
      inventory: removeItemFromInventory(
        this.rpgProfile.inventory,
        entry.itemId,
        1,
        entry.instanceId,
      ),
    };

    if (nextEquipped !== this.rpgProfile.equipped) {
      this.player.setAppearance(
        this.customization,
        this.rpgProfile.equipped,
        this.glbSystem,
      );
    }

    this.sound.unlock();
    this.sound.playPickup(true);
    this.emitToast(`+${sellValue} Moedas`, 'coin');
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return { ok: true, coinsEarned: sellValue };
  }

  public allocateAttribute(key: keyof RpgAttributes): boolean {
    if ((this.rpgProfile.attributePoints ?? 0) <= 0) return false;
    this.rpgProfile = {
      ...this.rpgProfile,
      attributePoints: this.rpgProfile.attributePoints - 1,
      allocatedAttributes: {
        ...this.rpgProfile.allocatedAttributes,
        [key]: (this.rpgProfile.allocatedAttributes[key] ?? 0) + 1,
      },
    };
    this.sound.unlock();
    this.sound.playPickup(false);
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return true;
  }

  public upgradeSkill(skillId: ActiveSkillId): boolean {
    if ((this.rpgProfile.skillPoints ?? 0) <= 0) return false;
    const skDef = getSkillDef(skillId);
    if (this.rpgProfile.level < skDef.unlockLevel) return false;
    const curLv = this.rpgProfile.skillLevels[skillId] ?? 0;
    if (curLv >= skDef.maxLevel) return false;

    this.rpgProfile = {
      ...this.rpgProfile,
      skillPoints: this.rpgProfile.skillPoints - 1,
      skillLevels: {
        ...this.rpgProfile.skillLevels,
        [skillId]: curLv + 1,
      },
    };
    this.sound.unlock();
    this.sound.playLevelUp();
    this.emitToast(`${skDef.name} evoluída para Nv.${curLv + 1}!`, 'level');
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return true;
  }

  public selectSpecialization(specId: Exclude<ClassSpecializationId, 'none'>): boolean {
    if (this.rpgProfile.level < 3) return false;
    this.rpgProfile = {
      ...this.rpgProfile,
      specialization: specId,
    };
    const specDef = getSpecializationDef(specId);
    if (specDef) {
      this.emitToast(`Especialização ativada: ${specDef.name}`, 'level');
    }
    this.sound.unlock();
    this.sound.playLevelUp();
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return true;
  }

  public acceptQuest(questId: string): boolean {
    const state = this.rpgProfile.quests[questId];
    if (!state || state.status !== 'available') return false;
    const def = QUEST_CATALOG.find((q) => q.id === questId);
    if (!def || this.rpgProfile.level < def.levelReq) return false;

    const nextQuests = {
      ...this.rpgProfile.quests,
      [questId]: {
        ...state,
        status: 'active' as const,
      },
    };
    this.rpgProfile = { ...this.rpgProfile, quests: nextQuests };

    for (const z of this.rpgProfile.discoveredZones) {
      const ev = applyQuestEvent(this.rpgProfile.quests, 'visit_zone', z, 1);
      this.rpgProfile = { ...this.rpgProfile, quests: ev.nextQuests };
    }

    this.sound.unlock();
    this.sound.playPickup(false);
    this.emitToast(`Missão aceita: ${def.title}`, 'quest');
    this.syncNpcMarkers();
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return true;
  }

  public claimQuestReward(questId: string): boolean {
    const state = this.rpgProfile.quests[questId];
    const def = QUEST_CATALOG.find((q) => q.id === questId);
    if (!state || !def || state.status !== 'ready') return false;

    let nextInv = this.rpgProfile.inventory;
    for (const rewardItemId of def.rewards.itemIds ?? []) {
      nextInv = addItemToInventory(nextInv, rewardItemId, 1);
    }

    this.rpgProfile = {
      ...this.rpgProfile,
      coins: this.rpgProfile.coins + def.rewards.coins,
      inventory: nextInv,
      quests: {
        ...this.rpgProfile.quests,
        [questId]: {
          ...state,
          status: 'completed',
        },
      },
    };

    this.grantPlayerXp(def.rewards.xp);
    this.sound.unlock();
    this.sound.playQuestComplete();
    this.emitToast(
      `Missão concluída: +${def.rewards.xp} XP · +${def.rewards.coins} Moedas`,
      'quest',
    );
    this.syncNpcMarkers();
    this.emitRpgUpdate();
    this.persistAll();
    this.emitHudSnapshot();
    return true;
  }

  public interactWithNearestNpc(): boolean {
    if (this.phase !== 'playing') return false;
    const npc = this.terrain.getNearestNpc(
      this.player.root.position.x,
      this.player.root.position.z,
      this.getNpcMarkerMap(),
    );
    if (npc) {
      this.input.exitPointerLock();
      this.sound.unlock();
      this.sound.playPickup(false);
      this.callbacks.onOpenNpcDialogue?.(npc);
      return true;
    }

    // Fallback: trigger world gather/shrine interaction
    return this.tryGatherOrPurify();
  }

  private tryGatherOrPurify(): boolean {
    const nearbyGather = this.terrain.getNearestGatherNodeSummary(
      this.player.root.position.x,
      this.player.root.position.z,
    );
    if (nearbyGather) {
      this.terrain.chunkManager.harvestNode(nearbyGather.instance);
      this.sound.unlock();
      this.sound.playGatherSound(
        nearbyGather.summary.nodeType,
        new THREE.Vector3(
          nearbyGather.summary.x,
          this.player.root.position.y + 0.6,
          nearbyGather.summary.z,
        ),
      );

      const nodePos = new THREE.Vector3(
        nearbyGather.summary.x,
        this.player.root.position.y + 0.85,
        nearbyGather.summary.z,
      );

      if (nearbyGather.summary.isChest) {
        const chestType = nearbyGather.summary.nodeType as
          | 'chest_wood'
          | 'chest_rare'
          | 'chest_mythic'
          | 'hidden_relic';
        const loot = rollChestLoot(chestType);
        const fxColor =
          chestType === 'chest_mythic'
            ? 0xc084fc
            : chestType === 'hidden_relic'
              ? 0x38bdf8
              : 0xfbbf24;
        this.particles.spawnShockwave(nodePos, fxColor, 5.2);
        this.particles.spawnBurst(nodePos, fxColor, 18, 6.2);

        let nextInv = this.rpgProfile.inventory;
        let nextQuests = this.rpgProfile.quests;
        const readyTitles: string[] = [];
        const itemNames: string[] = [];

        for (const id of loot.itemIds) {
          nextInv = addItemToInventory(nextInv, id, 1);
          const qEv = applyQuestEvent(nextQuests, 'gather_item', id, 1);
          nextQuests = qEv.nextQuests;
          readyTitles.push(...qEv.newlyReadyTitles);
          const def = getItemById(id);
          if (def) itemNames.push(def.name);
        }

        this.rpgProfile = {
          ...this.rpgProfile,
          coins: this.rpgProfile.coins + loot.coins,
          inventory: nextInv,
          quests: nextQuests,
          harvestedNodes: { ...this.terrain.chunkManager.harvestedNodes },
        };
        this.grantPlayerXp(loot.xp);
        this.emitToast(
          `${nearbyGather.summary.label}: +${loot.coins} Moedas · +${loot.xp} XP`,
          'coin',
        );
        if (itemNames.length > 0) {
          this.emitToast(`Espólio: ${itemNames.join(', ')}`, 'loot');
        }
        for (const title of readyTitles) {
          this.emitToast(`Missão pronta: ${title}`, 'quest');
        }
      } else {
        const fxColor =
          nearbyGather.summary.nodeType === 'crystal_astral' ||
          nearbyGather.summary.nodeType === 'herb_lunar'
            ? 0xc084fc
            : nearbyGather.summary.nodeType === 'ore_mithril'
              ? 0x60a5fa
              : nearbyGather.summary.nodeType.startsWith('crystal')
                ? 0x38bdf8
                : 0x34d399;
        this.particles.spawnBurst(nodePos, fxColor, 12, 5.0);

        const harvestedItemId = nearbyGather.summary.itemId;
        const nextInv = addItemToInventory(this.rpgProfile.inventory, harvestedItemId, 1);
        const qEv = applyQuestEvent(
          this.rpgProfile.quests,
          'gather_item',
          harvestedItemId,
          1,
        );

        this.rpgProfile = {
          ...this.rpgProfile,
          inventory: nextInv,
          quests: qEv.nextQuests,
          harvestedNodes: { ...this.terrain.chunkManager.harvestedNodes },
        };

        const itemDef = getItemById(harvestedItemId);
        this.emitToast(`Coletado: +1 ${itemDef?.name ?? nearbyGather.summary.label}`, 'loot');
        for (const title of qEv.newlyReadyTitles) {
          this.emitToast(`Missão pronta: ${title}`, 'quest');
        }
      }

      this.syncNpcMarkers();
      this.emitRpgUpdate();
      this.persistAll();
      this.emitHudSnapshot();
      return true;
    }

    const nearbyShrine = this.isNearCorruptedShrine();
    if (nearbyShrine) {
      nearbyShrine.purified = true;
      nearbyShrine.setPurified(true);
      this.sound.playShrinePurify(
        new THREE.Vector3(nearbyShrine.x, nearbyShrine.y + 1.5, nearbyShrine.z),
      );
      this.player.heal(45);
      this.player.restoreMana(30);
      this.addScore(450);

      const shrineXp = 85;
      this.grantPlayerXp(shrineXp);
      this.rpgProfile = {
        ...this.rpgProfile,
        coins: this.rpgProfile.coins + 65,
      };
      const shrineQuest = applyQuestEvent(
        this.rpgProfile.quests,
        'purify_shrine',
        undefined,
        1,
      );
      this.rpgProfile = { ...this.rpgProfile, quests: shrineQuest.nextQuests };
      this.emitToast(`Santuário Purificado! +${shrineXp} XP · +65 Moedas`, 'xp');
      for (const title of shrineQuest.newlyReadyTitles) {
        this.emitToast(`Missão pronta: ${title}`, 'quest');
      }
      this.syncNpcMarkers();
      this.emitRpgUpdate();
      this.persistAll();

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

      if (this.terrain.shrines.every((s) => s.purified)) {
        this.addScore(1000);
        this.grantPlayerXp(200);
        this.rpgProfile = {
          ...this.rpgProfile,
          coins: this.rpgProfile.coins + 200,
        };
        this.persistAll();
        this.setPhase('victory');
      }
      return true;
    }

    return false;
  }

  public async resetAllSave() {
    const fresh = await saveService.reset();
    this.customization = fresh.customization;
    this.rpgProfile = fresh.rpg;
    this.settings = fresh.settings;
    this.bestScore = fresh.bestScore;
    this.player.setAppearance(
      this.customization,
      this.rpgProfile.equipped,
      this.glbSystem,
    );
    this.attributes = this.computeCurrentAttributes();
    this.player.applyAttributes(this.attributes, true);
    this.syncNpcMarkers();
    this.emitRpgUpdate();
    this.emitHudSnapshot();
    this.emitToast('Progresso reiniciado', 'quest');
  }

  private grantPlayerXp(amount: number) {
    if (amount <= 0) return;
    const prevLevel = this.rpgProfile.level;
    const { nextProfile, leveledUp } = grantXpToProfile(this.rpgProfile, amount);
    this.rpgProfile = nextProfile;

    if (leveledUp) {
      this.attributes = this.computeCurrentAttributes();
      this.player.applyAttributes(this.attributes, true);
      this.sound.playLevelUp();
      this.particles.spawnShockwave(this.player.root.position, 0xfbbf24, 6.2);
      this.particles.spawnBurst(
        new THREE.Vector3(
          this.player.root.position.x,
          this.player.root.position.y + 1.4,
          this.player.root.position.z,
        ),
        0xfbbf24,
        24,
        7.5,
      );
      this.emitToast(
        `SUBIU DE NÍVEL! Nível ${prevLevel} → ${this.rpgProfile.level} (+3 Atr, +1 Skill)`,
        'level',
      );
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

  public async importGLBFile(
    file: File,
    category: GLBCategory,
    targetSpecies?: MonsterSpeciesId,
  ): Promise<ImportedAssetSummary> {
    const model = await this.glbSystem.loadFromFile(file, category, targetSpecies);

    if (category === 'player') {
      this.player.applyGLBModel(this.glbSystem);
      this.customization = { ...this.customization, avatarId: 'custom_glb' };
      this.persistAll();
    } else if (category === 'monster') {
      this.enemyManager.refreshArchetypeModels(targetSpecies ?? 'slime');
    } else {
      const inst = this.glbSystem.instantiate(model);
      const angle = this.player.root.rotation.y;
      const px = this.player.root.position.x + Math.sin(angle) * 3.8;
      const pz = this.player.root.position.z + Math.cos(angle) * 3.8;
      const rad = Math.max(
        0.6,
        Math.min(2.4, Math.max(model.boundsSize.x, model.boundsSize.z) * 0.42),
      );
      this.terrain.addImportedProp(inst.group, px, pz, rad);
      this.importedPropsCount += 1;
    }

    this.emitHudSnapshot();
    return {
      id: model.id,
      name: model.name,
      category: model.category,
      animationNames: model.animations.map((a) => a.name),
      targetArchetype: targetSpecies,
    };
  }

  public restoreProceduralPlayer() {
    this.glbSystem.clearPlayerOverride();
    const fallbackAvatar =
      this.customization.avatarId === 'custom_glb'
        ? 'guardian'
        : this.customization.avatarId;
    this.customization = { ...this.customization, avatarId: fallbackAvatar };
    this.player.setAppearance(
      this.customization,
      this.rpgProfile.equipped,
      this.glbSystem,
    );
    this.persistAll();
    this.emitHudSnapshot();
  }

  public restoreProceduralMonsters() {
    this.glbSystem.clearMonsterOverride();
    getImplementedMonsterSpecies().forEach((def) =>
      this.enemyManager.refreshArchetypeModels(def.id),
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
    }
  }

  private stepSimulation(dt: number) {
    if (this.phase === 'photo') {
      this.photoMode.update();
      return;
    }

    this.elapsed += dt;
    this.particles.update(dt);

    if (this.phase === 'menu') {
      this.terrain.update(this.elapsed, 0, 0, false);
      this.lighting.applyBiomeAtmosphere('pradaria', dt, 11.5);

      if (this.lobbySpinTimer > 0) {
        this.lobbySpinTimer -= dt;
      } else {
        this.lobbyPreviewYaw += dt * 0.24;
      }
      this.player.updateLobbyIdle(dt, this.elapsed, this.lobbyPreviewYaw);

      const isWide = (this.container.clientWidth || window.innerWidth) >= 900;
      const desiredX = 0;
      const desiredY = isWide ? 1.88 : 1.78;
      const desiredZ = isWide ? 3.85 : 4.25;
      const lookY = isWide ? 1.18 : 1.05;

      const camAlpha = 1 - Math.exp(-8 * dt);
      this.thirdPersonCam.camera.position.lerp(
        new THREE.Vector3(desiredX, desiredY, desiredZ),
        camAlpha,
      );
      this.thirdPersonCam.camera.lookAt(0, lookY, 0);
      this.lighting.followTarget(0, 0.4, 0);
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Smooth day/night cycle (~7.2 min per full 24h cycle)
    this.worldHour = (this.worldHour + dt * 0.055) % 24;
    const { isNight } = this.getWorldTimeMeta();

    const pPos = this.player.root.position;
    this.terrain.update(this.elapsed, pPos.x, pPos.z, isNight);
    const currentBiome = getBiomeAt(pPos.x, pPos.z);
    this.lighting.applyBiomeAtmosphere(currentBiome, dt, this.worldHour);

    // Subtle biome atmospheric particles (pollen, snow, magma embers, astral motes)
    const ambientInterval =
      this.settings.performancePreset === 'low'
        ? 0.72
        : this.settings.performancePreset === 'medium'
          ? 0.48
          : 0.34;
    this.ambientParticleTimer += dt;
    if (this.ambientParticleTimer >= ambientInterval) {
      this.ambientParticleTimer = 0;
      const biomeDef = BIOME_DEFINITIONS[currentBiome];
      this.particles.spawnBurst(
        new THREE.Vector3(
          pPos.x + (Math.random() - 0.5) * 16,
          pPos.y + 1.5 + Math.random() * 2.5,
          pPos.z + (Math.random() - 0.5) * 16,
        ),
        biomeDef.eventParticleHex,
        2,
        1.2,
      );
    }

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

    // Track current RPG Zone discovery & visit_zone quests
    const currentZone = getZoneAt(pPos.x, pPos.z);
    if (currentZone.id !== this.lastZoneId) {
      this.lastZoneId = currentZone.id;
      const disc = discoverZoneInProfile(this.rpgProfile, currentZone.id);
      this.rpgProfile = disc.profile;
      const questVisit = applyQuestEvent(
        this.rpgProfile.quests,
        'visit_zone',
        currentZone.id,
        1,
      );
      this.rpgProfile = { ...this.rpgProfile, quests: questVisit.nextQuests };
      if (disc.isNew) {
        this.emitToast(`Nova Região: ${currentZone.name}`, 'quest');
      }
      for (const title of questVisit.newlyReadyTitles) {
        this.emitToast(`Missão pronta para entrega: ${title}`, 'quest');
      }
      this.syncNpcMarkers();
      this.emitRpgUpdate();
      this.persistAll();
    }

    // Periodic savedPosition sync every ~2.5s
    this.posSaveTimer += dt;
    if (this.posSaveTimer >= 2.5) {
      this.posSaveTimer = 0;
      this.rpgProfile = {
        ...this.rpgProfile,
        savedPosition: {
          x: Number(pPos.x.toFixed(2)),
          z: Number(pPos.z.toFixed(2)),
        },
        harvestedNodes: this.terrain.chunkManager.harvestedNodes,
      };
      this.persistAll();
    }

    // Check NPC, Gather Node, or Shrine interaction priority
    if (inputState.interactPressed) {
      this.interactWithNearestNpc();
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
      currentZone.isSafeZone,
      (attackEvt) => {
        this.enemyManager.handlePlayerAttack(
          attackEvt,
          this.sound,
          this.particles,
          (killData) => {
            this.kills += 1;
            this.addScore(killData.score);

            let nextInv = this.rpgProfile.inventory;
            if (killData.droppedItemId) {
              nextInv = addItemToInventory(nextInv, killData.droppedItemId, 1);
              const droppedDef = getItemById(killData.droppedItemId);
              if (droppedDef) {
                this.emitToast(`Item obtido: ${droppedDef.name}`, 'loot');
              }
            }

            let nextQuests = applyQuestEvent(
              this.rpgProfile.quests,
              'kill_any',
              undefined,
              1,
            );
            const archQuests = applyQuestEvent(
              nextQuests.nextQuests,
              'kill_archetype',
              killData.archetype,
              1,
            );
            nextQuests = {
              nextQuests: archQuests.nextQuests,
              newlyReadyTitles: [
                ...nextQuests.newlyReadyTitles,
                ...archQuests.newlyReadyTitles,
              ],
            };

            this.rpgProfile = {
              ...this.rpgProfile,
              coins: this.rpgProfile.coins + killData.coinReward,
              inventory: nextInv,
              quests: nextQuests.nextQuests,
              defeatedBosses: { ...this.enemyManager.bossCooldowns },
            };

            if (killData.isBoss) {
              this.particles.spawnShockwave(this.player.root.position, 0xfbbf24, 9.0);
              this.emitToast('Chefe de Região Derrotado!', 'level');
            }

            this.grantPlayerXp(killData.xpReward);
            this.emitToast(
              `+${killData.xpReward} XP · +${killData.coinReward} Moedas`,
              'xp',
            );
            for (const title of nextQuests.newlyReadyTitles) {
              this.emitToast(`Missão pronta: ${title}`, 'quest');
            }

            this.syncNpcMarkers();
            this.emitRpgUpdate();
            this.persistAll();
          },
          () => {
            this.thirdPersonCam.triggerShake(attackEvt.isSkill ? 0.34 : 0.16);
          },
        );
      },
      this.rpgProfile.skillLevels,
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
      this.wave,
      currentZone.isSafeZone,
      () => {
        this.thirdPersonCam.triggerShake(0.32);
        if (this.player.hp <= 0) {
          this.persistAll();
          this.setPhase('gameover');
        }
      },
      (kind) => {
        if (kind === 'aether') this.addScore(60);
      },
      isNight,
    );

    // Dynamic ambient monster replenishment
    if (this.enemyManager.aliveCount === 0 && this.phase === 'playing') {
      if (this.waveDelayTimer <= 0) {
        this.waveDelayTimer = 2.4;
      } else {
        this.waveDelayTimer -= dt;
        if (this.waveDelayTimer <= 0) {
          this.wave += 1;
          this.enemyManager.spawnWave(this.wave, this.player.root.position, this.sound, isNight);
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

    this.lighting.followTarget(pPos.x, pPos.y, pPos.z);

    void groundHeightAt;
  }

  private emitHudSnapshot() {
    const shrinesPurified = this.terrain.shrines.filter((s) => s.purified).length;
    let anyMonster: { name: string } | null = null;
    for (const def of getImplementedMonsterSpecies()) {
      const ov = this.glbSystem.getMonsterOverride(def.id);
      if (ov) {
        anyMonster = ov;
        break;
      }
    }

    const px = this.player.root.position.x;
    const pz = this.player.root.position.z;
    const npcMarkerMap = this.getNpcMarkerMap();
    const nearbyNpc =
      this.phase === 'playing'
        ? this.terrain.getNearestNpc(px, pz, npcMarkerMap)
        : null;
    const nearbyGatherNode =
      this.phase === 'playing' && !nearbyNpc
        ? this.terrain.getNearestGatherNodeSummary(px, pz)?.summary ?? null
        : null;

    const currentZone =
      this.phase === 'menu' ? getZoneAt(0, 0) : getZoneAt(px, pz);
    const timeMeta = this.getWorldTimeMeta();

    const hpPotionsCount =
      countItemQuantity(this.rpgProfile.inventory, 'potion_hp_small') +
      countItemQuantity(this.rpgProfile.inventory, 'potion_hp_greater');
    const manaPotionsCount = countItemQuantity(
      this.rpgProfile.inventory,
      'potion_mana_small',
    );

    const questStates = Object.values(this.rpgProfile.quests);
    const activeQuestsReady = questStates.filter((q) => q.status === 'ready').length;
    const activeQuestsTotal = questStates.filter(
      (q) => q.status === 'active' || q.status === 'ready',
    ).length;
    const completedQuestsTotal = questStates.filter(
      (q) => q.status === 'completed',
    ).length;

    const activeSkills: ActiveSkillHudInfo[] = ACTIVE_SKILLS_CATALOG.map((sk) => {
      const lv = this.rpgProfile.skillLevels?.[sk.id] ?? 0;
      const maxCd = Math.max(2.5, sk.baseCooldown - Math.max(0, lv - 1) * 0.4);
      return {
        id: sk.id,
        name: sk.name,
        keyLabel: sk.keyLabel,
        manaCost: sk.manaCost,
        cooldown: Number((this.player.skillCooldowns[sk.id] ?? 0).toFixed(1)),
        maxCooldown: maxCd,
        unlocked: lv > 0,
        level: lv,
      };
    });

    const specDef = getSpecializationDef(this.rpgProfile.specialization);
    const perfMem = (
      performance as unknown as {
        memory?: { usedJSHeapSize: number };
      }
    ).memory;
    const heapMb = perfMem
      ? Math.round(perfMem.usedJSHeapSize / (1024 * 1024))
      : null;

    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      mana: Math.round(this.player.mana),
      maxMana: this.player.maxMana,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      level: this.rpgProfile.level,
      xp: this.rpgProfile.xp,
      xpToNext: this.rpgProfile.xpToNext,
      coins: this.rpgProfile.coins,
      skillPoints: this.rpgProfile.skillPoints ?? 0,
      attributePoints: this.rpgProfile.attributePoints ?? 0,
      specializationLabel: specDef ? specDef.name : 'Sem especialização',
      attributes: { ...this.attributes },
      skillCooldown: Number(this.player.skillCooldown.toFixed(1)),
      skillMaxCooldown: this.player.skillMaxCooldown,
      activeSkills,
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
      nearbyNpc,
      nearbyGatherNode,
      currentZone,
      activeEventLabel:
        this.phase === 'menu'
          ? null
          : BIOME_DEFINITIONS[currentZone.biome]?.eventLabel ?? null,
      worldTimeLabel: timeMeta.label,
      isNight: this.phase === 'menu' ? false : timeMeta.isNight,
      playerPos: { x: px, z: pz },
      chunkCoord: this.terrain.getChunkCoord(px, pz),
      discoveredZonesCount: this.rpgProfile.discoveredZones.length,
      hpPotionsCount,
      manaPotionsCount,
      activeQuestsReady,
      activeQuestsTotal,
      completedQuestsTotal,
      isPointerLocked: this.input.isPointerLocked,
      playerModelLabel: this.player.modelLabel,
      monsterOverrideLabel: anyMonster ? anyMonster.name : null,
      importedPropsCount: this.importedPropsCount,
      fps: this.currentFps,
      heapMb,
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
    const targetFpsCap = this.settings.batterySaver ? 30 : this.settings.fpsCap;

    if (!this.isSoftwareGl && targetFpsCap === 30) {
      this.frameAccumulator += rawDt;
      if (this.frameAccumulator < 1 / 33) {
        this.frameId = requestAnimationFrame(this.tick);
        return;
      }
      const dt = Math.min(this.frameAccumulator, 0.05);
      this.frameAccumulator = 0;
      this.runFrame(rawDt, dt);
    } else {
      const dt = Math.min(rawDt, 0.05);
      this.runFrame(rawDt, dt);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private runFrame(rawDt: number, dt: number) {
    this.fpsFrames += 1;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
      this.applyPixelRatioForSettings();
    }

    this.stepSimulation(dt);
    this.sound.updateListener(this.thirdPersonCam.camera);
    this.photoMode.renderScene();

    if (this.phase === 'photo' && this.photoMode.settings.autoFocusHero) {
      this.callbacks.onPhotoSettingsChange?.({ ...this.photoMode.settings });
    }

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);

    this.photoMode.dispose();
    this.input.dispose();
    this.sound.dispose();
    this.terrain.dispose();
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
