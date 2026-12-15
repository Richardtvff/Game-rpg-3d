import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Backpack,
  Coins,
  FlaskConical,
  Gem,
  Scissors,
  Shield,
  Sword,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  getItemById,
  RARITY_META,
} from '../game/rpg/ItemCatalog';
import {
  INVENTORY_SLOT_COUNT,
  normalizeInventorySlots,
} from '../game/rpg/ProgressionSystem';
import {
  EquipSlot,
  InventoryEntry,
  ItemDefinition,
  PlayerRpgProfile,
  RpgAttributes,
} from '../game/types';

interface InventoryModalProps {
  isOpen: boolean;
  profile: PlayerRpgProfile;
  attributes: RpgAttributes;
  onEquipItem: (itemId: string) => { ok: boolean; reason?: string };
  onUnequipSlot: (slot: EquipSlot) => void;
  onUseItem: (itemId: string) => void;
  onSellItem: (instanceId: string) => void;
  onSplitStack: (instanceId: string) => void;
  onMoveSlot: (fromSlot: number, toSlot: number) => void;
  onDiscardItem: (instanceId: string) => void;
  onClose: () => void;
}

type BagFilter = 'all' | 'weapons' | 'gear' | 'consumables' | 'materials';

const SLOT_LABELS: Array<{ slot: EquipSlot; label: string }> = [
  { slot: 'weapon', label: 'Arma' },
  { slot: 'armor', label: 'Armadura' },
  { slot: 'helmet', label: 'Capacete' },
  { slot: 'gloves', label: 'Luvas' },
  { slot: 'boots', label: 'Botas' },
  { slot: 'ring', label: 'Anel' },
];

const STAT_LABELS: Array<{ key: keyof RpgAttributes; label: string }> = [
  { key: 'maxHp', label: 'Vida Máx.' },
  { key: 'maxMana', label: 'Mana Máx.' },
  { key: 'strength', label: 'Força' },
  { key: 'defense', label: 'Defesa' },
  { key: 'agility', label: 'Agilidade' },
  { key: 'intelligence', label: 'Inteligência' },
];

function formatStatDiff(selected: ItemDefinition, equipped: ItemDefinition | null) {
  const diffs: Array<{ label: string; delta: number; value: number }> = [];
  for (const st of STAT_LABELS) {
    const valNew = selected.stats?.[st.key] ?? 0;
    const valOld = equipped?.stats?.[st.key] ?? 0;
    const delta = valNew - valOld;
    if (valNew !== 0 || delta !== 0) {
      diffs.push({ label: st.label, delta, value: valNew });
    }
  }
  return diffs;
}

