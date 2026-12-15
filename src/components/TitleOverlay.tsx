import React from 'react';
import { Home, RotateCcw, Shield, Sparkles, Trophy } from 'lucide-react';
import { GamePhase, PlayerCustomization, PlayerHudStats } from '../game/types';
import { PortraitIcon } from './PortraitIcon';

interface EndScreenOverlayProps {
  phase: GamePhase;
  stats: PlayerHudStats;
  customization: PlayerCustomization;
  onRespawn: () => void;
  onRestart: () => void;
  onReturnToLobby: () => void;
}

export const TitleOverlay: React.FC<EndScreenOverlayProps> = ({
  phase,
  stats,
  customization,
  onRespawn,
  onRestart,
  onReturnToLobby,
}) => {
  if (phase !== 'gameover' && phase !== 'victory') return null;

  const isVictory = phase === 'victory';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a14]/70 p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto custom-scroll rounded-2xl border border-slate-700/80 bg-[#0b1120]/94 p-5 sm:p-7 text-slate-100 shadow-2xl">
        <div className="flex items-center gap-3">
          {isVictory ? (
            <Trophy className="h-7 w-7 text-amber-400 shrink-0" />
          ) : (
            <Shield className="h-7 w-7 text-rose-400 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <PortraitIcon id={customization.portraitId} className="h-3.5 w-3.5" />
              <span>
                {customization.playerName} · Nv.{stats.level} ·{' '}
                {isVictory ? 'Santuários Restaurados' : 'Herói Caído'}
              </span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {isVictory ? 'Vale Purificado!' : 'Você Foi Derrotado'}
            </h2>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="text-[11px] text-slate-400">Nível & XP</div>
            <div className="font-mono-num mt-1 text-lg font-bold text-amber-300">
              Nv.{stats.level}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="text-[11px] text-slate-400">Abates</div>
            <div className="font-mono-num mt-1 text-lg font-bold text-white">
              {stats.kills}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="text-[11px] text-slate-400">Santuários</div>
            <div className="font-mono-num mt-1 text-lg font-bold text-sky-300">
              {stats.shrinesPurified}/{stats.totalShrines}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2 text-xs text-slate-300">
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Seu nível, moedas, itens e missões permanecem salvos.
          </span>
          <span className="font-mono-num font-bold text-amber-300">
            {stats.coins} Moedas
          </span>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={isVictory ? onRestart : onRespawn}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>
              {isVictory ? 'Nova Expedição no Vale' : 'Renascer na Vila'}
            </span>
          </button>
          <button
            type="button"
            onClick={onReturnToLobby}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Home className="h-4 w-4 text-sky-400" />
            <span>Voltar ao Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
};
