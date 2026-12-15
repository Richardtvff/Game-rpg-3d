import * as THREE from 'three';
import {
  GLBAnimationController,
  GLBAssetSystem,
} from '../assets/GLBAssetSystem';
import { createMonsterBySpecies } from '../assets/MonsterBuilders';
import { createPickupCrystal } from '../assets/ProceduralModels';
import { TextureBundle } from '../assets/ProceduralTextures';
import { SoundEngine } from '../audio/SoundEngine';
import { groundHeightAt, WorldTerrain } from '../core/WorldTerrain';
import {
  getMonsterDefinition,
  MonsterAiBehavior,
  resolveMonsterSpeciesId,
  rollSpeciesDrop,
} from '../rpg/MonsterCatalog';
import { BIOME_DEFINITIONS } from '../world/BiomeSystem';
import { getBiomeAt, getZoneAt } from '../world/WorldNoise';
import { MonsterSpeciesId, ProceduralMonsterRig } from '../types';
import { ParticleSystem } from './ParticleSystem';
import { PlayerAttackEvent, PlayerController } from './PlayerController';

interface EnemyEntity {
  id: number;
  name: string;
  level: number;
  species: MonsterSpeciesId;
  behavior: MonsterAiBehavior;
  root: THREE.Group;
  rig: ProceduralMonsterRig | null;
  glbAnimator: GLBAnimationController | null;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  aggroRadius: number;
  leashRadius: number;
  attackRange: number;
  damage: number;
  attackCooldown: number;
  telegraphTimer: number;
  hitstunTimer: number;
  flashTimer: number;
  hopHeightOffset: number;
  velocity: THREE.Vector3;
  homePos: THREE.Vector3;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  labelSprite: THREE.Sprite;
  scoreValue: number;
  xpValue: number;
  coinValue: number;
  lastStepIndex: number;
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
  archetype: MonsterSpeciesId;
  monsterLevel: number;
  xpReward: number;
  coinReward: number;
  droppedItemId: string | null;
}

function createMonsterNameplate(
  name: string,
  level: number,
  behavior: MonsterAiBehavior,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 280, 56);
  ctx.fillStyle = 'rgba(11, 17, 32, 0.8)';
  ctx.strokeStyle =
    behavior === 'heavy_melee'
      ? 'rgba(249, 115, 22, 0.85)'
      : behavior === 'ranged_caster'
        ? 'rgba(34, 211, 238, 0.85)'
        : behavior === 'slime_hop'
          ? 'rgba(56, 189, 248, 0.85)'
          : 'rgba(244, 63, 94, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(10, 8, 260, 38, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`Nv.${level} ${name}`, 140, 27);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.45, 0.5, 1);
  return sprite;
}

export class EnemyManager {
  public readonly group = new THREE.Group();
  private enemies: EnemyEntity[] = [];
  private projectiles: EnemyProjectile[] = [];
  private drops: LootDrop[] = [];
  private nextId = 1;
  private spawnTickTimer = 0;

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

  private getRegionMonsterLevel(x: number, z: number, wave: number): number {
    const biome = getBiomeAt(x, z);
    const biomeLv = BIOME_DEFINITIONS[biome].recommendedLevel;
    const dist = Math.hypot(x, z);
    const distBonus = Math.floor(Math.max(0, dist - 30) / 48);
    const waveBoost = Math.floor((wave - 1) * 0.4);
    return Math.max(1, biomeLv + distBonus + waveBoost + Math.floor(Math.random() * 2));
  }

