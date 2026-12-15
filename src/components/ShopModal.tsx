import React, { useState } from 'react';
import { Coins, ShoppingBag, Store, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  getItemById,
  RARITY_META,
} from '../game/rpg/ItemCatalog';
import {
  getMerchantStockKey,
  MERCHANTS_CATALOG,
} from '../game/rpg/MerchantsCatalog';
import { MerchantId, PlayerRpgProfile } from '../game/types';

interface ShopModalProps {
  isOpen: boolean;
  merchantId: MerchantId;
  profile: PlayerRpgProfile;
  onSelectMerchant: (id: MerchantId) => void;
  onBuyItem: (itemId: string, merchantId: MerchantId) => { ok: boolean; reason?: string };
  onSellItem: (instanceId: string, merchantId: MerchantId) => void;
  onClose: () => void;
}

const MERCHANT_ORDER: MerchantId[] = [
  'geral',
  'ferreiro',
  'pocoes',
  'armas',
  'armaduras',
  'raros',
];

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  merchantId,
  profile,
  onSelectMerchant,
  onBuyItem,
  onSellItem,
  onClose,
}) => {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [notice, setNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const merchant = MERCHANTS_CATALOG[merchantId] ?? MERCHANTS_CATALOG.geral;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="flex w-full max-w-5xl max-h-[92vh] flex-col rounded-2xl border border-slate-700 bg-[#0b1120] p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-violet-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {merchant.shopName} ·{' '}
                <span className={merchant.accentClass}>{merchant.npcName}</span>
              </h2>
              <p className="text-xs text-slate-400">{merchant.subtitle}</p>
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
              aria-label="Fechar loja"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 6 Specialized Merchants Switcher */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {MERCHANT_ORDER.map((id) => {
            const m = MERCHANTS_CATALOG[id];
            const active = id === merchant.id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectMerchant(id);
                  setNotice(null);
                }}
                className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-white'
                    : 'border-slate-800 bg-slate-900/75 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Store className="h-3.5 w-3.5 shrink-0" />
                <span>{m.npcName.split(',')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Buy/Sell Switch */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-1 w-64">
            <button
              type="button"
              onClick={() => {
                setMode('buy');
                setNotice(null);
              }}
              className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                mode === 'buy' ? 'bg-violet-500 text-white' : 'text-slate-400'
              }`}
            >
              Comprar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('sell');
                setNotice(null);
              }}
              className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                mode === 'sell' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              Vender Mochila
            </button>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>
              Compra: <strong className="text-slate-200">{Math.round(merchant.buyMultiplier * 100)}%</strong> ·
              Venda: <strong className="text-emerald-300">{Math.round(merchant.sellMultiplier * 100)}%</strong>
            </span>
            {notice && <span className="text-xs font-medium text-sky-300">{notice}</span>}
          </div>
        </div>

        {/* Content */}
        <div className="mt-3 flex-1 overflow-y-auto custom-scroll pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {mode === 'buy' &&
            merchant.stock.map((slot) => {
              const def = getItemById(slot.itemId);
              if (!def) return null;
              const rar = RARITY_META[def.rarity];
              const stockKey = getMerchantStockKey(merchant.id, slot.itemId);
              const remainingStock =
                profile.merchantStocks?.[stockKey] ?? slot.maxStock;
              const price = Math.max(1, Math.round(def.price * merchant.buyMultiplier));
              const canBuy = profile.coins >= price && remainingStock > 0;

              return (
                <div
                  key={def.id}
                  className={`flex flex-col justify-between rounded-xl border p-3 ${rar.borderClass} ${rar.bgClass} ${
                    remainingStock <= 0 ? 'opacity-55' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`font-display text-sm font-bold ${rar.colorClass}`}>
                        {def.name}
                      </h3>
                      <span className="text-[10px] text-slate-400">
                        {CATEGORY_LABELS[def.category]} · Nv.{def.levelReq}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300 leading-snug">
                      {def.description}
                    </p>
                    {def.stats && (
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-sky-200 font-mono-num">
                        {def.stats.strength && <span>+{def.stats.strength} FOR</span>}
                        {def.stats.defense && <span>+{def.stats.defense} DEF</span>}
                        {def.stats.agility && <span>+{def.stats.agility} AGI</span>}
                        {def.stats.intelligence && <span>+{def.stats.intelligence} INT</span>}
                        {def.stats.maxHp && <span>+{def.stats.maxHp} HP</span>}
                        {def.stats.maxMana && <span>+{def.stats.maxMana} MP</span>}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-800/70 pt-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num flex items-center gap-1 text-xs font-bold text-amber-300">
                        <Coins className="h-3.5 w-3.5" />
                        {price} Moedas
                      </span>
                      <span
                        className={`font-mono-num text-[11px] ${
                          remainingStock > 0 ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {remainingStock > 0
                          ? `Estoque: ${remainingStock}/${slot.maxStock}`
                          : 'Esgotado'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => {
                        const res = onBuyItem(def.id, merchant.id);
                        setNotice(
                          res.ok
                            ? `Comprado: ${def.name}`
                            : res.reason ?? 'Não foi possível comprar.',
                        );
                      }}
                      className="h-8 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40 transition-colors"
                    >
                      {remainingStock > 0 ? 'Comprar' : 'Esgotado'}
                    </button>
                  </div>
                </div>
              );
            })}

          {mode === 'sell' &&
            profile.inventory.map((entry) => {
              const def = getItemById(entry.itemId);
              if (!def) return null;
              const rar = RARITY_META[def.rarity];
              const sellVal = Math.max(1, Math.round(def.sellPrice * merchant.sellMultiplier));

              return (
                <div
                  key={entry.instanceId}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${rar.borderClass} ${rar.bgClass}`}
                >
                  <div className="min-w-0">
                    <div className={`truncate font-display text-sm font-bold ${rar.colorClass}`}>
                      {def.name} {entry.quantity > 1 ? `(x${entry.quantity})` : ''}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {CATEGORY_LABELS[def.category]} · {rar.label}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSellItem(entry.instanceId, merchant.id);
                      setNotice(`Vendido para ${merchant.npcName}: ${def.name} (+${sellVal} Moedas)`);
                    }}
                    className="shrink-0 h-9 rounded-lg border border-amber-500/50 bg-amber-500/20 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/30 transition-colors"
                  >
                    +{sellVal}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
