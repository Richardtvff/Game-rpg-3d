import {
  AvatarId,
  HairStyleId,
  PlayerCustomization,
  PortraitId,
  SkinId,
} from '../types';

export interface AvatarCatalogItem {
  id: Exclude<AvatarId, 'custom_glb'>;
  name: string;
  role: string;
  description: string;
}

export interface SkinCatalogItem {
  id: SkinId;
  name: string;
  armorHex: number;
  trimHex: number;
  tunicHex: number;
  capeHex: number;
  leatherHex: number;
  glowHex: number;
  metalness: number;
  roughness: number;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchGlow: string;
}

export interface PortraitCatalogItem {
  id: PortraitId;
  label: string;
  accentClass: string;
}

export interface HairCatalogItem {
  id: HairStyleId;
  name: string;
}

export const HAIR_STYLE_CATALOG: HairCatalogItem[] = [
  { id: 'spiky_hero', name: 'Espinhoso Heróico' },
  { id: 'noble_swept', name: 'Nobre Repartido' },
  { id: 'long_ponytail', name: 'Rabo de Cavalo' },
  { id: 'twin_tails', name: 'Marias-Chiquinhas' },
  { id: 'braided_crown', name: 'Trança Real' },
  { id: 'wind_bob', name: 'Corte Assimétrico' },
];

export const SKIN_TONE_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Marfim Claro', hex: '#fde2cf' },
  { name: 'Pêssego Quente', hex: '#f5c6a5' },
  { name: 'Dourado Solar', hex: '#dba078' },
  { name: 'Bronze Médio', hex: '#b3754e' },
  { name: 'Ébano Profundo', hex: '#6f4531' },
];

export const HAIR_COLOR_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Ébano Noite', hex: '#1e2230' },
  { name: 'Castanho Nobre', hex: '#5c3824' },
  { name: 'Ouro Solar', hex: '#e5b24c' },
  { name: 'Prata Estelar', hex: '#dbe7f3' },
  { name: 'Carmesim Brasa', hex: '#b8293d' },
  { name: 'Safira Aether', hex: '#2878c8' },
  { name: 'Violeta Arcano', hex: '#7c4dcc' },
  { name: 'Esmeralda Silvestre', hex: '#288a62' },
];

export const EYE_COLOR_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Azul Celeste', hex: '#38bdf8' },
  { name: 'Âmbar Dourado', hex: '#f59e0b' },
  { name: 'Esmeralda', hex: '#10b981' },
  { name: 'Ametista', hex: '#a855f7' },
  { name: 'Rubi', hex: '#ef4444' },
  { name: 'Obsidiana', hex: '#334155' },
];

export const CAPE_ACCENT_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Carmesim Real', hex: '#8c2732' },
  { name: 'Azul Cidadela', hex: '#1d4ed8' },
  { name: 'Verde Bosque', hex: '#166534' },
  { name: 'Púrpura Arcano', hex: '#581c87' },
  { name: 'Âmbar Solar', hex: '#b45309' },
  { name: 'Obsidiana', hex: '#1e293b' },
];

export const AVATAR_CATALOG: AvatarCatalogItem[] = [
  {
    id: 'guardian',
    name: 'Guardião Solar',
    role: 'Vanguarda Blindada',
    description: 'Alta vitalidade e defesa com armadura pesada, escudo e montante.',
  },
  {
    id: 'shadow_blade',
    name: 'Lâmina Sombria',
    role: 'Caçador Ágil',
    description: 'Alta agilidade e golpes críticos com traje leve e lâmina veloz.',
  },
  {
    id: 'runic_arcanist',
    name: 'Arcanista Rúnico',
    role: 'Místico do Vale',
    description: 'Elevada inteligência e mana para conjurar Ondas Rúnicas devastadoras.',
  },
];

