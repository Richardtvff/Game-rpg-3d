import React from 'react';
import { Box, Play, RotateCcw, Shield, Sparkles, Trophy } from 'lucide-react';
import { GamePhase, PlayerHudStats } from '../game/types';

interface TitleOverlayProps {
  phase: GamePhase;
  stats: PlayerHudStats;
  isTouchDevice: boolean;
  onStart: () => void;
  onOpenGLBModal: () => void;
  profileName: string;
  onProfileNameChange: (value: string) => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  phase,
  stats,
  isTouchDevice,
  onStart,
  onOpenGLBModal,
  profileName,
  onProfileNameChange,
}) => {
  if (phase === 'playing' || phase === 'paused') return null;
  const isMenu = phase === 'menu';
  const isVictory = phase === 'victory';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a14]/60 p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto custom-scroll rounded-2xl border border-slate-700/80 bg-[#0b1120]/95 p-5 sm:p-7 text-slate-100 shadow-2xl">
        {isMenu ? (
          <>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-400">Lobby de Aetheria</p>
            <h1 className="font-display mt-1.5 text-2xl sm:text-4xl font-bold tracking-tight text-white">Aetheria: Vale das Runas</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">Prepare seu aventureiro. Derrote o guardião da primeira fase da Torre e atravesse o portal para chegar à cidade inicial.</p>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/80 p-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-sky-300/60 bg-gradient-to-br from-sky-500/30 to-slate-950 text-3xl">🐦</div>
              <div className="min-w-0 flex-1">
                <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-slate-400">Nick do jogador</label>
                <input value={profileName} maxLength={18} onChange={(e) => onProfileNameChange(e.target.value)} className="w-full rounded-md border border-slate-700 bg-slate-950/80 px-2 py-1.5 text-sm font-semibold text-white outline-none focus:border-sky-400" aria-label="Nick do jogador" />
                <div className="mt-1 text-xs font-semibold text-amber-300">Nível 1 · Mercenário Andarilho</div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>Primeira missão: Torre dos Ecos</span>
              <span>{stats.bestScore > 0 ? `Recorde: ${stats.bestScore.toLocaleString('pt-BR')}` : 'Novo aventureiro'}</span>
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-slate-300 space-y-2">
              <div className="font-semibold text-slate-100">{isTouchDevice ? 'Controles Android / Touch' : 'Controles PC (Teclado & Mouse)'}</div>
              {isTouchDevice ? (
                <div className="grid grid-cols-2 gap-2 text-[11px]"><span>Analógico: mover</span><span>Arrastar: câmera</span><span>Atacar / Runa</span><span>Esquiva</span></div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5 text-[11px]"><span>WASD: mover</span><span>Mouse: câmera</span><span>J / Clique: atacar</span><span>Q: esquivar</span><span>R: habilidade</span><span>E: interagir</span></div>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button type="button" onClick={onStart} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all">
                <Play className="h-4 w-4 fill-current" /><span>PLAY</span>
              </button>
              <button type="button" onClick={onOpenGLBModal} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800">
                <Box className="h-4 w-4 text-amber-400" /><span>Modelos 3D</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              {isVictory ? <Trophy className="h-7 w-7 text-amber-400" /> : <Shield className="h-7 w-7 text-rose-400" />}
              <div><p className="text-xs text-slate-400">{isVictory ? 'Missão concluída' : 'Fim de combate'}</p><h2 className="font-display text-2xl font-bold text-white">{isVictory ? 'Vitória!' : 'Você foi derrotado'}</h2></div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"><div className="text-xs text-slate-400">Pontuação</div><div className="mt-1 text-lg font-bold text-amber-300">{stats.score.toLocaleString('pt-BR')}</div></div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"><div className="text-xs text-slate-400">Abates</div><div className="mt-1 text-lg font-bold text-white">{stats.kills}</div></div>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={onStart} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-slate-950"><RotateCcw className="h-4 w-4" />Jogar novamente</button>
              <button type="button" onClick={onOpenGLBModal} className="flex h-12 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs"><Box className="h-4 w-4" />Modelos</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
