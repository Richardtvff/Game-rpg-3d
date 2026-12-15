import {
  ActiveSkillId,
  AvatarId,
  ClassSpecializationId,
  EquippedGear,
  InventoryEntry,
  PlayerRpgProfile,
  QuestObjectiveType,
  QuestProgressState,
  RpgAttributes,
  WorldZoneId,
} from '../types';
import { getItemById, getStarterWeaponForClass } from './ItemCatalog';
import { createInitialMerchantStocks } from './MerchantsCatalog';
import { QUEST_CATALOG } from './QuestCatalog';
import { getSpecializationDef } from './SkillsCatalog';

export const INVENTORY_SLOT_COUNT = 24;

export interface ClassBaseProfile {
  label: string;
  base: RpgAttributes;
  perLevel: RpgAttributes;
}

export const CLASS_STATS: Record<Exclude<AvatarId, 'custom_glb'>, ClassBaseProfile> = {
  guardian: {
    label: 'Guardião Solar',
    base: { maxHp: 135, maxMana: 65, strength: 14, defense: 14, agility: 9, intelligence: 8 },
    perLevel: { maxHp: 22, maxMana: 7, strength: 3, defense: 3, agility: 1, intelligence: 1 },
  },
  shadow_blade: {
    label: 'Lâmina Sombria',
    base: { maxHp: 105, maxMana: 75, strength: 16, defense: 8, agility: 17, intelligence: 10 },
    perLevel: { maxHp: 16, maxMana: 8, strength: 3, defense: 2, agility: 3, intelligence: 2 },
  },
  runic_arcanist: {
    label: 'Arcanista Rúnico',
    base: { maxHp: 98, maxMana: 115, strength: 10, defense: 8, agility: 11, intelligence: 18 },
    perLevel: { maxHp: 15, maxMana: 14, strength: 2, defense: 1, agility: 2, intelligence: 4 },
  },
};

export function xpRequiredForLevel(level: number): number {
  const safeLv = Math.max(1, Math.floor(level));
  return Math.floor(100 * Math.pow(safeLv, 1.55) + 45 * safeLv);
}

export function createInitialQuestMap(): Record<string, QuestProgressState> {
  const map: Record<string, QuestProgressState> = {};
  for (const q of QUEST_CATALOG) {
    const counts: Record<string, number> = {};
    for (const obj of q.objectives) {
      counts[obj.id] = 0;
    }
    map[q.id] = {
      questId: q.id,
      status: q.id === 'q_main_first_steps' ? 'active' : 'available',
      counts,
    };
  }
  return map;
}

export function createEmptyAllocatedAttributes(): RpgAttributes {
  return {
    maxHp: 0,
    maxMana: 0,
    strength: 0,
    defense: 0,
    agility: 0,
    intelligence: 0,
  };
}

export function createInitialSkillLevels(): Record<ActiveSkillId, number> {
  return {
    rune_shockwave: 1,
    meteor_slash: 0,
    solar_aegis: 0,
    arcane_blink: 0,
  };
}

export function createStarterRpgProfile(avatarId: AvatarId = 'guardian'): PlayerRpgProfile {
  const starterWeapon = getStarterWeaponForClass(avatarId);
  const inventory: InventoryEntry[] = [
    { instanceId: 'init_wpn', itemId: starterWeapon, quantity: 1, slotIndex: 0 },
    { instanceId: 'init_arm', itemId: 'armor_traveler_tunic', quantity: 1, slotIndex: 1 },
    { instanceId: 'init_boots', itemId: 'boots_leather', quantity: 1, slotIndex: 2 },
    { instanceId: 'init_pot_hp', itemId: 'potion_hp_small', quantity: 3, slotIndex: 3 },
    { instanceId: 'init_pot_mp', itemId: 'potion_mana_small', quantity: 2, slotIndex: 4 },
  ];

  const equipped: EquippedGear = {
    weapon: starterWeapon,
    armor: 'armor_traveler_tunic',
    helmet: null,
    boots: 'boots_leather',
    gloves: null,
    ring: null,
  };

  return {
    level: 1,
    xp: 0,
    xpToNext: xpRequiredForLevel(1),
    coins: 180,
    skillPoints: 1,
    attributePoints: 2,
    specialization: 'none',
    allocatedAttributes: createEmptyAllocatedAttributes(),
    skillLevels: createInitialSkillLevels(),
    inventory,
    equipped,
    quests: createInitialQuestMap(),
    discoveredZones: ['sanctuary', 'village'],
    merchantStocks: createInitialMerchantStocks(),
    savedPosition: null,
    harvestedNodes: {},
  };
}

