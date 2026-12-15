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
import { MonsterRank, MonsterSpeciesId, ProceduralMonsterRig } from '../types';
import { ParticleSystem } from './ParticleSystem';
import { PlayerAttackEvent, PlayerController } from './PlayerController';

const BOSS_COOLDOWN_MS = 120000;

interface WorldBossSpawnSpot {
  id: string;
  species: MonsterSpeciesId;
  x: number;
  z: number;
  level: number;
}

export const WORLD_BOSS_SPOTS: WorldBossSpawnSpot[] = [
  { id: 'boss_tita', species: 'tita_pedra', x: 58, z: -48, level: 10 },
  { id: 'boss_lich', species: 'lich', x: 64, z: -64, level: 15 },
  { id: 'boss_hidra', species: 'hidra', x: -50, z: 104, level: 16 },
  { id: 'boss_behemoth', species: 'behemoth', x: 110, z: 38, level: 18 },
  { id: 'boss_serafim', species: 'serafim_divino', x: -96, z: -98, level: 20 },
  { id: 'boss_demonio', species: 'senhor_demonio', x: 98, z: 112, level: 21 },
  { id: 'boss_dragao', species: 'dragao_anciao', x: 120, z: 22, level: 22 },
  { id: 'boss_transcendental', species: 'entidade_transcendental', x: 102, z: -98, level: 25 },
];

interface EnemyEntity {
  id: number;
  bossSpotId?: string;
  name: string;
  level: number;
  rank: MonsterRank;
  isBoss: boolean;
  bossPhase: 1 | 2 | 3;
  species: MonsterSpeciesId;
  behavior: MonsterAiBehavior;
  root: THREE.Group;
  rig: ProceduralMonsterRig | null;
  glbAnimator: GLBAnimationController | null;
  auraRing?: THREE.Mesh;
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
  isArrow: boolean;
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
  isBoss: boolean;
  bossSpotId?: string;
}

const RANK_BADGE: Partial<Record<MonsterRank, string>> = {
  rare: '★ ',
  elite: '⚔ ',
  region_boss: '👑 ',
  dungeon_boss: '💀 ',
  dragon: '🐉 ',
  divine: '☀ ',
  transcendental: '✦ ',
};

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m?.dispose();
    }
  });
}

function createMonsterNameplate(
  name: string,
  level: number,
  behavior: MonsterAiBehavior,
  rank: MonsterRank,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 60;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 320, 60);
  ctx.fillStyle = rank === 'normal' ? 'rgba(11, 17, 32, 0.8)' : 'rgba(20, 12, 34, 0.9)';
  ctx.strokeStyle =
    rank === 'transcendental'
      ? 'rgba(192, 132, 252, 0.95)'
      : rank === 'divine'
        ? 'rgba(251, 191, 36, 0.95)'
        : rank === 'dragon' || rank === 'region_boss' || rank === 'dungeon_boss'
          ? 'rgba(244, 63, 94, 0.95)'
          : rank === 'elite'
            ? 'rgba(249, 115, 22, 0.9)'
            : rank === 'rare'
              ? 'rgba(56, 189, 248, 0.9)'
              : behavior === 'ranged_caster'
                ? 'rgba(34, 211, 238, 0.85)'
                : 'rgba(244, 63, 94, 0.85)';
  ctx.lineWidth = rank === 'normal' ? 2 : 3;
  ctx.beginPath();
  ctx.roundRect(10, 8, 300, 42, 10);
  ctx.fill();
  ctx.stroke();

  const prefix = RANK_BADGE[rank] ?? '';
  ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rank === 'divine' ? '#fef08a' : rank === 'transcendental' ? '#f0abfc' : '#f8fafc';
  ctx.fillText(`${prefix}Nv.${level} ${name}`, 160, 29);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
  });
  const sprite = new THREE.Sprite(mat);
  const scaleW = rank === 'normal' ? 2.45 : 3.0;
  sprite.scale.set(scaleW, 0.52, 1);
  return sprite;
}

export class EnemyManager {
  public readonly group = new THREE.Group();
  private enemies: EnemyEntity[] = [];
  private projectiles: EnemyProjectile[] = [];
  private drops: LootDrop[] = [];
  private nextId = 1;
  private spawnTickTimer = 0;
  private maxSimultaneousEnemies = 14;
  private defeatedBosses: Record<string, number> = {};

  private textures: TextureBundle;
  private glbSystem: GLBAssetSystem;