  public spawnWorldRegions(wave: number, sound?: SoundEngine) {
    // Starter open-world encounters: Slimes outside village, Wolves & Goblins in Forest, Skeletons & Golems in Ruins
    const regionalSpots: Array<{
      x: number;
      z: number;
      species: MonsterSpeciesId;
      lv: number;
    }> = [
      // Meadows / Village Outskirts (Lv 1-2 Showcase Slimes)
      { x: -19, z: -4, species: 'slime', lv: 1 },
      { x: 18, z: -12, species: 'slime', lv: 1 },
      { x: -12, z: -22, species: 'slime', lv: 2 },
      // Whispering Forest (West: Slimes, Wild Wolves & Goblins)
      { x: -30, z: 6, species: 'lobo_selvagem', lv: 2 },
      { x: -38, z: 18, species: 'goblin', lv: 2 },
      { x: -46, z: -4, species: 'lobo_selvagem', lv: 3 },
      { x: -56, z: 14, species: 'goblin', lv: 3 },
      { x: -48, z: 26, species: 'sombra_errante', lv: 4 },
      // Ancient Ruins (East: Skeletons, Crystal Golems, Stone Titans)
      { x: 34, z: -6, species: 'esqueleto_guerreiro', lv: 3 },
      { x: 46, z: -14, species: 'golem_cristal', lv: 4 },
      { x: 58, z: -4, species: 'esqueleto_guerreiro', lv: 5 },
      { x: 64, z: 10, species: 'golem_cristal', lv: 5 },
      // North Royal Castle & Abyssal Dungeon Approaches
      { x: -14, z: -40, species: 'lobo_selvagem', lv: 5 },
      { x: 15, z: -42, species: 'esqueleto_guerreiro', lv: 6 },
      { x: 46, z: -44, species: 'sombra_errante', lv: 7 },
      { x: 58, z: -48, species: 'tita_pedra', lv: 8 },
    ];

    const waveOffset = Math.max(0, wave - 1);
    for (const sp of regionalSpots) {
      const entity = this.spawnEnemy(sp.species, sp.x, sp.z, sp.lv + waveOffset);
      if (sound && sp.species === 'tita_pedra') {
        sound.playMonsterRoar(sp.species, entity.root.position, 'spawn');
      }
    }
  }

  public spawnWave(wave: number, playerPos: THREE.Vector3, sound?: SoundEngine) {
    if (this.enemies.length === 0 && wave === 1) {
      this.spawnWorldRegions(wave, sound);
      return;
    }

    const totalCount = Math.min(4 + wave, 8);
    let spawnedRoars = 0;
    for (let i = 0; i < totalCount; i++) {
      const angle = (i / totalCount) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 24 + Math.random() * 34;
      const sx = playerPos.x + Math.cos(angle) * dist;
      const sz = playerPos.z + Math.sin(angle) * dist;

      // Never spawn monsters inside safe Village / Sanctuary zones
      if (getZoneAt(sx, sz).isSafeZone) continue;

      const biome = getBiomeAt(sx, sz);
      const pool = BIOME_DEFINITIONS[biome].monsterPool;
      const species = pool[Math.floor(Math.random() * pool.length)] ?? 'slime';
      const monsterLv = this.getRegionMonsterLevel(sx, sz, wave);

      const entity = this.spawnEnemy(species, sx, sz, monsterLv);
      if (sound && spawnedRoars < 1 && i === 0) {
        sound.playMonsterRoar(species, entity.root.position, 'spawn');
        spawnedRoars += 1;
      }
    }
  }

