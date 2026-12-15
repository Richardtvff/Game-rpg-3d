import * as THREE from 'three';
import { BiomeId, WorldZoneId, ZoneInfo } from '../types';

export const WATER_LEVEL = -0.85;

export interface WorldPoiDefinition {
  id: string;
  name: string;
  biome: BiomeId;
  x: number;
  z: number;
  radius: number;
  kind: 'camp' | 'ruin_fort' | 'waterfall' | 'oasis' | 'sanctum' | 'crater' | 'tower';
  chestType: 'chest_wood' | 'chest_rare' | 'chest_mythic' | 'hidden_relic';
}

export const WORLD_POIS: WorldPoiDefinition[] = [
  {
    id: 'poi_forest_camp',
    name: 'Acampamento da Clareira',
    biome: 'floresta',
    x: -44,
    z: 22,
    radius: 10,
    kind: 'camp',
    chestType: 'chest_wood',
  },
  {
    id: 'poi_west_waterfall',
    name: 'Cachoeira Sussurrante',
    biome: 'floresta',
    x: -46,
    z: -42,
    radius: 11,
    kind: 'waterfall',
    chestType: 'chest_rare',
  },
  {
    id: 'poi_enchanted_grove',
    name: 'Bosque Luminescente',
    biome: 'floresta_encantada',
    x: -102,
    z: 10,
    radius: 12,
    kind: 'sanctum',
    chestType: 'chest_rare',
  },
  {
    id: 'poi_ruins_watchfort',
    name: 'Fortaleza das Ruínas',
    biome: 'ruinas',
    x: 48,
    z: 14,
    radius: 11,
    kind: 'ruin_fort',
    chestType: 'chest_rare',
  },
  {
    id: 'poi_desert_oasis',
    name: 'Oásis da Miragem',
    biome: 'deserto',
    x: 28,
    z: 104,
    radius: 13,
    kind: 'oasis',
    chestType: 'chest_rare',
  },
  {
    id: 'poi_swamp_hut',
    name: 'Altar Submerso',
    biome: 'pantano',
    x: -48,
    z: 102,
    radius: 11,
    kind: 'tower',
    chestType: 'chest_rare',
  },
  {
    id: 'poi_snow_bastion',
    name: 'Torre Glacial de Boreas',
    biome: 'neve',
    x: 8,
    z: -116,
    radius: 12,
    kind: 'tower',
    chestType: 'chest_rare',
  },
  {
    id: 'poi_volcano_crater',
    name: 'Caldeira de Ignis',
    biome: 'vulcao',
    x: 108,
    z: 36,
    radius: 14,
    kind: 'crater',
    chestType: 'chest_mythic',
  },
  {
    id: 'poi_celestial_temple',
    name: 'Templo Solaris',
    biome: 'celestial',
    x: -96,
    z: -98,
    radius: 14,
    kind: 'sanctum',
    chestType: 'chest_mythic',
  },
  {
    id: 'poi_demonic_citadel',
    name: 'Cidadela Carmesim',
    biome: 'terras_demoniacas',
    x: 98,
    z: 112,
    radius: 14,
    kind: 'ruin_fort',
    chestType: 'chest_mythic',
  },
  {
    id: 'poi_astral_monolith',
    name: 'Monólito de Aetherion',
    biome: 'transcendental',
    x: 102,
    z: -98,
    radius: 14,
    kind: 'sanctum',
    chestType: 'chest_mythic',
  },
];

