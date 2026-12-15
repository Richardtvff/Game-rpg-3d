import * as THREE from 'three';
import { BiomeId, WorldZoneId, ZoneInfo } from '../types';

export const WATER_LEVEL = -0.85;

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
    subtitle: 'Mercado, Forja, Alquimista e Taverna',
    levelRange: 'Seguro',
    isSafeZone: true,
  },
  whispering_forest: {
    id: 'whispering_forest',
    biome: 'floresta',
    name: 'Floresta Sussurrante',
    subtitle: 'Bosques Antigos e Clareiras Místicas',
    levelRange: 'Nv. 1–6',
    isSafeZone: false,
  },
  ancient_ruins: {
    id: 'ancient_ruins',
    biome: 'ruinas',
    name: 'Ruínas Antigas',
    subtitle: 'Templos Quebrados e Monólitos',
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
  snow_peaks: {
    id: 'snow_peaks',
    biome: 'neve',
    name: 'Picos Nevados de Boreas',
    subtitle: 'Montanhas Glaciais do Extremo Norte',
    levelRange: 'Nv. 8–16',
    isSafeZone: false,
  },
  shadow_swamp: {
    id: 'shadow_swamp',
    biome: 'pantano',
    name: 'Pântano das Brumas',
    subtitle: 'Terras Alagadas do Sul e Sudoeste',
    levelRange: 'Nv. 6–14',
    isSafeZone: false,
  },
  volcanic_wastes: {
    id: 'volcanic_wastes',
    biome: 'vulcao',
    name: 'Terras Vulcânicas de Ignis',
    subtitle: 'Fendas de Magma e Cinzas do Sudeste',
    levelRange: 'Nv. 12–25+',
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
    [0, 48, 0, -64], // Main North-South Imperial Road
    [0, 12, -90, 8], // West Road into Whispering Forest
    [0, -4, 90, -8], // East Road into Ancient Ruins
    [16, -24, 56, -54], // North-East Trail to Abyssal Dungeon
    [-22, 25, 22, 25], // Village Market Avenue
  ];
  let minD = 999;
  for (const [ax, az, bx, bz] of segments) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < minD) minD = d;
  }
  return 1 - THREE.MathUtils.smoothstep(minD, 1.9, 4.5);
}

/**
 * Returns 0..1 water channel intensity for winding rivers & highland lakes outside hub.
 */
export function riverMaskAt(x: number, z: number): number {
  const distCenter = Math.hypot(x, z);
  if (distCenter < 24 || (z >= 4 && z <= 50 && Math.abs(x) <= 28)) return 0;

  // Meandering river flowing West-to-East south of the village and curving North-East
  const riverCurveZ = 56 + Math.sin(x * 0.032) * 14 + Math.cos(x * 0.014) * 9;
  const dRiverMain = Math.abs(z - riverCurveZ);

  // Secondary northern mountain stream
  const northRiverX = -46 + Math.sin(z * 0.038) * 12;
  const dRiverNorth = z < -18 ? Math.abs(x - northRiverX) : 999;

  const minRiver = Math.min(dRiverMain, dRiverNorth);
  return 1 - THREE.MathUtils.smoothstep(minRiver, 2.2, 6.4);
}

/**
 * Determines biome continuously across the endless open world.
 */
export function getBiomeAt(x: number, z: number): BiomeId {
  const dist = Math.hypot(x, z);
  if (dist < 42 && z > -42 && z < 56) return 'pradaria';

  // Far regions transition organically into snow, swamp, and volcanic wastes
  if (z < -105) return 'neve';
  if (z > 88 && x < 24) return 'pantano';
  if (x > 96 && z > 20) return 'vulcao';

  // Mid-ring zones preserve classic Vale landmarks
  if (x >= 26 && z <= -24) return 'ruinas';
  if (x <= -22) return 'floresta';
  if (x >= 22) return 'ruinas';

  // Infinite procedural outer continents
  if (dist > 120) {
    const n = fbm2D(x * 0.0045, z * 0.0045, 2, 901);
    if (n < 0.22) return 'neve';
    if (n < 0.42) return 'floresta';
    if (n < 0.58) return 'pradaria';
    if (n < 0.75) return 'pantano';
    if (n < 0.88) return 'ruinas';
    return 'vulcao';
  }

  return 'pradaria';
}

export function getZoneAt(x: number, z: number): ZoneInfo {
  const distCenter = Math.hypot(x, z);
  if (distCenter < 12.5) return ZONE_CATALOG.sanctuary;
  if (z >= 8 && z <= 48 && Math.abs(x) <= 27) return ZONE_CATALOG.village;

  const biome = getBiomeAt(x, z);
  if (biome === 'neve') return ZONE_CATALOG.snow_peaks;
  if (biome === 'pantano') return ZONE_CATALOG.shadow_swamp;
  if (biome === 'vulcao') return ZONE_CATALOG.volcanic_wastes;

  if (x >= 26 && z <= -24 && Math.hypot(x - 56, z + 54) < 38) {
    return ZONE_CATALOG.abyssal_dungeon;
  }
  if (z <= -36 && Math.abs(x) < 42) return ZONE_CATALOG.royal_castle;
  if (biome === 'floresta') return ZONE_CATALOG.whispering_forest;
  if (biome === 'ruinas') return ZONE_CATALOG.ancient_ruins;
  return ZONE_CATALOG.sanctuary;
}

/**
 * Infinite continuous terrain height function.
 * Zero invisible boundary walls: Sanctuary/Village/Castle/Dungeon stay cleanly leveled,
 * while rolling hills, river valleys, snow peaks & volcanic calderas extend endlessly.
 */
export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  // Flat central Sanctuary & Expanded Village of Aetheria
  if (dist < 12) return 0;
  if (z >= 8 && z <= 46 && Math.abs(x) <= 25) return 0;

  const castleFlat = 1 - THREE.MathUtils.smoothstep(Math.hypot(x, z + 68), 8, 22);
  const dungeonFlat = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - 56, z + 54), 7, 17);

  const hubBlend = THREE.MathUtils.smoothstep(dist, 12, 34);
  const macro = (fbm2D(x * 0.0085, z * 0.0085, 3, 412) - 0.45) * 14.5;
  const detail =
    Math.sin(x * 0.048) * Math.cos(z * 0.048) * 1.45 +
    (fbm2D(x * 0.025, z * 0.025, 2, 733) - 0.5) * 3.4;

  const biome = getBiomeAt(x, z);
  let biomeLift = 0;
  if (biome === 'neve') biomeLift = 4.2 * THREE.MathUtils.smoothstep(Math.abs(z), 98, 155);
  if (biome === 'pantano') biomeLift = -1.1 * THREE.MathUtils.smoothstep(dist, 75, 130);
  if (biome === 'vulcao') biomeLift = 2.6 * THREE.MathUtils.smoothstep(dist, 85, 145);

  const roadSmooth = 1 - roadFactorAt(x, z) * 0.72;
  const plateauFlatten = 1 - Math.max(castleFlat, dungeonFlat) * 0.88;

  // River carving (slightly depressed channel below WATER_LEVEL)
  const river = riverMaskAt(x, z);
  const riverCarve = river * -2.6;

  const baseHeight =
    hubBlend * (macro + detail + biomeLift) * roadSmooth * plateauFlatten +
    castleFlat * 1.6 +
    dungeonFlat * 1.8;

  return Math.max(-2.1, baseHeight + riverCarve);
}