export function computeCharacterAttributes(
  avatarId: AvatarId,
  level: number,
  equipped: EquippedGear,
  allocated?: RpgAttributes,
  specialization: ClassSpecializationId = 'none',
): RpgAttributes {
  const classKey = avatarId === 'custom_glb' ? 'guardian' : avatarId;
  const spec = CLASS_STATS[classKey];
  const lvOffset = Math.max(0, level - 1);

  const totals: RpgAttributes = {
    maxHp: spec.base.maxHp + spec.perLevel.maxHp * lvOffset,
    maxMana: spec.base.maxMana + spec.perLevel.maxMana * lvOffset,
    strength: spec.base.strength + spec.perLevel.strength * lvOffset,
    defense: spec.base.defense + spec.perLevel.defense * lvOffset,
    agility: spec.base.agility + spec.perLevel.agility * lvOffset,
    intelligence: spec.base.intelligence + spec.perLevel.intelligence * lvOffset,
  };

  if (allocated) {
    totals.maxHp += allocated.maxHp * 10;
    totals.maxMana += allocated.maxMana * 6;
    totals.strength += allocated.strength;
    totals.defense += allocated.defense;
    totals.agility += allocated.agility;
    totals.intelligence += allocated.intelligence;
  }

  const specDef = getSpecializationDef(specialization);
  if (specDef) {
    totals.maxHp += specDef.bonus.maxHp ?? 0;
    totals.maxMana += specDef.bonus.maxMana ?? 0;
    totals.strength += specDef.bonus.strength ?? 0;
    totals.defense += specDef.bonus.defense ?? 0;
    totals.agility += specDef.bonus.agility ?? 0;
    totals.intelligence += specDef.bonus.intelligence ?? 0;
  }

  (Object.keys(equipped) as (keyof EquippedGear)[]).forEach((slot) => {
    const item = getItemById(equipped[slot]);
    if (!item?.stats) return;
    totals.maxHp += item.stats.maxHp ?? 0;
    totals.maxMana += item.stats.maxMana ?? 0;
    totals.strength += item.stats.strength ?? 0;
    totals.defense += item.stats.defense ?? 0;
    totals.agility += item.stats.agility ?? 0;
    totals.intelligence += item.stats.intelligence ?? 0;
  });

  return totals;
}

function findFirstEmptySlot(inventory: InventoryEntry[]): number {
  const used = new Set(inventory.map((e) => e.slotIndex));
  for (let i = 0; i < INVENTORY_SLOT_COUNT; i++) {
    if (!used.has(i)) return i;
  }
  return inventory.length;
}

export function normalizeInventorySlots(inventory: InventoryEntry[]): InventoryEntry[] {
  const used = new Set<number>();
  return inventory.map((entry) => {
    let slot = typeof entry.slotIndex === 'number' && entry.slotIndex >= 0 ? entry.slotIndex : -1;
    if (slot === -1 || used.has(slot)) {
      let s = 0;
      while (used.has(s)) s++;
      slot = s;
    }
    used.add(slot);
    return { ...entry, slotIndex: slot };
  });
}