export const ZONE_CATALOG: Record<WorldZoneId, ZoneInfo> = {
  sanctuary: {
    id: 'sanctuary',
    biome: 'pradaria',
    name: 'Santuário Central',
    subtitle: 'Zona Segura · Altar das Runas',
    levelRange: 'Seguro',
    isSafeZone: true,
  },
  village: {
    id: 'village',
    biome: 'pradaria',
    name: 'Vila de Aetheria',
    subtitle: 'Praça, Taverna, Mercado, Forja e Jardins',
    levelRange: 'Seguro',
    isSafeZone: true,
  },
  whispering_forest: {
    id: 'whispering_forest',
    biome: 'floresta',
    name: 'Floresta Sussurrante',
    subtitle: 'Bosques Densos, Cachoeira e Acampamentos',
    levelRange: 'Nv. 1–6',
    isSafeZone: false,
  },
  enchanted_forest: {
    id: 'enchanted_forest',
    biome: 'floresta_encantada',
    name: 'Floresta Encantada',
    subtitle: 'Árvores Cristalinas, Cogumelos e Fadas de Éter',
    levelRange: 'Nv. 5–11',
    isSafeZone: false,
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    biome: 'ruinas',
    name: 'Ruínas Antigas',
    subtitle: 'Templos Quebrados, Fortalezas e Monólitos',
    levelRange: 'Nv. 3–9',
    isSafeZone: false,
  },
  royal_castle: {
    id: 'royal_castle',
    biome: 'pradaria',
    name: 'Castelo Real',
    subtitle: 'Bastilha da Fronteira Norte',
    levelRange: 'Nv. 5–11',
    isSafeZone: false,
  },
  abyssal_dungeon: {
    id: 'abyssal_dungeon',
    biome: 'ruinas',
    name: 'Masmorra: Cripta Abissal',
    subtitle: 'Portal das Sombras (Nordeste)',
    levelRange: 'Nv. 7–15',
    isSafeZone: false,
  },
  golden_desert: {
    id: 'golden_desert',
    biome: 'deserto',
    name: 'Deserto Dourado de Solara',
    subtitle: 'Dunas Ardentes, Oásis e Obeliscos Antigos',
    levelRange: 'Nv. 7–14',
    isSafeZone: false,
  },
  snow_peaks: {
    id: 'snow_peaks',
    biome: 'neve',
    name: 'Picos Nevados de Boreas',
    subtitle: 'Montanhas Glaciais do Extremo Norte',
    levelRange: 'Nv. 9–16',
    isSafeZone: false,
  },
  shadow_swamp: {
    id: 'shadow_swamp',
    biome: 'pantano',
    name: 'Pântano das Brumas',
    subtitle: 'Terras Alagadas e Salgueiros do Sudoeste',
    levelRange: 'Nv. 6–14',
    isSafeZone: false,
  },
  volcanic_wastes: {
    id: 'volcanic_wastes',
    biome: 'vulcao',
    name: 'Terras Vulcânicas de Ignis',
    subtitle: 'Fendas de Magma e Covil do Dragão Ancião',
    levelRange: 'Nv. 12–22',
    isSafeZone: false,
  },
  celestial_highlands: {
    id: 'celestial_highlands',
    biome: 'celestial',
    name: 'Região Celestial de Solaris',
    subtitle: 'Santuários de Mármore Dourado e Serafins',
    levelRange: 'Nv. 16–24',
    isSafeZone: false,
  },
  demonic_wastes: {
    id: 'demonic_wastes',
    biome: 'terras_demoniacas',
    name: 'Terras Demoníacas',
    subtitle: 'Obsidiana Carmesim e Legiões Infernais',
    levelRange: 'Nv. 16–25',
    isSafeZone: false,
  },
  transcendental_rift: {
    id: 'transcendental_rift',
    biome: 'transcendental',
    name: 'Dimensão Transcendental',
    subtitle: 'Fenda Cósmica de Aetherion (Extremo Nordeste)',
    levelRange: 'Nv. 20–30+',
    isSafeZone: false,
  },
};

export function hash2D(x: number, z: number, seed = 1337): number {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number, seed = 1337): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);

  const a = hash2D(xi, zi, seed);
  const b = hash2D(xi + 1, zi, seed);
  const c = hash2D(xi, zi + 1, seed);
  const d = hash2D(xi + 1, zi + 1, seed);

  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(a, b, u),
    THREE.MathUtils.lerp(c, d, u),
    v,
  );
}

export function fbm2D(x: number, z: number, octaves = 3, seed = 1337): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += smoothNoise(x * freq, z * freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return val / norm;
}

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

export function roadFactorAt(x: number, z: number): number {
  const segments: Array<[number, number, number, number]> = [
    [0, 56, 0, -68], // Main North-South Imperial Road (Castle -> Sanctuary -> Village -> Bridge)
    [0, 12, -96, 10], // West Imperial Road (Whispering Forest -> Enchanted Forest)
    [0, -4, 96, 12], // East Road (Ancient Ruins -> Volcanic border)
    [16, -24, 56, -54], // North-East Trail to Abyssal Dungeon
    [56, -54, 100, -96], // Cosmic Trail to Transcendental Rift
    [-44, 10, -48, 98], // South-West Swamp Road
    [0, 56, 28, 104], // South-East Desert Oasis Road
    [-46, -42, -94, -96], // North-West Ascent to Celestial Highlands
    [-25, 25, 25, 25], // Village Market Avenue
  ];
  let minD = 999;
  for (const [ax, az, bx, bz] of segments) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < minD) minD = d;
  }
  return 1 - THREE.MathUtils.smoothstep(minD, 1.85, 4.35);
}

/**
 * Returns 0..1 water channel intensity for winding rivers & desert oasis lake.
 */
