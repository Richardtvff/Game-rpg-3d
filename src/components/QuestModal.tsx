import React, { useState } from 'react';
import { CheckCircle2, Coins, ScrollText, Sparkles, X } from 'lucide-react';
import { getItemById, RARITY_META } from '../game/rpg/ItemCatalog';
import { QUEST_CATALOG, WORLD_NPCS } from '../game/rpg/QuestCatalog';
import { PlayerRpgProfile, QuestKind } from '../game/types';

interface QuestModalProps {
  isOpen: boolean;
  profile: PlayerRpgProfile;
  onAcceptQuest: (questId: string) => void;
  onClaimReward: (questId: string) => void;
  onClose: () => void;
}

const KIND_LABELS: Record<QuestKind, string> = {
  main: 'Principal',
  side: 'Secundária',
  hunt: 'Caçada',
  gather: 'Coleta',
  boss: 'Chefe',
};

const KIND_COLORS: Record<QuestKind, string> = {
  main: 'text-amber-300 border-amber-500/50 bg-amber-950/35',
  side: 'text-sky-300 border-sky-500/50 bg-sky-950/35',
  hunt: 'text-rose-300 border-rose-500/50 bg-rose-950/35',
  gather: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/35',
  boss: 'text-violet-300 border-violet-500/50 bg-violet-950/35',
};

export const QuestModal: React.FC<QuestModalProps> = ({
  isOpen,
  profile,
  onAcceptQuest,
  onClaimReward,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | QuestKind>('all');

  if (!isOpen) return null;

  const list = QUEST_CATALOG.filter((q) => filter === 'all' || q.kind === filter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="flex w-full max-w-3xl max-h-[90vh] flex-col rounded-2xl border border-slate-700 bg-[#0b1120] p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <ScrollText className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Diário de Missões
              </h2>
              <p className="text-xs text-slate-400">
                Missões principais, secundárias e caçadas de Aetheria
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
            aria-label="Fechar missões"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'main', label: 'Principais' },
              { id: 'hunt', label: 'Caçadas' },
              { id: 'gather', label: 'Coletas' },
              { id: 'boss', label: 'Chefes' },
              { id: 'side', label: 'Secundárias' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`h-8 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                filter === t.id
                  ? 'border-emerald-400 bg-emerald-500/20 text-white'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Quest List */}
        <div className="mt-3 flex-1 overflow-y-auto custom-scroll pr-1 space-y-3">
          {list.map((q) => {
            const state = profile.quests[q.id];
            const status = state?.status ?? 'available';
            const giver = WORLD_NPCS.find((n) => n.id === q.giverNpcId);
            const levelLocked = profile.level < q.levelReq;

            return (
              <div
                key={q.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  status === 'ready'
                    ? 'border-amber-400/70 bg-amber-950/20'
                    : status === 'completed'
                      ? 'border-emerald-500/40 bg-emerald-950/15 opacity-80'
                      : 'border-slate-800 bg-slate-900/75'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${KIND_COLORS[q.kind]}`}
                      >
                        {KIND_LABELS[q.kind]}
                      </span>
                      <h3 className="font-display text-sm sm:text-base font-bold text-white">
                        {q.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      NPC: <span className="text-slate-200">{giver?.name ?? 'Vila'}</span> ·
                      Nível rec.: <span className="font-mono-num">{q.levelReq}</span>
                    </p>
                  </div>

                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      status === 'completed'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : status === 'ready'
                          ? 'bg-amber-500 text-slate-950'
                          : status === 'active'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {status === 'completed'
                      ? 'Concluída'
                      : status === 'ready'
                        ? 'Pronta p/ Entregar'
                        : status === 'active'
                          ? 'Em Andamento'
                          : 'Disponível'}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  {q.description}
                </p>

                {/* Objectives */}
                <div className="mt-2.5 space-y-1.5">
                  {q.objectives.map((obj) => {
                    const cur = state?.counts[obj.id] ?? 0;
                    const pct = Math.min(100, (cur / obj.required) * 100);
                    return (
                      <div key={obj.id} className="text-xs">
                        <div className="flex items-center justify-between text-slate-300 mb-0.5">
                          <span>{obj.label}</span>
                          <span className="font-mono-num font-bold text-white">
                            {cur}/{obj.required}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Rewards & Action */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-sky-300 font-mono-num font-semibold">
                      <Sparkles className="h-3.5 w-3.5" />+{q.rewards.xp} XP
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-300 font-mono-num font-semibold">
                      <Coins className="h-3.5 w-3.5" />+{q.rewards.coins} Moedas
                    </span>
                    {(q.rewards.itemIds ?? []).map((itemId) => {
                      const it = getItemById(itemId);
                      if (!it) return null;
                      return (
                        <span
                          key={itemId}
                          className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                            RARITY_META[it.rarity].borderClass
                          } ${RARITY_META[it.rarity].colorClass}`}
                        >
                          {it.name}
                        </span>
                      );
                    })}
                  </div>

                  {status === 'available' && (
                    <button
                      type="button"
                      disabled={levelLocked}
                      onClick={() => onAcceptQuest(q.id)}
                      className="h-9 rounded-xl bg-sky-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-40 transition-colors"
                    >
                      {levelLocked ? `Requer Nv.${q.levelReq}` : 'Aceitar Missão'}
                    </button>
                  )}

                  {status === 'ready' && (
                    <button
                      type="button"
                      onClick={() => onClaimReward(q.id)}
                      className="flex h-9 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Resgatar Recompensa</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