export function addItemToInventory(
  inventory: InventoryEntry[],
  itemId: string,
  qty = 1,
): InventoryEntry[] {
  const def = getItemById(itemId);
  if (!def || qty <= 0) return inventory;

  const next = normalizeInventorySlots(inventory);
  let remaining = qty;

  if (def.maxStack > 1) {
    for (const entry of next) {
      if (entry.itemId === itemId && entry.quantity < def.maxStack && remaining > 0) {
        const space = def.maxStack - entry.quantity;
        const add = Math.min(space, remaining);
        entry.quantity += add;
        remaining -= add;
      }
    }
  }

  while (remaining > 0) {
    const add = def.maxStack > 1 ? Math.min(def.maxStack, remaining) : 1;
    const slotIndex = findFirstEmptySlot(next);
    next.push({
      instanceId: `itm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      itemId,
      quantity: add,
      slotIndex,
    });
    remaining -= add;
  }

  return next;
}

export function removeItemFromInventory(
  inventory: InventoryEntry[],
  itemId: string,
  qty = 1,
  instanceId?: string,
): InventoryEntry[] {
  let remaining = qty;
  const next: InventoryEntry[] = [];

  for (const entry of inventory) {
    const matches = instanceId ? entry.instanceId === instanceId : entry.itemId === itemId;
    if (matches && remaining > 0) {
      if (entry.quantity > remaining) {
        next.push({ ...entry, quantity: entry.quantity - remaining });
        remaining = 0;
      } else {
        remaining -= entry.quantity;
      }
    } else {
      next.push(entry);
    }
  }
  return next;
}

export function splitInventoryStack(
  inventory: InventoryEntry[],
  instanceId: string,
): InventoryEntry[] {
  const idx = inventory.findIndex((e) => e.instanceId === instanceId);
  if (idx === -1) return inventory;
  const entry = inventory[idx];
  if (entry.quantity <= 1) return inventory;

  const freeSlot = findFirstEmptySlot(inventory);
  if (freeSlot >= INVENTORY_SLOT_COUNT) return inventory;

  const half = Math.floor(entry.quantity / 2);
  const next = inventory.map((e) =>
    e.instanceId === instanceId ? { ...e, quantity: e.quantity - half } : { ...e },
  );
  next.push({
    instanceId: `itm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    itemId: entry.itemId,
    quantity: half,
    slotIndex: freeSlot,
  });
  return next;
}

export function moveOrSwapInventorySlot(
  inventory: InventoryEntry[],
  fromSlot: number,
  toSlot: number,
): InventoryEntry[] {
  if (fromSlot === toSlot || toSlot < 0 || toSlot >= INVENTORY_SLOT_COUNT) return inventory;
  const src = inventory.find((e) => e.slotIndex === fromSlot);
  if (!src) return inventory;
  const dst = inventory.find((e) => e.slotIndex === toSlot);

  // Merge stacks if same stackable item
  if (dst && dst.itemId === src.itemId) {
    const def = getItemById(src.itemId);
    if (def && def.maxStack > 1 && dst.quantity < def.maxStack) {
      const space = def.maxStack - dst.quantity;
      const moveAmt = Math.min(space, src.quantity);
      const next: InventoryEntry[] = [];
      for (const e of inventory) {
        if (e.instanceId === dst.instanceId) {
          next.push({ ...e, quantity: e.quantity + moveAmt });
        } else if (e.instanceId === src.instanceId) {
          if (e.quantity > moveAmt) {
            next.push({ ...e, quantity: e.quantity - moveAmt });
          }
        } else {
          next.push(e);
        }
      }
      return next;
    }
  }

  return inventory.map((e) => {
    if (e.instanceId === src.instanceId) return { ...e, slotIndex: toSlot };
    if (dst && e.instanceId === dst.instanceId) return { ...e, slotIndex: fromSlot };
    return e;
  });
}

export function discardInventorySlot(
  inventory: InventoryEntry[],
  instanceId: string,
): InventoryEntry[] {
  return inventory.filter((e) => e.instanceId !== instanceId);
}

export function grantXpToProfile(
  profile: PlayerRpgProfile,
  xpAmount: number,
): { nextProfile: PlayerRpgProfile; leveledUp: boolean; levelsGained: number } {
  let level = profile.level;
  let xp = profile.xp + Math.max(0, Math.round(xpAmount));
  let xpToNext = xpRequiredForLevel(level);
  let levelsGained = 0;

  while (xp >= xpToNext) {
    xp -= xpToNext;
    level += 1;
    levelsGained += 1;
    xpToNext = xpRequiredForLevel(level);
  }

  return {
    nextProfile: {
      ...profile,
      level,
      xp,
      xpToNext,
      attributePoints: (profile.attributePoints ?? 0) + levelsGained * 3,
      skillPoints: (profile.skillPoints ?? 0) + levelsGained * 1,
    },
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function applyQuestEvent(
  quests: Record<string, QuestProgressState>,
  type: QuestObjectiveType,
  target?: string,
  amount = 1,
): { nextQuests: Record<string, QuestProgressState>; newlyReadyTitles: string[] } {
  const nextQuests: Record<string, QuestProgressState> = { ...quests };
  const newlyReadyTitles: string[] = [];

  for (const qDef of QUEST_CATALOG) {
    const state = nextQuests[qDef.id];
    if (!state || (state.status !== 'active' && state.status !== 'ready')) continue;

    let changed = false;
    const nextCounts = { ...state.counts };

    for (const obj of qDef.objectives) {
      if (obj.type !== type) continue;
      if (obj.target && obj.target !== target) continue;
      const cur = nextCounts[obj.id] ?? 0;
      if (cur < obj.required) {
        nextCounts[obj.id] = Math.min(obj.required, cur + amount);
        changed = true;
      }
    }

    if (changed) {
      const allDone = qDef.objectives.every(
        (obj) => (nextCounts[obj.id] ?? 0) >= obj.required,
      );
      const nextStatus = allDone ? 'ready' : 'active';
      if (nextStatus === 'ready' && state.status !== 'ready') {
        newlyReadyTitles.push(qDef.title);
      }
      nextQuests[qDef.id] = {
        ...state,
        counts: nextCounts,
        status: nextStatus,
      };
    }
  }

  return { nextQuests, newlyReadyTitles };
}

export function countItemQuantity(inventory: InventoryEntry[], itemId: string): number {
  let total = 0;
  for (const e of inventory) {
    if (e.itemId === itemId) total += e.quantity;
  }
  return total;
}

export function discoverZoneInProfile(
  profile: PlayerRpgProfile,
  zoneId: WorldZoneId,
): { profile: PlayerRpgProfile; isNew: boolean } {
  if (profile.discoveredZones.includes(zoneId)) {
    return { profile, isNew: false };
  }
  return {
    profile: {
      ...profile,
      discoveredZones: [...profile.discoveredZones, zoneId],
    },
    isNew: true,
  };
}