export function riverMaskAt(x: number, z: number): number {
  const distCenter = Math.hypot(x, z);
  if (distCenter < 24 || (z >= 4 && z <= 52 && Math.abs(x) <= 30)) return 0;

  // Meandering South River flowing West-to-East south of the village
  const riverCurveZ = 56 + Math.sin(x * 0.032) * 14 + Math.cos(x * 0.014) * 9;
  const dRiverMain = Math.abs(z - riverCurveZ);

  // Secondary Western Forest Waterfall Stream
  const northRiverX = -46 + Math.sin(z * 0.038) * 10;
  const dRiverNorth = z < -18 && z > -75 ? Math.abs(x - northRiverX) : 999;

  // Desert Oasis Pool
  const dOasis = Math.hypot(x - 28, z - 104);
  const oasisPool = 1 - THREE.MathUtils.smoothstep(dOasis, 4.2, 8.2);

  const minRiver = Math.min(dRiverMain, dRiverNorth);
  return Math.max(oasisPool, 1 - THREE.MathUtils.smoothstep(minRiver, 2.2, 6.2));
}

function rawBiomeAtWarped(wx: number, wz: number): BiomeId {
  const dist = Math.hypot(wx, wz);
  if (dist < 42 && wz > -42 && wz < 54) return 'pradaria';

  // Corner high-tier biomes
  if (wx <= -62 && wz <= -62) return 'celestial';
  if (wx >= 62 && wz <= -62) return 'transcendental';
  if (wx >= 64 && wz >= 74) return 'terras_demoniacas';

  // Cardinal & Outer biomes
  if (wz < -86 && wx > -62 && wx < 62) return 'neve';
  if (wx <= -76 && wz > -62 && wz < 70) return 'floresta_encantada';
  if (wx >= 84 && wz > -62 && wz < 74) return 'vulcao';
  if (wz >= 68 && wx < -8) return 'pantano';
  if (wz >= 70 && wx >= -8 && wx < 64) return 'deserto';

  // Classic mid-ring zones
  if (wx >= 24 && wz <= 45) return 'ruinas';
  if (wx <= -22) return 'floresta';
  if (wx >= 22) return 'ruinas';

  if (dist > 140) {
    const n = fbm2D(wx * 0.004, wz * 0.004, 2, 901);
    if (n < 0.1) return 'celestial';
    if (n < 0.2) return 'neve';
    if (n < 0.32) return 'floresta';
    if (n < 0.44) return 'floresta_encantada';
    if (n < 0.56) return 'pradaria';
    if (n < 0.68) return 'deserto';
    if (n < 0.78) return 'pantano';
    if (n < 0.88) return 'vulcao';
    if (n < 0.94) return 'terras_demoniacas';
    return 'transcendental';
  }

  return 'pradaria';
}

/**
 * Determines primary biome continuously with organic domain warping so borders wind naturally.
 */
export function getBiomeAt(x: number, z: number): BiomeId {
  const dist = Math.hypot(x, z);
  if (dist < 38 && z > -38 && z < 50) return 'pradaria';

  const warpX = (fbm2D(x * 0.015, z * 0.015, 2, 311) - 0.5) * 14;
  const warpZ = (fbm2D(x * 0.015, z * 0.015, 2, 577) - 0.5) * 14;
  return rawBiomeAtWarped(x + warpX, z + warpZ);
}

/**
 * Returns smoothed multi-biome weights around (x, z) for seamless terrain color & elevation blending.
 */
export function getBiomeBlendWeightsAt(
  x: number,
  z: number,
): Array<{ biome: BiomeId; weight: number }> {
  const spread = 11.5;
  const samples: Array<[number, number, number]> = [
    [0, 0, 0.36],
    [spread, 0, 0.16],
    [-spread, 0, 0.16],
    [0, spread, 0.16],
    [0, -spread, 0.16],
  ];

  const accum = new Map<BiomeId, number>();
  for (const [ox, oz, w] of samples) {
    const b = getBiomeAt(x + ox, z + oz);
    accum.set(b, (accum.get(b) ?? 0) + w);
  }

  return Array.from(accum.entries()).map(([biome, weight]) => ({ biome, weight }));
}

