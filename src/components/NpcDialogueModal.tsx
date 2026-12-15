import React from 'react';
import { CheckCircle2, Coins, ShoppingBag, Sparkles, User, X } from 'lucide-react';
import { QUEST_CATALOG } from '../game/rpg/QuestCatalog';
import { MerchantId, NpcSummary, PlayerRpgProfile } from '../game/types';

interface NpcDialogueModalProps {
  npc: NpcSummary | null;
  profile: PlayerRpgProfile;
  onAcceptQuest: (questId: string) => void;
  onClaimReward: (questId: string) => void;
  onOpenShop: (merchantId: MerchantId) => void;
  onClose: () => void;
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  npc,
  profile,
  onAcceptQuest,
  onClaimReward,
  onOpenShop,
  onClose,
}) => {
  if (!npc) return null;

  const npcQuests = QUEST_CATALOG.filter((q) => q.giverNpcId === npc.id);

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/60 p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto custom-scroll rounded-2xl border border-slate-700 bg-[#0b1120] p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* NPC Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/50 bg-slate-900 text-amber-300 shrink-0">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                {npc.name}
              </h2>
              <p className="text-xs text-sky-300">{npc.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
            aria-label="Fechar diálogo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Speech */}
        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
          “{npc.greeting}”
        </div>

        {/* Merchant Shop CTA */}
        {npc.role === 'merchant' && (
          <button
            type="button"
            onClick={() => {
              const targetMerchant = npc.merchantId ?? 'geral';
              onClose();
              onOpenShop(targetMerchant);
            }}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Abrir Loja de {npc.name}</span>
          </button>
        )}

        {/* Quests from this NPC */}
        {npcQuests.length > 0 && (
          <div className="mt-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-400">
              Missões de {npc.name}
            </div>
            {npcQuests.map((q) => {
              const st = profile.quests[q.id];
              const status = st?.status ?? 'available';
              const levelLocked = profile.level < q.levelReq;

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-white">
                      {q.title}
                    </h3>
                    <span className="font-mono-num text-[11px] text-slate-400">
                      Nv.{q.levelReq}+
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{q.description}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3 text-xs font-mono-num">
                      <span className="flex items-center gap-1 text-sky-300">
                        <Sparkles className="h-3.5 w-3.5" />+{q.rewards.xp} XP
                      </span>
                      <span className="flex items-center gap-1 text-amber-300">
                        <Coins className="h-3.5 w-3.5" />+{q.rewards.coins}
                      </span>
                    </div>

                    {status === 'available' && (
                      <button
                        type="button"
                        disabled={levelLocked}
                        onClick={() => onAcceptQuest(q.id)}
                        className="h-9 rounded-lg bg-sky-500 px-3 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
                      >
                        {levelLocked ? `Requer Nv.${q.levelReq}` : 'Aceitar'}
                      </button>
                    )}

                    {status === 'active' && (
                      <span className="text-xs font-semibold text-sky-300">
                        Em andamento
                      </span>
                    )}

                    {status === 'ready' && (
                      <button
                        type="button"
                        onClick={() => onClaimReward(q.id)}
                        className="flex h-9 items-center gap-1 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Entregar & Receber</span>
                      </button>
                    )}

                    {status === 'completed' && (
                      <span className="text-xs font-semibold text-emerald-400">
                        Concluída
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
