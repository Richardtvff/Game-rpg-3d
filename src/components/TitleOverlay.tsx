import React from 'react';
import { Box, Play, RotateCcw, Shield, Sparkles, Trophy } from 'lucide-react';
import { GamePhase, PlayerHudStats } from '../game/types';

interface TitleOverlayProps {
  phase: GamePhase;
  stats: PlayerHudStats;
  isTouchDevice: boolean;
  onStart: () => void;
  onOpenGLBModal: () => void;\n  profileName: string;\n  onProfileNameChange: (value: string) => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  phase,
  stats,
  isTouchDevice,
  onStart,
  onOpenGLBModal,
}) => {
  if (phase === 'playing' || phase === 'paused') return null;

  const isMenu = phase === 'menu';
  const isVictory = phase === 'victory';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a14]/55 p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto custom-scroll rounded-2xl border border-slate-700/80 bg-[#0b1120]/92 p-5 sm:p-7 text-slate-100 shadow-2xl">
        {isMenu ? (
          <>
            <p className="text-xs font-medium text-sky-400">
              Ação e Aventura 3D · Terceira Pessoa
            </p>
            <h1 className="font-display mt-1.5 text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Aetheria: Vale das Runas
            </h1>
            <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
              Explore o santuário das terras altas, enfrente ondas de guardiões
              corrompidos e purifique os 3 Santuários Rúnicos para restaurar o vale.
            </p>

            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400"><span>Lobby · Aetheria</span><span>{stats.bestScore > 0 ? `Recorde: ${stats.bestScore.toLocaleString('pt-BR')}` : 'Novo aventureiro'}</span></div>\n            {/* Controls Summary */}
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-slate-300 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-100">
                  {isTouchDevice ? 'Controles Android / Touch' : 'Controles PC (Teclado & Mouse)'}
                </span>
                <span className="text-slate-400">
                  {stats.bestScore > 0
                    ? `Recorde: ${stats.bestScore.toLocaleString('pt-BR')}`
                    : 'Pronto para jogar'}
                </span>
              </div>

              {isTouchDevice ? (
                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-300">
                  <div>Analógico Esq: Mover</div>
                  <div>Arrastar Dir: Câmera</div>
                  <div>Atacar / Runa: Combate</div>
                  <div>Esquiva: Invulnerável</div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-slate-300">
                  <div>WASD / Setas: Mover</div>
                  <div>Mouse / Arraste: Câmera</div>
                  <div>Clique Esq / J: Combo</div>
                  <div>Q / Clique Dir: Esquivar</div>
                  <div>R: Onda Rúnica (AoE)</div>
                  <div>E: Purificar Santuário</div>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onStart}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>PLAY</span>
              </button>

              <button
                type="button"
                onClick={onOpenGLBModal}
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
              >
                <Box className="h-4 w-4 text-amber-400" />
                <span>Modelos GLB</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              {isVictory ? (
                <Trophy className="h-7 w-7 text-amber-400 shrink-0" />
              ) : (
                <Shield className="h-7 w-7 text-rose-400 shrink-0" />
              )}
              <div>
                <p className="text-xs font-medium text-slate-400">
                  {isVictory ? 'Santuário Restaurado' : 'Fim de Combate'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {isVictory ? 'Vale Purificado!' : 'Guardião Derrotado'}
                </h2>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <div className="text-[11px] text-slate-400">Pontuação</div>
                <div className="font-mono-num mt-1 text-lg font-bold text-amber-300">
                  {stats.score.toLocaleString('pt-BR')}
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
                Melhor Pontuação
              </span>
              <span className="font-mono-num font-bold text-white">
                {stats.bestScore.toLocaleString('pt-BR')}
              </span>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onStart}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Jogar Novamente</span>
              </button>
              <button
                type="button"
                onClick={onOpenGLBModal}
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
              >
                <Box className="h-4 w-4 text-amber-400" />
                <span>Modelos GLB</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