export const SKIN_CATALOG: SkinCatalogItem[] = [
  {
    id: 'aether_steel',
    name: 'Aço de Aetheria',
    armorHex: 0xcbd5e1,
    trimHex: 0xe6a838,
    tunicHex: 0x1e4d6b,
    capeHex: 0x8c2732,
    leatherHex: 0x28313f,
    glowHex: 0x38bdf8,
    metalness: 0.85,
    roughness: 0.24,
    swatchPrimary: '#cbd5e1',
    swatchSecondary: '#8c2732',
    swatchGlow: '#38bdf8',
  },
  {
    id: 'solar_paladin',
    name: 'Paladino Solar',
    armorHex: 0xf1d28b,
    trimHex: 0xffffff,
    tunicHex: 0x92400e,
    capeHex: 0xd97706,
    leatherHex: 0x452a16,
    glowHex: 0xfbbf24,
    metalness: 0.9,
    roughness: 0.2,
    swatchPrimary: '#f1d28b',
    swatchSecondary: '#d97706',
    swatchGlow: '#fbbf24',
  },
  {
    id: 'obsidian_eclipse',
    name: 'Eclipse Obsidiana',
    armorHex: 0x262936,
    trimHex: 0xa855f7,
    tunicHex: 0x1e1633,
    capeHex: 0x4c1d95,
    leatherHex: 0x11131a,
    glowHex: 0xe879f9,
    metalness: 0.78,
    roughness: 0.34,
    swatchPrimary: '#262936',
    swatchSecondary: '#4c1d95',
    swatchGlow: '#e879f9',
  },
  {
    id: 'emerald_warden',
    name: 'Vigia Esmeralda',
    armorHex: 0x8d7b56,
    trimHex: 0xd9c282,
    tunicHex: 0x1b4332,
    capeHex: 0x2d6a4f,
    leatherHex: 0x2b2419,
    glowHex: 0x34d399,
    metalness: 0.82,
    roughness: 0.28,
    swatchPrimary: '#8d7b56',
    swatchSecondary: '#2d6a4f',
    swatchGlow: '#34d399',
  },
  {
    id: 'frost_valkyrie',
    name: 'Valquíria Glacial',
    armorHex: 0xe2eef8,
    trimHex: 0x67e8f9,
    tunicHex: 0x164e63,
    capeHex: 0x93c5fd,
    leatherHex: 0x1e293b,
    glowHex: 0x67e8f9,
    metalness: 0.88,
    roughness: 0.18,
    swatchPrimary: '#e2eef8',
    swatchSecondary: '#93c5fd',
    swatchGlow: '#67e8f9',
  },
  {
    id: 'crimson_ember',
    name: 'Brasa Carmesim',
    armorHex: 0x3b353c,
    trimHex: 0xf97316,
    tunicHex: 0x7f1d1d,
    capeHex: 0x991b1b,
    leatherHex: 0x1f191c,
    glowHex: 0xf97316,
    metalness: 0.84,
    roughness: 0.28,
    swatchPrimary: '#3b353c',
    swatchSecondary: '#991b1b',
    swatchGlow: '#f97316',
  },
];

export const PORTRAIT_CATALOG: PortraitCatalogItem[] = [
  { id: 'shield', label: 'Égide', accentClass: 'text-sky-400' },
  { id: 'sword', label: 'Lâmina', accentClass: 'text-amber-400' },
  { id: 'crown', label: 'Coroa', accentClass: 'text-yellow-300' },
  { id: 'flame', label: 'Chama', accentClass: 'text-orange-400' },
  { id: 'moon', label: 'Eclipse', accentClass: 'text-violet-400' },
  { id: 'compass', label: 'Explorador', accentClass: 'text-emerald-400' },
];

export const DEFAULT_CUSTOMIZATION: PlayerCustomization = {
  playerName: 'Viajante',
  avatarId: 'guardian',
  gender: 'male',
  hairStyle: 'spiky_hero',
  hairColorHex: '#2878c8',
  skinToneHex: '#f5c6a5',
  eyeColorHex: '#38bdf8',
  skinId: 'aether_steel',
  capeColorHex: '#8c2732',
  accessoryAccentHex: '#e6a838',
  portraitId: 'shield',
};

const STORAGE_KEY = 'aetheria_customization_v1';

export function loadSavedCustomization(): PlayerCustomization {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOMIZATION;
    const parsed = JSON.parse(raw) as Partial<PlayerCustomization>;
    return {
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName.slice(0, 18)
          : DEFAULT_CUSTOMIZATION.playerName,
      avatarId:
        parsed.avatarId === 'guardian' ||
        parsed.avatarId === 'shadow_blade' ||
        parsed.avatarId === 'runic_arcanist'
          ? parsed.avatarId
          : DEFAULT_CUSTOMIZATION.avatarId,
      gender:
        parsed.gender === 'male' || parsed.gender === 'female'
          ? parsed.gender
          : DEFAULT_CUSTOMIZATION.gender,
      hairStyle: HAIR_STYLE_CATALOG.some((h) => h.id === parsed.hairStyle)
        ? (parsed.hairStyle as HairStyleId)
        : DEFAULT_CUSTOMIZATION.hairStyle,
      hairColorHex:
        typeof parsed.hairColorHex === 'string'
          ? parsed.hairColorHex
          : DEFAULT_CUSTOMIZATION.hairColorHex,
      skinToneHex:
        typeof parsed.skinToneHex === 'string'
          ? parsed.skinToneHex
          : DEFAULT_CUSTOMIZATION.skinToneHex,
      eyeColorHex:
        typeof parsed.eyeColorHex === 'string'
          ? parsed.eyeColorHex
          : DEFAULT_CUSTOMIZATION.eyeColorHex,
      skinId: SKIN_CATALOG.some((s) => s.id === parsed.skinId)
        ? (parsed.skinId as SkinId)
        : DEFAULT_CUSTOMIZATION.skinId,
      capeColorHex:
        typeof parsed.capeColorHex === 'string'
          ? parsed.capeColorHex
          : DEFAULT_CUSTOMIZATION.capeColorHex,
      accessoryAccentHex:
        typeof parsed.accessoryAccentHex === 'string'
          ? parsed.accessoryAccentHex
          : DEFAULT_CUSTOMIZATION.accessoryAccentHex,
      portraitId: PORTRAIT_CATALOG.some((p) => p.id === parsed.portraitId)
        ? (parsed.portraitId as PortraitId)
        : DEFAULT_CUSTOMIZATION.portraitId,
    };
  } catch {
    return DEFAULT_CUSTOMIZATION;
  }
}

export function saveCustomization(data: PlayerCustomization) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSkinConfig(skinId: SkinId): SkinCatalogItem {
  return SKIN_CATALOG.find((s) => s.id === skinId) ?? SKIN_CATALOG[0];
}
