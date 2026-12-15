import { AssetCategory, GLBCategory, MonsterSpeciesId } from '../types';

export interface AssetRegistryEntry {
  id: string;
  name: string;
  category: AssetCategory;
  glbCategory: GLBCategory;
  scale: number;
  collisionRadius: number;
  lodDistance: number;
  hasProceduralFallback: boolean;
  glbOverrideUrl?: string;
  speciesId?: MonsterSpeciesId;
}

/**
 * Complete 11-category 3D Asset Registry ready for progressive Blender GLB replacements.
 */
export const ASSET_CATALOG: AssetRegistryEntry[] = [
  // 1. Playable Characters
  {
    id: 'char_guardian',
    name: 'Guardião da Aurora',
    category: 'characters',
    glbCategory: 'player',
    scale: 1,
    collisionRadius: 0.58,
    lodDistance: 90,
    hasProceduralFallback: true,
  },
  {
    id: 'char_shadow_blade',
    name: 'Lâmina Sombria',
    category: 'characters',
    glbCategory: 'player',
    scale: 1,
    collisionRadius: 0.55,
    lodDistance: 90,
    hasProceduralFallback: true,
  },
  {
    id: 'char_runic_arcanist',
    name: 'Arcanista Rúnico',
    category: 'characters',
    glbCategory: 'player',
    scale: 1,
    collisionRadius: 0.55,
    lodDistance: 90,
    hasProceduralFallback: true,
  },

  // 2. Monsters (key showcase species + GLB slots)
  {
    id: 'mob_slime',
    name: 'Slime Gelatinoso',
    category: 'monsters',
    glbCategory: 'monster',
    speciesId: 'slime',
    scale: 1,
    collisionRadius: 0.65,
    lodDistance: 65,
    hasProceduralFallback: true,
  },
  {
    id: 'mob_slime_fogo',
    name: 'Slime de Fogo',
    category: 'monsters',
    glbCategory: 'monster',
    speciesId: 'slime_fogo',
    scale: 1.05,
    collisionRadius: 0.7,
    lodDistance: 65,
    hasProceduralFallback: true,
  },
  {
    id: 'mob_lobo_selvagem',
    name: 'Lobo Selvagem',
    category: 'monsters',
    glbCategory: 'monster',
    speciesId: 'lobo_selvagem',
    scale: 1,
    collisionRadius: 0.75,
    lodDistance: 72,
    hasProceduralFallback: true,
  },
  {
    id: 'mob_goblin',
    name: 'Goblin Saqueador',
    category: 'monsters',
    glbCategory: 'monster',
    speciesId: 'goblin',
    scale: 1,
    collisionRadius: 0.65,
    lodDistance: 70,
    hasProceduralFallback: true,
  },
  {
    id: 'mob_esqueleto_guerreiro',
    name: 'Esqueleto Guerreiro',
    category: 'monsters',
    glbCategory: 'monster',
    speciesId: 'esqueleto_guerreiro',
    scale: 1,
    collisionRadius: 0.72,
    lodDistance: 75,
    hasProceduralFallback: true,
  },
  {
    id: 'mob_golem_cristal',
    name: 'Golem de Cristal',
    category: 'monsters',
    glbCategory: 'monster',
    speciesId: 'golem_cristal',
    scale: 1.15,
    collisionRadius: 1.05,
    lodDistance: 85,
    hasProceduralFallback: true,
  },

  // 3. NPCs
  {
    id: 'npc_mentor',
    name: 'Arquimago Aldric',
    category: 'npcs',
    glbCategory: 'player',
    scale: 1,
    collisionRadius: 0.62,
    lodDistance: 65,
    hasProceduralFallback: true,
  },
  {
    id: 'npc_merchant',
    name: 'Comerciante Especializado',
    category: 'npcs',
    glbCategory: 'player',
    scale: 1,
    collisionRadius: 0.62,
    lodDistance: 65,
    hasProceduralFallback: true,
  },

  // 4. Buildings
  {
    id: 'bld_house_medieval',
    name: 'Casa Medieval Enxaimel',
    category: 'buildings',
    glbCategory: 'building',
    scale: 1,
    collisionRadius: 4.5,
    lodDistance: 120,
    hasProceduralFallback: true,
  },
  {
    id: 'bld_blacksmith',
    name: 'Forja do Ferreiro',
    category: 'buildings',
    glbCategory: 'building',
    scale: 1,
    collisionRadius: 4.8,
    lodDistance: 120,
    hasProceduralFallback: true,
  },
  {
    id: 'bld_potion_shop',
    name: 'Alquimista & Poções',
    category: 'buildings',
    glbCategory: 'building',
    scale: 1,
    collisionRadius: 4.2,
    lodDistance: 120,
    hasProceduralFallback: true,
  },
  {
    id: 'bld_tavern',
    name: 'Taverna do Javali Dourado',
    category: 'buildings',
    glbCategory: 'building',
    scale: 1,
    collisionRadius: 5.5,
    lodDistance: 130,
    hasProceduralFallback: true,
  },
  {
    id: 'bld_watchtower',
    name: 'Torre de Vigia',
    category: 'buildings',
    glbCategory: 'building',
    scale: 1,
    collisionRadius: 2.8,
    lodDistance: 140,
    hasProceduralFallback: true,
  },
  {
    id: 'bld_castle',
    name: 'Castelo Real de Aetheria',
    category: 'buildings',
    glbCategory: 'building',
    scale: 1,
    collisionRadius: 15,
    lodDistance: 180,
    hasProceduralFallback: true,
  },

  // 5. Trees & Plants
  {
    id: 'flora_pine',
    name: 'Pinheiro Nórdico',
    category: 'trees_plants',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.68,
    lodDistance: 95,
    hasProceduralFallback: true,
  },
  {
    id: 'flora_oak',
    name: 'Carvalho Antigo',
    category: 'trees_plants',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.85,
    lodDistance: 95,
    hasProceduralFallback: true,
  },
  {
    id: 'flora_mystic',
    name: 'Árvore Mística de Éter',
    category: 'trees_plants',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.85,
    lodDistance: 105,
    hasProceduralFallback: true,
  },

  // 6. Rocks & Minerals
  {
    id: 'min_iron_vein',
    name: 'Veio de Ferro',
    category: 'rocks_minerals',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.9,
    lodDistance: 65,
    hasProceduralFallback: true,
  },
  {
    id: 'min_aether_crystal',
    name: 'Cristal de Éter',
    category: 'rocks_minerals',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.85,
    lodDistance: 75,
    hasProceduralFallback: true,
  },

  // 7. Weapons & Armor
  {
    id: 'wpn_sword_rune',
    name: 'Espada Rúnica',
    category: 'weapons_armor',
    glbCategory: 'weapon',
    scale: 1,
    collisionRadius: 0.25,
    lodDistance: 45,
    hasProceduralFallback: true,
  },
  {
    id: 'wpn_staff_aether',
    name: 'Cajado de Éter',
    category: 'weapons_armor',
    glbCategory: 'weapon',
    scale: 1,
    collisionRadius: 0.25,
    lodDistance: 45,
    hasProceduralFallback: true,
  },

  // 8. Items & Resources
  {
    id: 'res_wood_pile',
    name: 'Madeira Nobre',
    category: 'items_resources',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.65,
    lodDistance: 55,
    hasProceduralFallback: true,
  },
  {
    id: 'res_herb_cluster',
    name: 'Erva Alquímica',
    category: 'items_resources',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.35,
    lodDistance: 50,
    hasProceduralFallback: true,
  },

  // 9. Furniture & Decor
  {
    id: 'dec_market_stall',
    name: 'Barraca de Mercado',
    category: 'furniture_decor',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 2.1,
    lodDistance: 85,
    hasProceduralFallback: true,
  },
  {
    id: 'dec_street_lantern',
    name: 'Poste com Lamparina',
    category: 'furniture_decor',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 0.45,
    lodDistance: 85,
    hasProceduralFallback: true,
  },

  // 10. Dungeons
  {
    id: 'dng_abyssal_gate',
    name: 'Portal da Masmorra Abissal',
    category: 'dungeons',
    glbCategory: 'building',
    scale: 1,
    collisionRadius: 3.4,
    lodDistance: 140,
    hasProceduralFallback: true,
  },

  // 11. Interactive Objects
  {
    id: 'int_shrine_obelisk',
    name: 'Santuário Rúnico',
    category: 'interactive',
    glbCategory: 'prop',
    scale: 1,
    collisionRadius: 1.4,
    lodDistance: 110,
    hasProceduralFallback: true,
  },
];

const registryMap = new Map<string, AssetRegistryEntry>(
  ASSET_CATALOG.map((item) => [item.id, item]),
);

export function getAssetCatalogByCategory(category: AssetCategory): AssetRegistryEntry[] {
  return ASSET_CATALOG.filter((entry) => entry.category === category);
}

export function getAssetEntry(id: string): AssetRegistryEntry | undefined {
  return registryMap.get(id);
}

export function registerGlbOverrideUrl(id: string, url: string) {
  const existing = registryMap.get(id);
  if (existing) {
    existing.glbOverrideUrl = url;
  }
}
