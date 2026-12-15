import { MerchantId } from '../types';

export interface MerchantStockSlot {
  itemId: string;
  maxStock: number;
}

export interface MerchantDefinition {
  id: MerchantId;
  npcName: string;
  shopName: string;
  subtitle: string;
  accentClass: string;
  buyMultiplier: number;
  sellMultiplier: number;
  stock: MerchantStockSlot[];
}

export const MERCHANTS_CATALOG: Record<MerchantId, MerchantDefinition> = {
  geral: {
    id: 'geral',
    npcName: 'Lyra',
    shopName: 'Mercado Geral de Aetheria',
    subtitle: 'Suprimentos, recursos e equipamentos de viagem',
    accentClass: 'text-amber-300',
    buyMultiplier: 1.0,
    sellMultiplier: 1.0,
    stock: [
      { itemId: 'potion_hp_small', maxStock: 12 },
      { itemId: 'potion_mana_small', maxStock: 10 },
      { itemId: 'armor_traveler_tunic', maxStock: 3 },
      { itemId: 'boots_leather', maxStock: 3 },
      { itemId: 'ring_bronze_vital', maxStock: 2 },
      { itemId: 'mat_wood_oak', maxStock: 15 },
    ],
  },
  ferreiro: {
    id: 'ferreiro',
    npcName: 'Ferreiro Thorin',
    shopName: 'Forja do Dragão de Ferro',
    subtitle: 'Aço temperado, elmos de batalha e minérios nobres',
    accentClass: 'text-orange-300',
    buyMultiplier: 0.95,
    sellMultiplier: 1.1,
    stock: [
      { itemId: 'sword_iron_initiate', maxStock: 4 },
      { itemId: 'sword_aether_claymore', maxStock: 2 },
      { itemId: 'sword_solaris_rex', maxStock: 1 },
      { itemId: 'armor_citadel_plate', maxStock: 2 },
      { itemId: 'helm_knight_crest', maxStock: 2 },
      { itemId: 'mat_ore_iron', maxStock: 15 },
      { itemId: 'mat_ore_gold', maxStock: 8 },
    ],
  },
  pocoes: {
    id: 'pocoes',
    npcName: 'Alquimista Alira',
    shopName: 'Boticário & Alquimia',
    subtitle: 'Poções de vitalidade, elixires de mana e ervas',
    accentClass: 'text-emerald-300',
    buyMultiplier: 0.9,
    sellMultiplier: 1.05,
    stock: [
      { itemId: 'potion_hp_small', maxStock: 20 },
      { itemId: 'potion_hp_greater', maxStock: 10 },
      { itemId: 'potion_mana_small', maxStock: 18 },
      { itemId: 'mat_herb_medicinal', maxStock: 12 },
      { itemId: 'mat_herb_poison', maxStock: 8 },
      { itemId: 'mat_herb_rare', maxStock: 5 },
    ],
  },
  armas: {
    id: 'armas',
    npcName: 'Mestre Garrick',
    shopName: 'Arsenal da Guilda',
    subtitle: 'Espadas, adagas e cajados arcanos',
    accentClass: 'text-sky-300',
    buyMultiplier: 1.0,
    sellMultiplier: 1.05,
    stock: [
      { itemId: 'sword_iron_initiate', maxStock: 5 },
      { itemId: 'sword_ranger_emerald', maxStock: 4 },
      { itemId: 'sword_aether_claymore', maxStock: 3 },
      { itemId: 'sword_eclipse_fang', maxStock: 2 },
      { itemId: 'staff_apprentice', maxStock: 5 },
      { itemId: 'staff_arcane_spire', maxStock: 3 },
    ],
  },
  armaduras: {
    id: 'armaduras',
    npcName: 'Armeira Seraphina',
    shopName: 'Bastião das Armaduras',
    subtitle: 'Couraças, grevas, manoplas e elmos reais',
    accentClass: 'text-violet-300',
    buyMultiplier: 1.0,
    sellMultiplier: 1.05,
    stock: [
      { itemId: 'armor_traveler_tunic', maxStock: 4 },
      { itemId: 'armor_forest_warden', maxStock: 4 },
      { itemId: 'armor_citadel_plate', maxStock: 3 },
      { itemId: 'armor_obsidian_aegis', maxStock: 2 },
      { itemId: 'helm_scout_band', maxStock: 4 },
      { itemId: 'helm_knight_crest', maxStock: 3 },
      { itemId: 'boots_leather', maxStock: 4 },
      { itemId: 'boots_windstep', maxStock: 3 },
      { itemId: 'gloves_leather', maxStock: 4 },
      { itemId: 'gloves_runic', maxStock: 2 },
    ],
  },
  raros: {
    id: 'raros',
    npcName: 'Zarath, o Viajante',
    shopName: 'Bazar das Relíquias Raras',
    subtitle: 'Artefatos lendários e míticos com estoque limitado',
    accentClass: 'text-rose-300',
    buyMultiplier: 1.05,
    sellMultiplier: 1.15,
    stock: [
      { itemId: 'sword_solaris_rex', maxStock: 1 },
      { itemId: 'sword_mythic_abyssal', maxStock: 1 },
      { itemId: 'staff_celestial_aether', maxStock: 1 },
      { itemId: 'armor_mythic_seraph', maxStock: 1 },
      { itemId: 'helm_arcane_crown', maxStock: 2 },
      { itemId: 'boots_titan', maxStock: 1 },
      { itemId: 'ring_aether_loop', maxStock: 2 },
      { itemId: 'ring_dragon_heart', maxStock: 1 },
      { itemId: 'mat_crystal_aether', maxStock: 6 },
      { itemId: 'mat_crystal_ruby', maxStock: 4 },
    ],
  },
};

export function createInitialMerchantStocks(): Record<string, number> {
  const out: Record<string, number> = {};
  (Object.keys(MERCHANTS_CATALOG) as MerchantId[]).forEach((mId) => {
    for (const slot of MERCHANTS_CATALOG[mId].stock) {
      out[`${mId}:${slot.itemId}`] = slot.maxStock;
    }
  });
  return out;
}

export function getMerchantStockKey(merchantId: MerchantId, itemId: string): string {
  return `${merchantId}:${itemId}`;
}
