import {
  ActiveSkillId,
  AvatarId,
  ClassSpecializationId,
  RpgAttributes,
} from '../types';

export interface ActiveSkillDefinition {
  id: ActiveSkillId;
  name: string;
  keyLabel: string;
  description: string;
  manaCost: number;
  baseCooldown: number;
  unlockLevel: number;
  maxLevel: number;
  accentHex: number;
}

export const ACTIVE_SKILLS_CATALOG: ActiveSkillDefinition[] = [
  {
    id: 'rune_shockwave',
    name: 'Onda Rúnica',
    keyLabel: '3',
    description: 'Explosão radial de runas que empurra e causa dano em área ao redor do herói.',
    manaCost: 18,
    baseCooldown: 5.5,
    unlockLevel: 1,
    maxLevel: 5,
    accentHex: 0x38bdf8,
  },
  {
    id: 'meteor_slash',
    name: 'Corte Meteoro',
    keyLabel: '4',
    description: 'Golpe frontal devastador de longo alcance com chamas solares e alto multiplicador.',
    manaCost: 22,
    baseCooldown: 6.5,
    unlockLevel: 2,
    maxLevel: 5,
    accentHex: 0xf97316,
  },
  {
    id: 'solar_aegis',
    name: 'Égide Solar',
    keyLabel: 'R',
    description: 'Cura instantânea e barreira temporária que reduz todo o dano recebido por 4 segundos.',
    manaCost: 24,
    baseCooldown: 11.0,
    unlockLevel: 3,
    maxLevel: 5,
    accentHex: 0xfbbf24,
  },
  {
    id: 'arcane_blink',
    name: 'Salto Arcano',
    keyLabel: 'T',
    description: 'Avanço veloz através do campo de batalha liberando uma descarga elétrica na chegada.',
    manaCost: 16,
    baseCooldown: 5.0,
    unlockLevel: 4,
    maxLevel: 5,
    accentHex: 0xa855f7,
  },
];

export interface SpecializationDefinition {
  id: Exclude<ClassSpecializationId, 'none'>;
  baseClass: Exclude<AvatarId, 'custom_glb'>;
  name: string;
  description: string;
  bonus: Partial<RpgAttributes>;
}

export const SPECIALIZATIONS_CATALOG: SpecializationDefinition[] = [
  {
    id: 'aegis_paladin',
    baseClass: 'guardian',
    name: 'Paladino da Égide',
    description: 'Muralha sagrada com foco em defesa massiva, vida extra e proteção solar.',
    bonus: { maxHp: 90, defense: 12, strength: 4 },
  },
  {
    id: 'sun_berserker',
    baseClass: 'guardian',
    name: 'Campeão Solar',
    description: 'Guerreiro ofensivo que transforma força bruta em golpes críticos pesados.',
    bonus: { strength: 14, maxHp: 45, agility: 6 },
  },
  {
    id: 'night_assassin',
    baseClass: 'shadow_blade',
    name: 'Assassino Noturno',
    description: 'Especialista em ataques letais, agilidade extrema e furtividade.',
    bonus: { agility: 14, strength: 10 },
  },
  {
    id: 'wind_duelist',
    baseClass: 'shadow_blade',
    name: 'Duelista do Vento',
    description: 'Espadachim veloz com equilíbrio entre esquiva, mana e golpes encadeados.',
    bonus: { agility: 10, strength: 8, maxMana: 35, defense: 5 },
  },
  {
    id: 'chrono_mage',
    baseClass: 'runic_arcanist',
    name: 'Cronomante Arcano',
    description: 'Mestre da mana infinita e habilidades rápidas em sequência.',
    bonus: { intelligence: 14, maxMana: 75, agility: 6 },
  },
  {
    id: 'rune_sage',
    baseClass: 'runic_arcanist',
    name: 'Sábio Rúnico',
    description: 'Erudito resistente que combina magia poderosa com defesa rúnica.',
    bonus: { intelligence: 12, defense: 10, maxHp: 55, maxMana: 40 },
  },
];

export function getSpecializationDef(
  id: ClassSpecializationId,
): SpecializationDefinition | null {
  if (id === 'none') return null;
  return SPECIALIZATIONS_CATALOG.find((s) => s.id === id) ?? null;
}

export function getSkillDef(id: ActiveSkillId): ActiveSkillDefinition {
  return (
    ACTIVE_SKILLS_CATALOG.find((s) => s.id === id) ?? ACTIVE_SKILLS_CATALOG[0]
  );
}
