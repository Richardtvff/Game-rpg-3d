import * as THREE from 'three';
import {
  GLBAnimationController,
  GLBAssetSystem,
} from '../assets/GLBAssetSystem';
import {
  createMonsterModel,
  createPickupCrystal,
} from '../assets/ProceduralModels';
import { TextureBundle } from '../assets/ProceduralTextures';
import { SoundEngine } from '../audio/SoundEngine';
import { ARENA_PLAYABLE_RADIUS, groundHeightAt, WorldTerrain } from '../core/WorldTerrain';
import { EnemyArchetype, ProceduralMonsterRig } from '../types';
import { ParticleSystem } from './ParticleSystem';
import { PlayerAttackEvent, PlayerController } from './PlayerController';

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  root: THREE.Group;
  rig: ProceduralMonsterRig | null;
  glbAnimator: GLBAnimationController | null;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  attackRange: number;
  damage: number;
  attackCooldown: number;
  telegraphTimer: number;
  hitstunTimer: number;
  flashTimer: number;
  velocity: THREE.Vector3;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  scoreValue: number;
}

interface EnemyProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
}

interface LootDrop {
  kind: 'health' | 'aether';
  mesh: THREE.Group;
  pos: THREE.Vector3;
  life: number;
}

export interface EnemyKillCallbackData {
  score: number;
  archetype: EnemyArchetype;
}

export class EnemyManager {
  public readonly group = new THREE.Group();
  private enemies: EnemyEntity[] = [];
  private projectiles: EnemyProjectile[] = [];
  private drops: LootDrop[] = [];
  private nextId = 1;

  private textures: TextureBundle;
  private glbSystem: GLBAssetSystem;

  private projGeo = new THREE.SphereGeometry(0.24, 10, 8);
  private projMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

  constructor(textures: TextureBundle, glbSystem: GLBAssetSystem) {
    this.textures = textures;
    this.glbSystem = glbSystem;
  }

  public get aliveCount(): number {
    return this.enemies.length;
  }

  public spawnWave(wave: number, playerPos: THREE.Vector3) {
    const totalCount = Math.min(4 + wave * 2, 14);
    for (let i = 0; i < totalCount; i++) {
      let archetype: EnemyArchetype = 'stalker';
      if (i % 4 === 0) archetype = 'golem';
      else if (i % 3 === 2 && wave >= 2) archetype = 'sentinel';

      const angle = (i / totalCount) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 16 + Math.random() * 18;
      let sx = playerPos.x + Math.cos(angle) * dist;
      let sz = playerPos.z + Math.sin(angle) * dist;

      // Clamp inside playable basin
      const r = Math.hypot(sx, sz);
      if (r > ARENA_PLAYABLE_RADIUS - 4) {
        const s = (ARENA_PLAYABLE_RADIUS - 4) / r;
        sx *= s;
        sz *= s;
      }

      this.spawnEnemy(archetype, sx, sz, wave);
    }
  }