  public spawnEnemy(
    speciesInput: MonsterSpeciesId,
    x: number,
    z: number,
    level = 1,
  ) {
    const species = resolveMonsterSpeciesId(speciesInput);
    const def = getMonsterDefinition(species);

    const root = new THREE.Group();
    const y = groundHeightAt(x, z);
    root.position.set(x, y, z);

    const glbOverride =
      this.glbSystem.getMonsterOverride(species) ??
      this.glbSystem.getMonsterOverride(speciesInput);
    let rig: ProceduralMonsterRig | null = null;
    let glbAnimator: GLBAnimationController | null = null;

    if (glbOverride) {
      const inst = this.glbSystem.instantiate(glbOverride);
      root.add(inst.group);
      glbAnimator = inst.animator;
    } else {
      rig = createMonsterBySpecies(species, this.textures);
      root.add(rig.group);
    }

    const barHeight =
      def.aiBehavior === 'slime_hop'
        ? 1.35
        : def.aiBehavior === 'quadruped_lunge'
          ? 1.55
          : def.aiBehavior === 'heavy_melee'
            ? 2.65
            : 2.25;

    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.13),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }),
    );
    hpBarBg.position.y = barHeight;

    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.14, 0.085),
      new THREE.MeshBasicMaterial({
        color:
          def.aiBehavior === 'heavy_melee'
            ? 0xf97316
            : def.aiBehavior === 'ranged_caster'
              ? 0x22d3ee
              : def.aiBehavior === 'slime_hop'
                ? 0x38bdf8
                : 0xf43f5e,
        side: THREE.DoubleSide,
      }),
    );
    hpBarFill.position.z = 0.01;
    hpBarBg.add(hpBarFill);
    root.add(hpBarBg);

    const labelSprite = createMonsterNameplate(def.name, level, def.aiBehavior);
    labelSprite.position.y = barHeight + 0.34;
    root.add(labelSprite);

    const scaleMult = 1 + (level - 1) * 0.22;
    const maxHp = Math.round(def.baseHp * scaleMult);
    const damage = Math.round(def.baseDamage + level * 2.1);

    this.group.add(root);
    const entity: EnemyEntity = {
      id: this.nextId++,
      name: def.name,
      level,
      species,
      behavior: def.aiBehavior,
      root,
      rig,
      glbAnimator,
      hp: maxHp,
      maxHp,
      speed: def.speed,
      radius: 0.65 * def.sizeScale,
      aggroRadius: def.aggroRadius,
      leashRadius: def.leashRadius,
      attackRange: def.attackRange,
      damage,
      attackCooldown: 0.6 + Math.random() * 0.8,
      telegraphTimer: 0,
      hitstunTimer: 0,
      flashTimer: 0,
      hopHeightOffset: 0,
      velocity: new THREE.Vector3(),
      homePos: new THREE.Vector3(x, y, z),
      hpBarBg,
      hpBarFill,
      labelSprite,
      scoreValue: 100 + def.xpReward * 2 + level * 20,
      xpValue: Math.round(def.xpReward * (1 + (level - 1) * 0.25)),
      coinValue: Math.round(def.coinReward * (1 + (level - 1) * 0.2)),
      lastStepIndex: 0,
    };
    this.enemies.push(entity);
    return entity;
  }

  public refreshArchetypeModels(speciesInput: MonsterSpeciesId) {
    const resolved = resolveMonsterSpeciesId(speciesInput);
    const glbOverride =
      this.glbSystem.getMonsterOverride(resolved) ??
      this.glbSystem.getMonsterOverride(speciesInput);

    for (const e of this.enemies) {
      if (e.species !== resolved) continue;
      if (e.rig) {
        e.root.remove(e.rig.group);
        e.rig = null;
      }
      e.glbAnimator?.dispose();
      e.glbAnimator = null;

      const toRemove = e.root.children.filter(
        (c) => c !== e.hpBarBg && c !== e.labelSprite,
      );
      for (const c of toRemove) e.root.remove(c);

      if (glbOverride) {
        const inst = this.glbSystem.instantiate(glbOverride);
        e.root.add(inst.group);
        e.glbAnimator = inst.animator;
      } else {
        e.rig = createMonsterBySpecies(resolved, this.textures);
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
    let primaryHitPos: THREE.Vector3 | undefined;
    let primarySpecies: MonsterSpeciesId | undefined;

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
      if (!primaryHitPos) {
        primaryHitPos = e.root.position.clone();
        primarySpecies = e.species;
      }
      e.hp -= evt.damage;
      e.hitstunTimer = 0.24;
      e.flashTimer = 0.16;
      e.telegraphTimer = 0;
      e.velocity.copy(toEnemy).multiplyScalar(evt.knockback);
      e.glbAnimator?.setState('hit', true);

      particles.spawnBurst(
        new THREE.Vector3(e.root.position.x, e.root.position.y + 0.9, e.root.position.z),
        e.behavior === 'slime_hop' ? 0x38bdf8 : evt.isSkill ? 0x38bdf8 : 0xfbbf24,
        10,
        6,
      );

      if (e.hp <= 0) {
        this.killEnemy(i, sound, particles, onKill);
      } else {
        const ratio = Math.max(0.02, e.hp / e.maxHp);
        e.hpBarFill.scale.x = ratio;
        e.hpBarFill.position.x = -(1 - ratio) * 0.57;
      }
    }

    if (hitAny) {
      sound.playHit(evt.isSkill, primaryHitPos, primarySpecies);
      onHitFeedback();
    }
  }

  private killEnemy(
    index: number,
    sound: SoundEngine,
    particles: ParticleSystem,
    onKill: (data: EnemyKillCallbackData) => void,
  ) {
    const e = this.enemies[index];
    sound.playMonsterRoar(e.species, e.root.position, 'death');
    particles.spawnBurst(
      new THREE.Vector3(e.root.position.x, e.root.position.y + 0.85, e.root.position.z),
      e.behavior === 'slime_hop'
        ? 0x38bdf8
        : e.behavior === 'heavy_melee'
          ? 0xf97316
          : 0xf43f5e,
      18,
      7.2,
    );

    const dropKind: 'health' | 'aether' = Math.random() < 0.35 ? 'health' : 'aether';
    const dropMesh = createPickupCrystal(dropKind);
    dropMesh.position.copy(e.root.position);
    this.group.add(dropMesh);
    this.drops.push({
      kind: dropKind,
      mesh: dropMesh,
      pos: e.root.position.clone(),
      life: 20,
    });

    const droppedItemId = rollSpeciesDrop(e.species, e.level);
    onKill({
      score: e.scoreValue,
      archetype: e.species,
      monsterLevel: e.level,
      xpReward: e.xpValue,
      coinReward: e.coinValue,
      droppedItemId,
    });

    e.glbAnimator?.dispose();
    (e.labelSprite.material as THREE.SpriteMaterial).map?.dispose();
    (e.labelSprite.material as THREE.SpriteMaterial).dispose();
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
    wave: number,
    isPlayerInSafeZone: boolean,
    onPlayerHurt: () => void,
    onPickup: (kind: 'health' | 'aether') => void,
  ) {
    const playerPos = player.root.position;
    const toPlayer = new THREE.Vector3();
    const toHome = new THREE.Vector3();

    // Despawn very distant roaming monsters (> 98m) & dynamically populate nearby biome
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const distPlayer = Math.hypot(
        e.root.position.x - playerPos.x,
        e.root.position.z - playerPos.z,
      );
      if (distPlayer > 98) {
        e.glbAnimator?.dispose();
        (e.labelSprite.material as THREE.SpriteMaterial).map?.dispose();
        (e.labelSprite.material as THREE.SpriteMaterial).dispose();
        this.group.remove(e.root);
        this.enemies.splice(i, 1);
      }
    }

    this.spawnTickTimer += dt;
    if (this.spawnTickTimer > 6.5 && this.enemies.length < 13) {
      this.spawnTickTimer = 0;
      this.spawnWave(wave, playerPos, sound);
    }

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      e.hpBarBg.quaternion.copy(camera.quaternion);

      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        e.root.scale.setScalar(1.06);
      } else {
        e.root.scale.setScalar(1);
      }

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
        const distHome = Math.hypot(
          e.root.position.x - e.homePos.x,
          e.root.position.z - e.homePos.z,
        );

        e.attackCooldown = Math.max(0, e.attackCooldown - dt);

        if (isPlayerInSafeZone || dist > e.aggroRadius || distHome > e.leashRadius) {
          toHome.subVectors(e.homePos, e.root.position);
          toHome.y = 0;
          const homeDist = toHome.length();
          if (homeDist > 2.2) {
            toHome.divideScalar(homeDist);
            e.root.rotation.y = Math.atan2(toHome.x, toHome.z);
            e.root.position.addScaledVector(toHome, e.speed * 0.65 * dt);
            e.glbAnimator?.setState('walk');
          } else {
            e.glbAnimator?.setState('idle');
          }
          e.hopHeightOffset = 0;
        } else {
          const yaw = Math.atan2(toPlayer.x, toPlayer.z);
          e.root.rotation.y = yaw;

          if (e.telegraphTimer > 0) {
            e.telegraphTimer -= dt;
            if (e.telegraphTimer <= 0) {
              if (e.behavior === 'ranged_caster') {
                const dir = toPlayer.clone().normalize();
                const projMesh = new THREE.Mesh(this.projGeo, this.projMat);
                const spawnPos = new THREE.Vector3(
                  e.root.position.x,
                  e.root.position.y + 1.35,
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
                sound.playSentinelCast(spawnPos);
                e.attackCooldown = 2.0;
              } else {
                // Slime / Wolf lunge forward on strike
                if (e.behavior === 'slime_hop' || e.behavior === 'quadruped_lunge') {
                  toPlayer.normalize();
                  e.velocity.copy(toPlayer).multiplyScalar(7.5);
                }
                if (dist <= e.attackRange + player.radius + 0.55) {
                  if (player.takeDamage(e.damage, sound, particles)) {
                    onPlayerHurt();
                  }
                }
                e.attackCooldown = e.behavior === 'heavy_melee' ? 1.85 : 1.25;
              }
            }
          } else if (dist > e.attackRange) {
            if (dist > 0.01) {
              toPlayer.divideScalar(dist);
              const hopBoost =
                e.behavior === 'slime_hop'
                  ? Math.max(0.25, Math.abs(Math.sin(elapsed * 4.2 + e.id)))
                  : 1;
              e.root.position.addScaledVector(toPlayer, e.speed * hopBoost * dt);
              if (e.behavior === 'slime_hop') {
                e.hopHeightOffset = Math.max(0, Math.sin(elapsed * 4.2 + e.id)) * 0.42;
              }
            }
            e.glbAnimator?.setState('run');
            const stepRate =
              e.behavior === 'slime_hop'
                ? 4.2
                : e.behavior === 'heavy_melee'
                  ? 4.5
                  : 8.5;
            const stepIdx = Math.floor((elapsed * stepRate + e.id) / Math.PI);
            if (stepIdx !== e.lastStepIndex) {
              e.lastStepIndex = stepIdx;
              if (dist < 38) {
                sound.playMonsterStep(e.species, e.root.position);
              }
            }
          } else {
            e.hopHeightOffset = 0;
            if (e.behavior === 'ranged_caster' && dist < 5.5) {
              toPlayer.divideScalar(Math.max(dist, 0.01));
              e.root.position.addScaledVector(toPlayer, -e.speed * 0.55 * dt);
            }

            if (e.attackCooldown <= 0) {
              e.telegraphTimer = e.behavior === 'heavy_melee' ? 0.46 : 0.28;
              sound.playMonsterRoar(e.species, e.root.position, 'telegraph');
              e.glbAnimator?.setState('attack', true);
            } else {
              e.glbAnimator?.setState('idle');
            }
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
      e.root.position.y = groundHeightAt(resolved.x, resolved.z) + e.hopHeightOffset;

      if (e.glbAnimator) {
        e.glbAnimator.update(dt);
      } else if (e.rig) {
        this.animateProceduralMonster(e, elapsed);
      }
    }

    // Update ranged projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      const distToPlayer = Math.hypot(p.pos.x - playerPos.x, p.pos.z - playerPos.z);
      const hitY = Math.abs(p.pos.y - (playerPos.y + 1.0)) < 1.1;

      if (distToPlayer < player.radius + 0.35 && hitY) {
        sound.playMagicImpact(p.pos);
        if (player.takeDamage(p.damage, sound, particles)) {
          onPlayerHurt();
        }
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.life <= 0 || p.pos.y < groundHeightAt(p.pos.x, p.pos.z)) {
        if (p.pos.y < groundHeightAt(p.pos.x, p.pos.z)) {
          sound.playMagicImpact(p.pos);
        }
        this.group.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update Loot Drops
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt;
      d.mesh.rotation.y = elapsed * 2.2;
      d.mesh.position.y =
        groundHeightAt(d.pos.x, d.pos.z) + Math.sin(elapsed * 3.5 + i) * 0.12;

      const dist = Math.hypot(d.pos.x - playerPos.x, d.pos.z - playerPos.z);
      if (dist < 1.65) {
        if (d.kind === 'health') {
          player.heal(25);
        } else {
          player.stamina = Math.min(player.maxStamina, player.stamina + 35);
          player.restoreMana(18);
        }
        sound.playPickup(d.kind === 'health', d.pos);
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

    // Showcase Slime squash & stretch + core bob
    if (e.behavior === 'slime_hop') {
      const wobble = Math.sin(elapsed * 4.2 + e.id);
      const squashY = e.telegraphTimer > 0 ? 0.68 : 1 + wobble * 0.14;
      const stretchXZ = e.telegraphTimer > 0 ? 1.28 : 1 - wobble * 0.08;
      rig.body.scale.set(stretchXZ, squashY, stretchXZ);
      rig.coreMesh.rotation.y = elapsed * 1.4;
      rig.coreMesh.position.y = 0.36 + Math.sin(elapsed * 3 + e.id) * 0.04;
      return;
    }

    // Quadruped Wolf gait & tail wag
    if (e.behavior === 'quadruped_lunge') {
      const stride = Math.sin(elapsed * 9.5 + e.id) * 0.55;
      if (rig.leftLeg && rig.rightLeg && rig.backLeftLeg && rig.backRightLeg) {
        rig.leftLeg.rotation.x = stride;
        rig.rightLeg.rotation.x = -stride;
        rig.backLeftLeg.rotation.x = -stride;
        rig.backRightLeg.rotation.x = stride;
      }
      if (rig.tail) {
        rig.tail.rotation.y = Math.sin(elapsed * 6 + e.id) * 0.3;
      }
      rig.head.rotation.x = e.telegraphTimer > 0 ? -0.3 : 0.05 * Math.sin(elapsed * 4);
      return;
    }

    if (e.behavior === 'ranged_caster') {
      rig.body.position.y = 1.45 + Math.sin(elapsed * 2.8 + e.id) * 0.18;
      rig.coreMesh.rotation.y = elapsed * 1.6;
      if (rig.orbiters) {
        rig.orbiters.rotation.y = -elapsed * 2.4;
      }
      return;
    }

    const phase = elapsed * (e.behavior === 'heavy_melee' ? 4.5 : 8.5) + e.id;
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
  }

  public clearAll() {
    for (const e of this.enemies) {
      e.glbAnimator?.dispose();
      (e.labelSprite.material as THREE.SpriteMaterial).map?.dispose();
      (e.labelSprite.material as THREE.SpriteMaterial).dispose();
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
