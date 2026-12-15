import { BiomeId, GatherNodeType, MonsterSpeciesId } from '../types';

export type TreeStyleId =
  | 'pinheiro'
  | 'carvalho'
  | 'betula'
  | 'salgueiro'
  | 'nevado'
  | 'mistica'
  | 'oliveira_ruina'
  | 'carbonizada';

export interface BiomeDefinition {
  id: BiomeId;
  label: string;
  primaryGroundHex: number;
  secondaryGroundHex: number;
  treeStyles: TreeStyleId[];
  treeDensity: number; // trees per chunk
  grassDensity: number;
  grassHex: number;
  rockHex: number;
  gatherNodes: GatherNodeType[];
  monsterPool: MonsterSpeciesId[];
  recommendedLevel: number;
}

export const BIOME_DEFINITIONS: Record<BiomeId, BiomeDefinition> = {
  pradaria: {
    id: 'pradaria',
    label: 'Pradaria Verde',
    primaryGroundHex: 0x436a3f,
    secondaryGroundHex: 0x61874c,
    treeStyles: ['carvalho', 'betula'],
    treeDensity: 4,
    grassDensity: 28,
    grassHex: 0x568b46,
    rockHex: 0x6b7280,
    gatherNodes: ['wood', 'herb_medicinal', 'ore_iron'],
    monsterPool: ['slime', 'lobo_selvagem', 'goblin'],
    recommendedLevel: 1,
  },
  floresta: {
    id: 'floresta',
    label: 'Floresta Densa',
    primaryGroundHex: 0x2d5436,
    secondaryGroundHex: 0x3b6e41,
    treeStyles: ['carvalho', 'pinheiro', 'mistica', 'betula'],
    treeDensity: 11,
    grassDensity: 34,
    grassHex: 0x3e7542,
    rockHex: 0x576158,
    gatherNodes: ['wood', 'herb_medicinal', 'herb_rare', 'crystal_aether'],
    monsterPool: ['slime', 'lobo_selvagem', 'goblin', 'sombra_errante'],
    recommendedLevel: 2,
  },
  ruinas: {
    id: 'ruinas',
    label: 'Ruínas Antigas',
    primaryGroundHex: 0x484f59,
    secondaryGroundHex: 0x5b644a,
    treeStyles: ['oliveira_ruina', 'mistica'],
    treeDensity: 3,
    grassDensity: 14,
    grassHex: 0x6e784e,
    rockHex: 0x525866,
    gatherNodes: ['ore_iron', 'ore_gold', 'crystal_aether'],
    monsterPool: ['esqueleto_guerreiro', 'golem_cristal', 'sombra_errante'],
    recommendedLevel: 4,
  },
  neve: {
    id: 'neve',
    label: 'Montanhas Nevadas',
    primaryGroundHex: 0xd9e6f2,
    secondaryGroundHex: 0x9eb5cb,
    treeStyles: ['nevado', 'pinheiro'],
    treeDensity: 6,
    grassDensity: 6,
    grassHex: 0xbcd4e6,
    rockHex: 0x64748b,
    gatherNodes: ['ore_iron', 'ore_gold', 'crystal_aether', 'wood'],
    monsterPool: ['lobo_selvagem', 'esqueleto_guerreiro', 'golem_cristal'],
    recommendedLevel: 8,
  },
  pantano: {
    id: 'pantano',
    label: 'Pântano Sombrio',
    primaryGroundHex: 0x2c3f2b,
    secondaryGroundHex: 0x3d4e31,
    treeStyles: ['salgueiro', 'carbonizada'],
    treeDensity: 8,
    grassDensity: 24,
    grassHex: 0x4d6b38,
    rockHex: 0x3f473f,
    gatherNodes: ['herb_poison', 'herb_rare', 'wood'],
    monsterPool: ['slime', 'goblin', 'sombra_errante'],
    recommendedLevel: 6,
  },
  vulcao: {
    id: 'vulcao',
    label: 'Área Vulcânica',
    primaryGroundHex: 0x2d2424,
    secondaryGroundHex: 0x57261c,
    treeStyles: ['carbonizada'],
    treeDensity: 2,
    grassDensity: 3,
    grassHex: 0x7c2d12,
    rockHex: 0x272022,
    gatherNodes: ['ore_gold', 'crystal_ruby', 'ore_iron'],
    monsterPool: ['slime_fogo', 'esqueleto_guerreiro', 'golem_cristal'],
    recommendedLevel: 12,
  },
};