export function getZoneAt(x: number, z: number): ZoneInfo {
  const distCenter = Math.hypot(x, z);
  if (distCenter < 12.5) return ZONE_CATALOG.sanctuary;
  if (z >= 7 && z <= 50 && Math.abs(x) <= 29) return ZONE_CATALOG.village;

  const biome = getBiomeAt(x, z);
  if (biome === 'floresta_encantada') return ZONE_CATALOG.enchanted_forest;
  if (biome === 'deserto') return ZONE_CATALOG.golden_desert;
  if (biome === 'neve') return ZONE_CATALOG.snow_peaks;
  if (biome === 'pantano') return ZONE_CATALOG.shadow_swamp;
  if (biome === 'vulcao') return ZONE_CATALOG.volcanic_wastes;
  if (biome === 'celestial') return ZONE_CATALOG.celestial_highlands;
  if (biome === 'terras_demoniacas') return ZONE_CATALOG.demonic_wastes;
  if (biome === 'transcendental') return ZONE_CATALOG.transcendental_rift;

  if (x >= 26 && z <= -24 && Math.hypot(x - 56, z + 54) < 34) {
    return ZONE_CATALOG.abyssal_dungeon;
  }
  if (z <= -38 && Math.abs(x) < 38) return ZONE_CATALOG.royal_castle;
  if (biome === 'floresta') return ZONE_CATALOG.whispering_forest;
  if (biome === 'ruinas') return ZONE_CATALOG.ancient_ruins;
  return ZONE_CATALOG.sanctuary;
}

const BIOME_ELEVATION_OFFSET: Record<BiomeId, number> = {
  pradaria: 0,
  floresta: 0.7,
  floresta_encantada: 1.4,
  ruinas: 1.1,
  deserto: 0.6,
  neve: 4.8,
  pantano: -0.95,
  vulcao: 3.1,
  celestial: 5.4,
  terras_demoniacas: 2.3,
  transcendental: 4.0,
};

/**
 * Continuous height function with smooth biome blending, natural mountain ridges,
 * desert dunes, flat hubs/POIs, waterfall cliffs & river valleys.
 */
export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  // Flat central Sanctuary & Expanded Village of Aetheria
  if (dist < 13) return 0;
  if (z >= 6 && z <= 49 && Math.abs(x) <= 28) return 0;

  const castleFlat = 1 - THREE.MathUtils.smoothstep(Math.hypot(x, z + 69), 8, 22);
  const dungeonFlat = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - 56, z + 54), 7, 17);

  // Smooth POI flattening (camps, sanctuaries, oasis clearing)
  let poiFlat = 0;
  for (const poi of WORLD_POIS) {
    if (poi.kind === 'waterfall') continue;
    const dPoi = Math.hypot(x - poi.x, z - poi.z);
    if (dPoi < poi.radius + 8) {
      const f = 1 - THREE.MathUtils.smoothstep(dPoi, poi.radius * 0.45, poi.radius + 6);
      if (f > poiFlat) poiFlat = f;
    }
  }

  const hubBlend = THREE.MathUtils.smoothstep(dist, 13, 36);
  const macro = (fbm2D(x * 0.0085, z * 0.0085, 3, 412) - 0.44) * 14.5;
  const ridgeRaw = 1 - Math.abs(fbm2D(x * 0.011, z * 0.011, 2, 823) * 2 - 1);
  const mountainRidge = Math.pow(ridgeRaw, 2.2) * 5.2;

  const detail =
    Math.sin(x * 0.048) * Math.cos(z * 0.048) * 1.35 +
    (fbm2D(x * 0.025, z * 0.025, 2, 733) - 0.5) * 3.1;

  // Smoothly blended biome elevation offset (no abrupt cliffs between biomes!)
  const weights = getBiomeBlendWeightsAt(x, z);
  let biomeLift = 0;
  let duneRipple = 0;
  for (const { biome, weight } of weights) {
    biomeLift += BIOME_ELEVATION_OFFSET[biome] * weight;
    if (biome === 'deserto') {
      duneRipple += Math.sin(x * 0.095 + Math.cos(z * 0.06) * 2.2) * 1.45 * weight;
    }
  }

  // Western Forest Waterfall Cliff shelf around (-46, -42)
  const cliffShelf =
    z < -42 && Math.abs(x + 46) < 22
      ? THREE.MathUtils.smoothstep(-z, 42, 54) * 4.4
      : 0;

  const roadSmooth = 1 - roadFactorAt(x, z) * 0.78;
  const plateauFlatten = 1 - Math.max(castleFlat, dungeonFlat, poiFlat * 0.75) * 0.86;

  const river = riverMaskAt(x, z);
  const riverCarve = river * -2.65;

  const baseHeight =
    hubBlend *
      (macro + detail + mountainRidge * 0.55 + biomeLift + duneRipple) *
      roadSmooth *
      plateauFlatten +
    castleFlat * 1.6 +
    dungeonFlat * 1.8 +
    cliffShelf;

  return Math.max(-2.15, baseHeight + riverCarve);
}