  private projGeo = new THREE.SphereGeometry(0.24, 10, 8);
  private projMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  private bossProjMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  private arrowGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6);
  private arrowMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });

  constructor(
    textures: TextureBundle,
    glbSystem: GLBAssetSystem,
    defeatedBosses: Record<string, number> = {},
  ) {
    this.textures = textures;
    this.glbSystem = glbSystem;
    this.defeatedBosses = defeatedBosses;
    this.arrowGeo.rotateX(Math.PI / 2);
  }

  public get aliveCount(): number {
    return this.enemies.length;
  }

  public get bossCooldowns(): Record<string, number> {
    return this.defeatedBosses;
  }

  public setMaxEnemies(cap: number) {
    this.maxSimultaneousEnemies = Math.max(8, Math.min(20, cap));
  }

  private getRegionMonsterLevel(x: number, z: number, wave: number): number {
    const biome = getBiomeAt(x, z);
    const biomeLv = BIOME_DEFINITIONS[biome].recommendedLevel;
    const dist = Math.hypot(x, z);
    // Guarantee weak starter monsters near central village/sanctuary
    if (dist < 44) {
      return Math.min(3, Math.max(1, biomeLv + Math.floor(Math.random() * 2)));
    }
    const distBonus = Math.floor(Math.max(0, dist - 34) / 46);
    const waveBoost = Math.floor((wave - 1) * 0.35);
    return Math.max(1, biomeLv + distBonus + waveBoost + Math.floor(Math.random() * 2));
  }

  public spawnWorldRegions(wave: number, sound?: SoundEngine) {
    const regionalSpots: Array<{
      x: number;
      z: number;
      species: MonsterSpeciesId;
      lv: number;
    }> = [
      // Starter Meadow & Village Outskirts (strictly gentle Lv 1-2 Slimes/Boars)
      { x: -19, z: -4, species: 'slime', lv: 1 },
      { x: 18, z: -12, species: 'slime', lv: 1 },
      { x: -12, z: -22, species: 'javali_selvagem', lv: 2 },
      // Whispering Forest (West: Wolves, Goblins & Goblin Archers)
      { x: -32, z: 6, species: 'lobo_selvagem', lv: 2 },
      { x: -38, z: 18, species: 'goblin', lv: 2 },
      { x: -46, z: -4, species: 'lobo_selvagem', lv: 3 },
      { x: -56, z: 14, species: 'goblin_arqueiro', lv: 3 },
      { x: -48, z: 26, species: 'aranha_gigante', lv: 4 },
      // Ancient Ruins (East: Skeletons & Crystal Golems)
      { x: 34, z: -6, species: 'esqueleto_guerreiro', lv: 3 },
      { x: 46, z: -14, species: 'golem_cristal', lv: 4 },
      { x: 54, z: 4, species: 'esqueleto_arqueiro', lv: 5 },
      // North Royal Castle Approaches
      { x: -14, z: -40, species: 'lobo_sombrio', lv: 5 },
      { x: 15, z: -42, species: 'esqueleto_guerreiro', lv: 6 },
    ];

    const waveOffset = Math.max(0, Math.min(4, wave - 1));
    for (const sp of regionalSpots) {
      this.spawnEnemy(sp.species, sp.x, sp.z, sp.lv + waveOffset);
    }

    // Spawn nearby/world bosses that aren't on defeat cooldown
    this.ensureNearbyWorldBosses(0, 0, sound);
  }

  private ensureNearbyWorldBosses(playerX: number, playerZ: number, sound?: SoundEngine) {
    const now = Date.now();
    for (const boss of WORLD_BOSS_SPOTS) {
      const dist = Math.hypot(boss.x - playerX, boss.z - playerZ);
      if (dist > 85) continue;
      const cd = this.defeatedBosses[boss.id] ?? 0;
      if (now < cd) continue;
      if (this.enemies.some((e) => e.bossSpotId === boss.id)) continue;

      const entity = this.spawnEnemy(boss.species, boss.x, boss.z, boss.level, boss.id);
      if (sound && dist < 48) {
        sound.playMonsterRoar(boss.species, entity.root.position, 'spawn');
      }
    }
  }

  public spawnWave(
    wave: number,
    playerPos: THREE.Vector3,
    sound?: SoundEngine,
    isNight = false,
  ) {
    if (this.enemies.length === 0 && wave === 1) {
      this.spawnWorldRegions(wave, sound);
      return;
    }

    this.ensureNearbyWorldBosses(playerPos.x, playerPos.z, sound);

    const roomLeft = Math.max(0, this.maxSimultaneousEnemies - this.enemies.length);
    const totalCount = Math.min(roomLeft, 3 + Math.min(4, wave));
    if (totalCount <= 0) return;

    let spawnedRoars = 0;
    for (let i = 0; i < totalCount; i++) {
      const angle = (i / totalCount) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 26 + Math.random() * 34;
      const sx = playerPos.x + Math.cos(angle) * dist;
      const sz = playerPos.z + Math.sin(angle) * dist;

      if (getZoneAt(sx, sz).isSafeZone) continue;

      const biome = getBiomeAt(sx, sz);
      const bDef = BIOME_DEFINITIONS[biome];
      const pool = isNight ? bDef.nightMonsterPool : bDef.monsterPool;
      let species = pool[Math.floor(Math.random() * pool.length)] ?? 'slime';

      // Prevent strong bosses from randomly spawning inside starter radius
      const sDef = getMonsterDefinition(species);
      if (Math.hypot(sx, sz) < 46 && (sDef.isBoss || sDef.recommendedLevel > 6)) {
        species = isNight ? 'lobo_sombrio' : 'slime';
      }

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
    bossSpotId?: string,
  ) {
    const species = resolveMonsterSpeciesId(speciesInput);
    const def = getMonsterDefinition(species);
    const isBoss = Boolean(def.isBoss || bossSpotId);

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

    // Glowing Aura Ring for Rare / Elite / Boss enemies
    let auraRing: THREE.Mesh | undefined;
    if (def.rank !== 'normal') {
      const ringColor =
        def.rank === 'transcendental'
          ? 0xc084fc
          : def.rank === 'divine'
            ? 0xfbbf24
            : def.rank === 'dragon' || isBoss
              ? 0xf43f5e
              : def.rank === 'elite'
                ? 0xf97316
                : 0x38bdf8;
      auraRing = new THREE.Mesh(
        new THREE.RingGeometry(0.95 * def.sizeScale, 1.2 * def.sizeScale, 28),
        new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: isBoss ? 0.72 : 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.06;
      root.add(auraRing);
    }

    const barHeight =
      def.aiBehavior === 'slime_hop'
        ? 1.35 * def.sizeScale
        : def.aiBehavior === 'quadruped_lunge'
          ? 1.45 * def.sizeScale
          : isBoss
            ? 2.7 * def.sizeScale
            : def.aiBehavior === 'heavy_melee'
              ? 2.4 * def.sizeScale
              : 2.15 * def.sizeScale;

    const barWidth = isBoss ? 2.1 : 1.22;
    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(barWidth, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }),
    );
    hpBarBg.position.y = barHeight;

    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(barWidth - 0.08, 0.09),
      new THREE.MeshBasicMaterial({
        color: isBoss
          ? 0xe11d48
          : def.aiBehavior === 'heavy_melee'
            ? 0xf97316
            : def.aiBehavior === 'ranged_caster'
              ? 0x22d3ee
              : def.aiBehavior === 'ranged_bow'
                ? 0x4ade80
                : def.aiBehavior === 'slime_hop'
                  ? 0x38bdf8
                  : 0xf43f5e,
        side: THREE.DoubleSide,
      }),
    );
    hpBarFill.position.z = 0.01;
    hpBarBg.add(hpBarFill);
    root.add(hpBarBg);

    const labelSprite = createMonsterNameplate(def.name, level, def.aiBehavior, def.rank);
    labelSprite.position.y = barHeight + 0.36;
    root.add(labelSprite);

    const scaleMult = 1 + (level - 1) * 0.2;
    const rankHpMult =
      def.rank === 'elite' ? 1.25 : def.rank === 'rare' ? 1.15 : 1.0;
    const maxHp = Math.round(def.baseHp * scaleMult * rankHpMult);
    const damage = Math.round(def.baseDamage + level * 2.0);

    this.group.add(root);
    const entity: EnemyEntity = {
      id: this.nextId++,
      bossSpotId,
      name: def.name,
      level,
      rank: def.rank,
      isBoss,
      bossPhase: 1,
      species,
      behavior: def.aiBehavior,
      root,
      rig,
      glbAnimator,
      auraRing,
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
      xpValue: Math.round(def.xpReward * (1 + (level - 1) * 0.22)),
      coinValue: Math.round(def.coinReward * (1 + (level - 1) * 0.18)),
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
        disposeObjectTree(e.rig.group);
        e.rig = null;
      }
      e.glbAnimator?.dispose();
      e.glbAnimator = null;

      const toRemove = e.root.children.filter(
        (c) => c !== e.hpBarBg && c !== e.labelSprite && c !== e.auraRing,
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

  private spawnProjectile(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    speed: number,
    damage: number,
    isArrow: boolean,
    isBossOrb = false,
  ) {
    const mesh = new THREE.Mesh(
      isArrow ? this.arrowGeo : this.projGeo,
      isArrow ? this.arrowMat : isBossOrb ? this.bossProjMat : this.projMat,
    );
    mesh.position.copy(origin);
    if (isArrow) {
      mesh.rotation.y = Math.atan2(dir.x, dir.z);
    }
    this.group.add(mesh);
    this.projectiles.push({
      mesh,
      pos: origin.clone(),
      vel: dir.clone().multiplyScalar(speed),
      life: 3.2,
      damage,
      isArrow,
    });
  }

  private triggerBossPhaseTransition(
    e: EnemyEntity,
    newPhase: 2 | 3,
    player: PlayerController,
    sound: SoundEngine,
    particles: ParticleSystem,
    onPlayerHurt: () => void,
  ) {
    e.bossPhase = newPhase;
    e.attackCooldown = 0.5;
    e.speed *= newPhase === 2 ? 1.12 : 1.18;
    e.damage = Math.round(e.damage * 1.12);

    const ringHex = newPhase === 3 ? 0xf43f5e : 0xf59e0b;
    sound.playBossPhase(e.root.position);
    particles.spawnShockwave(e.root.position, ringHex, newPhase === 3 ? 7.2 : 5.6);
    particles.spawnBurst(
      new THREE.Vector3(e.root.position.x, e.root.position.y + 1.4, e.root.position.z),
      ringHex,
      18,
      7.5,
    );

    // Radial Boss Orb Volley
    const count = newPhase === 3 ? 8 : 5;
    const spawnOrigin = new THREE.Vector3(
      e.root.position.x,
      e.root.position.y + 1.4,
      e.root.position.z,
    );
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      this.spawnProjectile(spawnOrigin, dir, 12.5, Math.round(e.damage * 0.72), false, true);
    }

    // Close-range shockwave hit
    const d = Math.hypot(
      player.root.position.x - e.root.position.x,
      player.root.position.z - e.root.position.z,
    );
    if (d <= 5.4) {
      if (player.takeDamage(Math.round(e.damage * 0.75), sound, particles)) {
        onPlayerHurt();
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

      if (dist > 0.001) toEnemy.divideScalar(dist);
      else toEnemy.copy(evt.forward);

      const dot = toEnemy.dot(evt.forward);
      if (dot < evt.arcDot) continue;

      hitAny = true;
      if (!primaryHitPos) {
        primaryHitPos = e.root.position.clone();
        primarySpecies = e.species;
      }
      e.hp -= evt.damage;
      e.hitstunTimer = e.isBoss ? 0.08 : 0.24;
      e.flashTimer = 0.16;
      if (!e.isBoss) {
        e.telegraphTimer = 0;
      }
      e.velocity.copy(toEnemy).multiplyScalar(e.isBoss ? evt.knockback * 0.25 : evt.knockback);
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
        const halfBar = (e.isBoss ? 2.02 : 1.14) * 0.5;
        e.hpBarFill.scale.x = ratio;
        e.hpBarFill.position.x = -(1 - ratio) * halfBar;
      }
    }

    if (hitAny) {
      sound.playHit(evt.isSkill, primaryHitPos, primarySpecies);
      onHitFeedback();
    }
  }

  private removeEnemyAt(index: number) {
    const e = this.enemies[index];
    e.glbAnimator?.dispose();
    disposeObjectTree(e.root);
    (e.labelSprite.material as THREE.SpriteMaterial).map?.dispose();
    (e.labelSprite.material as THREE.SpriteMaterial).dispose();
    this.group.remove(e.root);
    this.enemies.splice(index, 1);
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
      e.isBoss ? 0xfbbf24 : e.behavior === 'slime_hop' ? 0x38bdf8 : 0xf43f5e,
      e.isBoss ? 28 : 16,
      e.isBoss ? 8.5 : 7.0,
    );

    if (e.bossSpotId) {
      this.defeatedBosses[e.bossSpotId] = Date.now() + BOSS_COOLDOWN_MS;
    }

    const dropCount = e.isBoss ? 3 : 1;
    for (let k = 0; k < dropCount; k++) {
      const dropKind: 'health' | 'aether' = k === 0 && Math.random() < 0.45 ? 'health' : 'aether';
      const dropMesh = createPickupCrystal(dropKind);
      const ox = (k - (dropCount - 1) * 0.5) * 1.1;
      dropMesh.position.set(e.root.position.x + ox, e.root.position.y, e.root.position.z);
      this.group.add(dropMesh);
      this.drops.push({
        kind: dropKind,
        mesh: dropMesh,
        pos: dropMesh.position.clone(),
        life: 24,
      });
    }

    const droppedItemId = rollSpeciesDrop(e.species, e.level);
    onKill({
      score: e.scoreValue,
      archetype: e.species,
      monsterLevel: e.level,
      xpReward: e.xpValue,
      coinReward: e.coinValue,
      droppedItemId,
      isBoss: e.isBoss,
      bossSpotId: e.bossSpotId,
    });

    this.removeEnemyAt(index);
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
    isNight = false,
  ) {
    const playerPos = player.root.position;
    const toPlayer = new THREE.Vector3();
    const toHome = new THREE.Vector3();

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const distPlayer = Math.hypot(
        e.root.position.x - playerPos.x,
        e.root.position.z - playerPos.z,
      );
      if (distPlayer > 105) {
        this.removeEnemyAt(i);
      }
    }

    this.spawnTickTimer += dt;
    if (this.spawnTickTimer > 6.5 && this.enemies.length < this.maxSimultaneousEnemies) {
      this.spawnTickTimer = 0;
      this.spawnWave(wave, playerPos, sound, isNight);
    }

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const distToPlayerRaw = Math.hypot(
        e.root.position.x - playerPos.x,
        e.root.position.z - playerPos.z,
      );
      const isLodNear = distToPlayerRaw < 54;

      if (isLodNear) {
        e.hpBarBg.quaternion.copy(camera.quaternion);
        if (e.auraRing) {
          e.auraRing.rotation.z = elapsed * (e.bossPhase > 1 ? 1.8 : 0.8);
        }
      }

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

      // Boss Multi-Phase HP Threshold Check
      if (e.isBoss && !isPlayerInSafeZone) {
        const hpRatio = e.hp / e.maxHp;
        if (e.bossPhase === 1 && hpRatio <= 0.6) {
          this.triggerBossPhaseTransition(e, 2, player, sound, particles, onPlayerHurt);
        } else if (e.bossPhase === 2 && hpRatio <= 0.25) {
          this.triggerBossPhaseTransition(e, 3, player, sound, particles, onPlayerHurt);
        }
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
              if (e.behavior === 'ranged_caster' || e.behavior === 'ranged_bow') {
                const isBow = e.behavior === 'ranged_bow';
                const dir = toPlayer.clone().normalize();
                const spawnPos = new THREE.Vector3(
                  e.root.position.x,
                  e.root.position.y + 1.25,
                  e.root.position.z,
                );
                this.spawnProjectile(spawnPos, dir, isBow ? 17.5 : 13.5, e.damage, isBow, e.isBoss);
                if (isBow) sound.playSlash(0, spawnPos);
                else sound.playSentinelCast(spawnPos);
                e.attackCooldown = isBow ? 1.65 : 2.0;
              } else {
                if (e.behavior === 'slime_hop' || e.behavior === 'quadruped_lunge') {
                  toPlayer.normalize();
                  e.velocity.copy(toPlayer).multiplyScalar(7.5);
                }
                if (e.behavior === 'boss_multiphase') {
                  particles.spawnShockwave(e.root.position, e.bossPhase === 3 ? 0xf43f5e : 0xf59e0b, 4.2);
                  if (e.bossPhase >= 2) {
                    const dir = toPlayer.clone().normalize();
                    this.spawnProjectile(
                      new THREE.Vector3(e.root.position.x, e.root.position.y + 1.4, e.root.position.z),
                      dir,
                      14.5,
                      Math.round(e.damage * 0.7),
                      false,
                      true,
                    );
                  }
                }
                if (dist <= e.attackRange + player.radius + 0.6) {
                  if (player.takeDamage(e.damage, sound, particles)) {
                    onPlayerHurt();
                  }
                }
                e.attackCooldown = e.isBoss ? (e.bossPhase === 3 ? 1.15 : 1.55) : e.behavior === 'heavy_melee' ? 1.85 : 1.25;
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
                : e.behavior === 'heavy_melee' || e.isBoss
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
            if ((e.behavior === 'ranged_caster' || e.behavior === 'ranged_bow') && dist < 5.5) {
              toPlayer.divideScalar(Math.max(dist, 0.01));
              e.root.position.addScaledVector(toPlayer, -e.speed * 0.58 * dt);
            }

            if (e.attackCooldown <= 0) {
              e.telegraphTimer = e.isBoss ? 0.52 : e.behavior === 'heavy_melee' ? 0.46 : 0.28;
              sound.playMonsterRoar(e.species, e.root.position, 'telegraph');
              e.glbAnimator?.setState('attack', true);
            } else {
              e.glbAnimator?.setState('idle');
            }
          }
        }
      }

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

      if (isLodNear) {
        if (e.glbAnimator) {
          e.glbAnimator.update(dt);
        } else if (e.rig) {
          this.animateProceduralMonster(e, elapsed);
        }
      }
    }

    // Update ranged projectiles & arrows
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
        disposeObjectTree(d.mesh);
        this.drops.splice(i, 1);
        continue;
      }

      if (d.life <= 0) {
        this.group.remove(d.mesh);
        disposeObjectTree(d.mesh);
        this.drops.splice(i, 1);
      }
    }
  }

  private animateProceduralMonster(e: EnemyEntity, elapsed: number) {
    const rig = e.rig!;

    if (e.behavior === 'slime_hop') {
      const wobble = Math.sin(elapsed * 4.2 + e.id);
      const squashY = e.telegraphTimer > 0 ? 0.65 : 1 + wobble * 0.14;
      const stretchXZ = e.telegraphTimer > 0 ? 1.3 : 1 - wobble * 0.08;
      rig.body.scale.set(stretchXZ, squashY, stretchXZ);
      rig.coreMesh.rotation.y = elapsed * 1.4;
      rig.coreMesh.position.y = 0.36 + Math.sin(elapsed * 3 + e.id) * 0.04;
      if (rig.orbiters) rig.orbiters.rotation.y = elapsed * 2.5;
      return;
    }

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

    if (e.behavior === 'ranged_caster' || e.species === 'entidade_transcendental' || e.species === 'serafim_divino') {
      if (!rig.leftLeg) {
        rig.body.position.y = 1.25 + Math.sin(elapsed * 2.8 + e.id) * 0.18;
      }
      rig.coreMesh.rotation.y = elapsed * 1.6;
      if (rig.orbiters) {
        rig.orbiters.rotation.y = -elapsed * 2.4;
      }
      if (e.telegraphTimer > 0) {
        rig.rightArm.rotation.x = -1.45;
      }
      return;
    }

    const phase = elapsed * (e.behavior === 'heavy_melee' || e.isBoss ? 4.5 : 8.5) + e.id;
    const swing = Math.sin(phase) * 0.45;
    if (rig.leftLeg && rig.rightLeg) {
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(elapsed * 4 + e.id) * 0.25;
    }
    if (rig.orbiters) {
      rig.orbiters.rotation.y = elapsed * 1.8;
    }

    if (e.telegraphTimer > 0) {
      if (e.behavior === 'ranged_bow') {
        rig.leftArm.rotation.x = -1.35;
        rig.rightArm.rotation.x = -1.1;
      } else {
        rig.leftArm.rotation.x = -1.65;
        rig.rightArm.rotation.x = -1.65;
      }
      rig.coreMesh.scale.setScalar(1.25);
    } else {
      rig.leftArm.rotation.x = -swing * 0.7;
      rig.rightArm.rotation.x = swing * 0.7;
      rig.coreMesh.scale.setScalar(1);
    }
  }

  public clearAll() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      this.removeEnemyAt(i);
    }

    for (const p of this.projectiles) {
      this.group.remove(p.mesh);
    }
    this.projectiles.length = 0;

    for (const d of this.drops) {
      this.group.remove(d.mesh);
      disposeObjectTree(d.mesh);
    }
    this.drops.length = 0;
  }

  public dispose() {
    this.clearAll();
    this.projGeo.dispose();
    this.projMat.dispose();
    this.bossProjMat.dispose();
    this.arrowGeo.dispose();
    this.arrowMat.dispose();
  }
}