  public spawnEnemy(
    archetype: EnemyArchetype,
    x: number,
    z: number,
    wave = 1,
  ) {
    const root = new THREE.Group();
    const y = groundHeightAt(x, z);
    root.position.set(x, y, z);

    const glbOverride = this.glbSystem.getMonsterOverride(archetype);
    let rig: ProceduralMonsterRig | null = null;
    let glbAnimator: GLBAnimationController | null = null;

    if (glbOverride) {
      const inst = this.glbSystem.instantiate(glbOverride);
      root.add(inst.group);
      glbAnimator = inst.animator;
    } else {
      rig = createMonsterModel(archetype, this.textures);
      root.add(rig.group);
    }

    // Floating crisp world-space HP bar
    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }),
    );
    const barHeight = archetype === 'golem' ? 2.65 : 2.3;
    hpBarBg.position.y = barHeight;

    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 0.075),
      new THREE.MeshBasicMaterial({
        color: archetype === 'golem' ? 0xf97316 : archetype === 'sentinel' ? 0x22d3ee : 0xf43f5e,
        side: THREE.DoubleSide,
      }),
    );
    hpBarFill.position.z = 0.01;
    hpBarBg.add(hpBarFill);
    root.add(hpBarBg);

    const scaleMult = 1 + (wave - 1) * 0.14;
    const stats =
      archetype === 'golem'
        ? { hp: 95 * scaleMult, speed: 3.1, radius: 0.95, range: 2.3, dmg: 18, score: 180 }
        : archetype === 'sentinel'
          ? { hp: 55 * scaleMult, speed: 3.6, radius: 0.65, range: 13.5, dmg: 13, score: 150 }
          : { hp: 48 * scaleMult, speed: 5.2, radius: 0.6, range: 1.9, dmg: 12, score: 120 };

    this.group.add(root);
    this.enemies.push({
      id: this.nextId++,
      archetype,
      root,
      rig,
      glbAnimator,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed,
      radius: stats.radius,
      attackRange: stats.range,
      damage: stats.dmg,
      attackCooldown: 0.6 + Math.random() * 0.8,
      telegraphTimer: 0,
      hitstunTimer: 0,
      flashTimer: 0,
      velocity: new THREE.Vector3(),
      hpBarBg,
      hpBarFill,
      scoreValue: stats.score,
    });
  }

  /**
   * Swaps existing enemies of a given archetype when user imports a custom GLB monster.
   */
  public refreshArchetypeModels(archetype: EnemyArchetype) {
    const glbOverride = this.glbSystem.getMonsterOverride(archetype);
    for (const e of this.enemies) {
      if (e.archetype !== archetype) continue;
      if (e.rig) {
        e.root.remove(e.rig.group);
        e.rig = null;
      }
      e.glbAnimator?.dispose();
      e.glbAnimator = null;

      // Remove any old GLB child (except hpBarBg)
      const toRemove = e.root.children.filter((c) => c !== e.hpBarBg);
      for (const c of toRemove) e.root.remove(c);

      if (glbOverride) {
        const inst = this.glbSystem.instantiate(glbOverride);
        e.root.add(inst.group);
        e.glbAnimator = inst.animator;
      } else {
        e.rig = createMonsterModel(archetype, this.textures);
        e.root.add(e.rig.group);
      }
    }
  }

  public handlePlayerAttack(
    evt: PlayerAttackEvent,
    sound: SoundEngine,
    particles: ParticleSystem,
    onKill: (data: EnemyKillCallbackData) => void,
    onHitFeedback: () => void,
  ) {
    const toEnemy = new THREE.Vector3();
    let hitAny = false;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      toEnemy.subVectors(e.root.position, evt.origin);
      toEnemy.y = 0;
      const dist = toEnemy.length();

      if (dist > evt.range + e.radius) continue;

      if (dist > 0.001) {
        toEnemy.divideScalar(dist);
      } else {
        toEnemy.copy(evt.forward);
      }

      const dot = toEnemy.dot(evt.forward);
      if (dot < evt.arcDot) continue;

      hitAny = true;
      e.hp -= evt.damage;
      e.hitstunTimer = 0.24;
      e.flashTimer = 0.16;
      e.telegraphTimer = 0;
      e.velocity.copy(toEnemy).multiplyScalar(evt.knockback);
      e.glbAnimator?.setState('hit', true);

      particles.spawnBurst(
        new THREE.Vector3(e.root.position.x, e.root.position.y + 1.1, e.root.position.z),
        evt.isSkill ? 0x38bdf8 : 0xfbbf24,
        10,
        6,
      );

      if (e.hp <= 0) {
        this.killEnemy(i, particles, onKill);
      } else {
        const ratio = Math.max(0.02, e.hp / e.maxHp);
        e.hpBarFill.scale.x = ratio;
        e.hpBarFill.position.x = -(1 - ratio) * 0.54;
      }
    }

    if (hitAny) {
      sound.playHit(evt.isSkill);
      onHitFeedback();
    }
  }

  private killEnemy(
    index: number,
    particles: ParticleSystem,
    onKill: (data: EnemyKillCallbackData) => void,
  ) {
    const e = this.enemies[index];
    particles.spawnBurst(
      new THREE.Vector3(e.root.position.x, e.root.position.y + 1.0, e.root.position.z),
      e.archetype === 'golem' ? 0xf97316 : e.archetype === 'sentinel' ? 0x22d3ee : 0xf43f5e,
      18,
      7.2,
    );

    // Spawn loot drop (Health Orb or Aether Crystal)
    const dropKind: 'health' | 'aether' = Math.random() < 0.35 ? 'health' : 'aether';
    const dropMesh = createPickupCrystal(dropKind);
    dropMesh.position.copy(e.root.position);
    this.group.add(dropMesh);
    this.drops.push({
      kind: dropKind,
      mesh: dropMesh,
      pos: e.root.position.clone(),
      life: 18,
    });

    onKill({ score: e.scoreValue, archetype: e.archetype });

    e.glbAnimator?.dispose();
    this.group.remove(e.root);
    this.enemies.splice(index, 1);
  }

  public update(
    dt: number,
    elapsed: number,
    camera: THREE.Camera,
    player: PlayerController,
    terrain: WorldTerrain,
    sound: SoundEngine,
    particles: ParticleSystem,
    onPlayerHurt: () => void,
    onPickup: (kind: 'health' | 'aether') => void,
  ) {
    const playerPos = player.root.position;
    const toPlayer = new THREE.Vector3();

    // Update enemies
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      e.hpBarBg.quaternion.copy(camera.quaternion);

      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        e.root.scale.setScalar(1.06);
      } else {
        e.root.scale.setScalar(1);
      }

      // Apply knockback velocity decay
      if (e.velocity.lengthSq() > 0.01) {
        e.root.position.addScaledVector(e.velocity, dt);
        e.velocity.multiplyScalar(Math.exp(-9 * dt));
      }

      if (e.hitstunTimer > 0) {
        e.hitstunTimer -= dt;
      } else {
        toPlayer.subVectors(playerPos, e.root.position);
        toPlayer.y = 0;
        const dist = toPlayer.length();
        const yaw = Math.atan2(toPlayer.x, toPlayer.z);
        e.root.rotation.y = yaw;

        e.attackCooldown = Math.max(0, e.attackCooldown - dt);

        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          if (e.telegraphTimer <= 0) {
            // Execute attack!
            if (e.archetype === 'sentinel') {
              const dir = toPlayer.clone().normalize();
              const projMesh = new THREE.Mesh(this.projGeo, this.projMat);
              const spawnPos = new THREE.Vector3(
                e.root.position.x,
                e.root.position.y + 1.45,
                e.root.position.z,
              );
              projMesh.position.copy(spawnPos);
              this.group.add(projMesh);
              this.projectiles.push({
                mesh: projMesh,
                pos: spawnPos,
                vel: dir.multiplyScalar(13.5),
                life: 3.0,
                damage: e.damage,
              });
              e.attackCooldown = 2.1;
            } else if (dist <= e.attackRange + player.radius + 0.45) {
              if (player.takeDamage(e.damage, sound, particles)) {
                onPlayerHurt();
              }
              e.attackCooldown = e.archetype === 'golem' ? 1.85 : 1.2;
            } else {
              e.attackCooldown = 0.8;
            }
          }
        } else if (dist > e.attackRange) {
          // Move toward player (Sentinels keep slight distance)
          if (dist > 0.01) {
            toPlayer.divideScalar(dist);
            e.root.position.addScaledVector(toPlayer, e.speed * dt);
          }
          e.glbAnimator?.setState('run');
        } else {
          // Within attack range
          if (e.archetype === 'sentinel' && dist < 5.5) {
            // Strafe / back away slightly
            toPlayer.divideScalar(Math.max(dist, 0.01));
            e.root.position.addScaledVector(toPlayer, -e.speed * 0.55 * dt);
          }

          if (e.attackCooldown <= 0) {
            e.telegraphTimer = e.archetype === 'golem' ? 0.48 : 0.28;
            e.glbAnimator?.setState('attack', true);
          } else {
            e.glbAnimator?.setState('idle');
          }
        }
      }

      // Soft separation between enemies
      for (let j = i + 1; j < this.enemies.length; j++) {
        const other = this.enemies[j];
        const dx = e.root.position.x - other.root.position.x;
        const dz = e.root.position.z - other.root.position.z;
        const minSep = e.radius + other.radius + 0.2;
        const dSq = dx * dx + dz * dz;
        if (dSq < minSep * minSep && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const push = (minSep - d) * 0.5;
          e.root.position.x += (dx / d) * push;
          e.root.position.z += (dz / d) * push;
          other.root.position.x -= (dx / d) * push;
          other.root.position.z -= (dz / d) * push;
        }
      }

      const resolved = terrain.resolveMovementCollision(
        e.root.position.x,
        e.root.position.z,
        e.radius,
      );
      e.root.position.x = resolved.x;
      e.root.position.z = resolved.z;
      e.root.position.y = groundHeightAt(resolved.x, resolved.z);

      // Animate procedural monster rig or GLB mixer
      if (e.glbAnimator) {
        e.glbAnimator.update(dt);
      } else if (e.rig) {
        this.animateProceduralMonster(e, elapsed);
      }
    }

    // Update Sentinel projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      const distToPlayer = Math.hypot(
        p.pos.x - playerPos.x,
        p.pos.z - playerPos.z,
      );
      const hitY = Math.abs(p.pos.y - (playerPos.y + 1.0)) < 1.1;

      if (distToPlayer < player.radius + 0.35 && hitY) {
        if (player.takeDamage(p.damage, sound, particles)) {
          onPlayerHurt();
        }
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.life <= 0 || p.pos.y < groundHeightAt(p.pos.x, p.pos.z)) {
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update Loot Drops
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt;
      d.mesh.rotation.y = elapsed * 2.2;
      d.mesh.position.y = groundHeightAt(d.pos.x, d.pos.z) + Math.sin(elapsed * 3.5 + i) * 0.12;

      const dist = Math.hypot(d.pos.x - playerPos.x, d.pos.z - playerPos.z);
      if (dist < 1.65) {
        if (d.kind === 'health') {
          player.heal(22);
        } else {
          player.stamina = Math.min(player.maxStamina, player.stamina + 35);
        }
        sound.playPickup(d.kind === 'health');
        particles.spawnBurst(
          new THREE.Vector3(d.pos.x, d.pos.y + 0.6, d.pos.z),
          d.kind === 'health' ? 0x22c55e : 0x38bdf8,
          8,
          4,
        );
        onPickup(d.kind);
        this.group.remove(d.mesh);
        this.drops.splice(i, 1);
        continue;
      }

      if (d.life <= 0) {
        this.group.remove(d.mesh);
        this.drops.splice(i, 1);
      }
    }
  }

  private animateProceduralMonster(e: EnemyEntity, elapsed: number) {
    const rig = e.rig!;
    const phase = elapsed * (e.archetype === 'golem' ? 4.5 : 8.5) + e.id;

    if (e.archetype === 'sentinel') {
      rig.body.position.y = 1.45 + Math.sin(elapsed * 2.8 + e.id) * 0.18;
      rig.coreMesh.rotation.y = elapsed * 1.6;
      if (rig.orbiters) {
        rig.orbiters.rotation.y = -elapsed * 2.4;
      }
      return;
    }

    const swing = Math.sin(phase) * 0.45;
    if (rig.leftLeg && rig.rightLeg) {
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
    }

    if (e.telegraphTimer > 0) {
      rig.leftArm.rotation.x = -1.65;
      rig.rightArm.rotation.x = -1.65;
      rig.coreMesh.scale.setScalar(1.25);
    } else {
      rig.leftArm.rotation.x = -swing * 0.7;
      rig.rightArm.rotation.x = swing * 0.7;
      rig.coreMesh.scale.setScalar(1);
    }

    if (e.archetype === 'stalker') {
      rig.body.position.y = 1.05 + Math.sin(elapsed * 4 + e.id) * 0.1;
    }
  }

  public clearAll() {
    for (const e of this.enemies) {
      e.glbAnimator?.dispose();
      this.group.remove(e.root);
    }
    this.enemies.length = 0;

    for (const p of this.projectiles) {
      this.group.remove(p.mesh);
    }
    this.projectiles.length = 0;

    for (const d of this.drops) {
      this.group.remove(d.mesh);
    }
    this.drops.length = 0;
  }

  public dispose() {
    this.clearAll();
    this.projGeo.dispose();
    this.projMat.dispose();
  }
}