function matchesFilter(def: ItemDefinition, filter: BagFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'weapons') {
    return def.category === 'weapon_sword' || def.category === 'weapon_staff';
  }
  if (filter === 'gear') {
    return (
      def.category === 'armor' ||
      def.category === 'helmet' ||
      def.category === 'boots' ||
      def.category === 'gloves' ||
      def.category === 'ring'
    );
  }
  if (filter === 'consumables') return def.category === 'potion';
  return def.category === 'material';
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  isOpen,
  profile,
  attributes,
  onEquipItem,
  onUnequipSlot,
  onUseItem,
  onSellItem,
  onSplitStack,
  onMoveSlot,
  onDiscardItem,
  onClose,
}) => {
  const [filter, setFilter] = useState<BagFilter>('all');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [movingFromSlot, setMovingFromSlot] = useState<number | null>(null);
  const [confirmDiscardId, setConfirmDiscardId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const normalizedInventory = useMemo(
    () => normalizeInventorySlots(profile.inventory),
    [profile.inventory],
  );

  const slotMap = useMemo(() => {
    const map = new Map<number, InventoryEntry>();
    for (const entry of normalizedInventory) {
      map.set(entry.slotIndex, entry);
    }
    return map;
  }, [normalizedInventory]);

  const totalSlots = Math.max(
    INVENTORY_SLOT_COUNT,
    normalizedInventory.reduce((m, e) => Math.max(m, e.slotIndex + 1), INVENTORY_SLOT_COUNT),
  );

  const selectedEntry =
    normalizedInventory.find((e) => e.instanceId === selectedInstanceId) ??
    normalizedInventory[0] ??
    null;
  const selectedDef = selectedEntry ? getItemById(selectedEntry.itemId) : null;
  const currentlyEquippedForSlot = selectedDef?.equipSlot
    ? getItemById(profile.equipped[selectedDef.equipSlot])
    : null;

  if (!isOpen) return null;

  const isEquippedItem = (def: ItemDefinition) =>
    Boolean(def.equipSlot && profile.equipped[def.equipSlot] === def.id);

  const handleSlotClick = (slotIdx: number, entry: InventoryEntry | undefined) => {
    setConfirmDiscardId(null);
    if (movingFromSlot !== null) {
      if (movingFromSlot !== slotIdx) {
        onMoveSlot(movingFromSlot, slotIdx);
        setFeedback(`Slot ${movingFromSlot + 1} movido para slot ${slotIdx + 1}.`);
      }
      setMovingFromSlot(null);
      return;
    }

    if (entry) {
      setSelectedInstanceId(entry.instanceId);
      setFeedback(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="flex w-full max-w-6xl max-h-[92vh] flex-col rounded-2xl border border-slate-700 bg-[#0b1120] p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Backpack className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Inventário em Grade (24 Slots) & Equipamentos
              </h2>
              <p className="text-xs text-slate-400">
                Nível {profile.level} · Ocupado: {normalizedInventory.length}/{totalSlots} slots · Organize, divida pilhas ou equipe itens
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/30 px-3 py-1.5 text-xs font-bold text-amber-300">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num">{profile.coins.toLocaleString('pt-BR')}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
              aria-label="Fechar inventário"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body Grid */}
        <div className="mt-4 flex-1 overflow-y-auto custom-scroll grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT: Equipped Slots & Total Attributes */}
          <div className="lg:col-span-3 space-y-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300 mb-2.5">
                <Shield className="h-4 w-4" />
                <span>Equipamentos Ativos</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SLOT_LABELS.map(({ slot, label }) => {
                  const eqId = profile.equipped[slot];
                  const item = getItemById(eqId);
                  const rar = item ? RARITY_META[item.rarity] : null;
                  return (
                    <div
                      key={slot}
                      className={`rounded-lg border p-2 text-xs ${
                        item && rar
                          ? `${rar.borderClass} ${rar.bgClass}`
                          : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>{label}</span>
                        {item && (
                          <button
                            type="button"
                            onClick={() => onUnequipSlot(slot)}
                            className="text-rose-300 hover:text-rose-200 font-semibold"
                          >
                            Tirar
                          </button>
                        )}
                      </div>
                      <div
                        className={`mt-1 truncate font-semibold ${
                          item && rar ? rar.colorClass : 'text-slate-500'
                        }`}
                      >
                        {item ? item.name : 'Vazio'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Total Attributes */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-xs font-bold text-amber-300 mb-2">
                Atributos Totais do Herói
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                {STAT_LABELS.map((st) => (
                  <div key={st.key} className="flex items-center justify-between">
                    <span className="text-slate-400">{st.label}</span>
                    <span className="font-mono-num font-bold text-white">
                      {attributes[st.key]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CENTER: Category Filter + 24-Slot Inventory Grid */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Todos (Grade)' },
                    { id: 'weapons', label: 'Armas' },
                    { id: 'gear', label: 'Armaduras' },
                    { id: 'consumables', label: 'Poções' },
                    { id: 'materials', label: 'Materiais' },
                  ] as Array<{ id: BagFilter; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                      filter === f.id
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {movingFromSlot !== null && (
                <div className="flex items-center gap-2 rounded-lg border border-sky-400/60 bg-sky-950/50 px-2.5 py-1 text-[11px] text-sky-200">
                  <span>Clique em outro slot para mover/trocar</span>
                  <button
                    type="button"
                    onClick={() => setMovingFromSlot(null)}
                    className="font-bold text-rose-300 hover:text-rose-200"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[44vh] lg:max-h-[54vh] overflow-y-auto custom-scroll pr-1">
              {Array.from({ length: totalSlots }, (_, slotIdx) => {
                const entry = slotMap.get(slotIdx);
                const def = entry ? getItemById(entry.itemId) : null;
                const rar = def ? RARITY_META[def.rarity] : null;
                const isSelected = Boolean(
                  entry && selectedEntry?.instanceId === entry.instanceId,
                );
                const isMoveSource = movingFromSlot === slotIdx;
                const equippedHere = def ? isEquippedItem(def) : false;
                const dimmed = Boolean(def && !matchesFilter(def, filter));

                return (
                  <button
                    key={slotIdx}
                    type="button"
                    onClick={() => handleSlotClick(slotIdx, entry)}
                    className={`relative flex min-h-[76px] flex-col justify-between rounded-xl border p-2 text-left transition-all ${
                      isMoveSource
                        ? 'border-sky-400 bg-sky-900/40 ring-2 ring-sky-400/50'
                        : isSelected
                          ? 'border-white bg-slate-800/95'
                          : entry && rar
                            ? `${rar.borderClass} ${rar.bgClass} hover:brightness-110`
                            : movingFromSlot !== null
                              ? 'border-dashed border-sky-500/60 bg-slate-900/50 hover:bg-sky-950/30'
                              : 'border-slate-800/80 bg-slate-950/55 hover:border-slate-700'
                    } ${dimmed ? 'opacity-35' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-mono-num text-slate-500">
                        #{slotIdx + 1}
                      </span>
                      {entry && entry.quantity > 1 && (
                        <span className="font-mono-num rounded bg-slate-950/90 px-1.5 py-0.5 font-bold text-slate-100">
                          x{entry.quantity}
                        </span>
                      )}
                    </div>

                    {entry && def && rar ? (
                      <>
                        <div
                          className={`mt-1 line-clamp-2 text-[11px] font-bold leading-tight ${rar.colorClass}`}
                        >
                          {def.name}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[9px] text-slate-400">
                          <span className="truncate">{rar.label}</span>
                          {equippedHere && (
                            <span className="font-bold text-emerald-300 shrink-0">
                              EQ
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="my-auto text-center text-[10px] text-slate-600">
                        {movingFromSlot !== null ? 'Mover aqui' : 'Vazio'}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Item Inspector, Slot Actions & Stat Comparison */}
          <div className="lg:col-span-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 flex flex-col justify-between">
            {selectedEntry && selectedDef ? (
              <div>
                <div className="flex items-center gap-2">
                  {selectedDef.category === 'potion' ? (
                    <FlaskConical className="h-5 w-5 text-emerald-400 shrink-0" />
                  ) : selectedDef.category === 'material' ? (
                    <Gem className="h-5 w-5 text-violet-400 shrink-0" />
                  ) : (
                    <Sword className="h-5 w-5 text-amber-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <h3
                      className={`truncate font-display text-sm font-bold ${
                        RARITY_META[selectedDef.rarity].colorClass
                      }`}
                    >
                      {selectedDef.name}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {RARITY_META[selectedDef.rarity].label} ·{' '}
                      {CATEGORY_LABELS[selectedDef.category]} · Nv.{selectedDef.levelReq}
                    </p>
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                  {selectedDef.description}
                </p>

                <div className="mt-2 text-[11px] text-slate-400 font-mono-num">
                  Slot #{selectedEntry.slotIndex + 1} · Quantidade: {selectedEntry.quantity}/
                  {selectedDef.maxStack}
                </div>

                {(selectedDef.healHp || selectedDef.restoreMana) && (
                  <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-2.5 py-2 text-xs text-emerald-200">
                    {selectedDef.healHp && <div>Restaura +{selectedDef.healHp} Vida</div>}
                    {selectedDef.restoreMana && (
                      <div>Restaura +{selectedDef.restoreMana} Mana</div>
                    )}
                  </div>
                )}

                {selectedDef.equipSlot && (
                  <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-400">
                      Comparação com equipado:
                    </div>
                    {formatStatDiff(selectedDef, currentlyEquippedForSlot).map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-300">{row.label}</span>
                        <div className="font-mono-num flex items-center gap-1.5">
                          <span className="font-bold text-white">+{row.value}</span>
                          {row.delta !== 0 && (
                            <span
                              className={
                                row.delta > 0 ? 'text-emerald-400' : 'text-rose-400'
                              }
                            >
                              ({row.delta > 0 ? `+${row.delta}` : row.delta})
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {feedback && (
                  <div className="mt-2 rounded-lg border border-sky-500/40 bg-sky-950/40 px-2.5 py-1.5 text-xs text-sky-200">
                    {feedback}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Selecione um slot ocupado na grade para inspecionar, equipar, dividir ou mover.
              </div>
            )}

            {selectedEntry && selectedDef && (
              <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
                {selectedDef.equipSlot && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isEquippedItem(selectedDef)) {
                        onUnequipSlot(selectedDef.equipSlot!);
                        setFeedback(null);
                      } else {
                        const res = onEquipItem(selectedDef.id);
                        setFeedback(res.ok ? null : res.reason ?? 'Não foi possível equipar.');
                      }
                    }}
                    className={`flex h-10 w-full items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                      isEquippedItem(selectedDef)
                        ? 'border border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
                        : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    }`}
                  >
                    {isEquippedItem(selectedDef) ? 'Desequipar' : 'Equipar no Personagem'}
                  </button>
                )}

                {selectedDef.category === 'potion' && (
                  <button
                    type="button"
                    onClick={() => onUseItem(selectedDef.id)}
                    className="flex h-10 w-full items-center justify-center rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                  >
                    Usar Poção
                  </button>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMovingFromSlot(selectedEntry.slotIndex);
                      setFeedback(`Selecione o novo slot para ${selectedDef.name}.`);
                    }}
                    className="flex h-9 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 text-[11px] font-semibold text-slate-200 hover:border-sky-400/60"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5 text-sky-400" />
                    <span>Mover</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedEntry.quantity <= 1}
                    onClick={() => {
                      onSplitStack(selectedEntry.instanceId);
                      setFeedback('Pilha dividida em novo slot.');
                    }}
                    className="flex h-9 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 text-[11px] font-semibold text-slate-200 hover:border-violet-400/60 disabled:opacity-40"
                  >
                    <Scissors className="h-3.5 w-3.5 text-violet-400" />
                    <span>Dividir</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSellItem(selectedEntry.instanceId)}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/25 text-xs font-semibold text-amber-300 hover:bg-amber-950/45 transition-colors"
                >
                  <Coins className="h-3.5 w-3.5" />
                  <span>Vender 1x (+{selectedDef.sellPrice} Moedas)</span>
                </button>

                {confirmDiscardId !== selectedEntry.instanceId ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDiscardId(selectedEntry.instanceId)}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-950/20 text-[11px] font-semibold text-rose-300 hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Descartar Slot</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onDiscardItem(selectedEntry.instanceId);
                      setConfirmDiscardId(null);
                      setFeedback('Item descartado da mochila.');
                    }}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500 text-[11px] font-bold text-white hover:bg-rose-400"
                  >
                    Confirmar Descarte
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
