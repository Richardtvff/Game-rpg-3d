import React from 'react';
import {
  Box,
  Crosshair,
  Flame,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlayerHudStats } from '../game/types';

interface GameHUDProps {
  stats: PlayerHudStats;
  audioEnabled: boolean;
  isTouchVisible: boolean;
  onPause: () => void;
  onToggleAudio: () => void;
  onOpenGLBModal: () => void;
  onLockPointer: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stats,
  audioEnabled,
  isTouchVisible,
  onPause,
  onToggleAudio,
  onOpenGLBModal,
  onLockPointer,
}) => {
  const hpPct = Math.max(0, Math.min(100, (stats.hp / stats.maxHp) * 100));
  const stamPct = Math.max(
    0,
    Math.min(100, (stats.stamina / stats.maxStamina) * 100),
  );
  const skillReady = stats.skillCooldown <= 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar HUD */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Health & Stamina Bars */}
        <div className="pointer-events-auto w-44 sm:w-64 rounded-xl border border-slate-700/70 bg-[#0b1120]/85 px-3 py-2.5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-medium text-slate-200 mb-1">
            <span>Vitalidade</span>
            <span className="font-mono-num text-slate-300">
              {stats.hp}/{stats.maxHp}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span>Vigor</span>
            <span className="font-mono-num">{stats.stamina}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-100"
              style={{ width: `${stamPct}%` }}
            />
          </div>
        </div>

        <div className="pointer-events-none fixed left-1/2 top-[5.2rem] -translate-x-1/2 rounded-lg border border-sky-400/30 bg-[#0b1120]/85 px-3 py-2 text-center text-xs font-semibold text-sky-100 shadow-lg max-w-[88vw]">{stats.missionText}</div>

      <div className="pointer-events-none fixed left-1/2 top-[5.2rem] z-10 max-w-[88vw] -translate-x-1/2 rounded-lg border border-sky-400/30 bg-[#0b1120]/85 px-3 py-2 text-center text-xs font-semibold text-sky-100 shadow-lg">{stats.missionText}</div>

      {/* Top-Center: Clean Unboxed Objective & Score Strip */}
        <div className="hidden md:flex items-center gap-4 rounded-xl border border-slate-700/70 bg-[#0b1120]/85 px-4 py-2 text-xs text-slate-300 shadow-lg">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Onda</span>
            <span className="font-display text-base font-bold text-white font-mono-num">
              {stats.wave}
            </span>
          </div>
          <span className="text-slate-600">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Inimigos</span>
            <span className="font-mono-num font-semibold text-amber-300">
              {stats.enemiesRemaining}
            </span>
          </div>
          <span className="text-slate-600">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Santuários</span>
            <span className="font-mono-num font-semibold text-sky-300">
              {stats.shrinesPurified}/{stats.totalShrines}
            </span>
          </div>
          <span className="text-slate-600">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Pontos</span>
            <span className="font-mono-num font-bold text-white">
              {stats.score.toLocaleString('pt-BR')}
            </span>
            {stats.combo > 1 && (
              <span className="font-mono-num font-semibold text-amber-400">
                ({stats.combo}x)
              </span>
            )}
          </div>
        </div>

        {/* Top-Right: Compact Mobile Stats + Quick Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="flex md:hidden flex-col items-end rounded-xl border border-slate-700/70 bg-[#0b1120]/85 px-2.5 py-1.5 text-[11px] text-slate-200">
            <span className="font-mono-num font-semibold">
              Onda {stats.wave} · {stats.shrinesPurified}/{stats.totalShrines} Runas
            </span>
            <span className="font-mono-num text-amber-300 font-bold">
              {stats.score.toLocaleString('pt-BR')} pts
            </span>
          </div>

          {!isTouchVisible && !stats.isPointerLocked && (
            <button
              type="button"
              onClick={onLockPointer}
              className="hidden sm:flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/85 px-3 text-xs font-medium text-slate-200 hover:border-sky-400/60 hover:text-white transition-colors whitespace-nowrap"
              title="Travar cursor para câmera livre"
            >
              <Crosshair className="h-4 w-4 text-sky-400" />
              <span>Travar Câmera</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenGLBModal}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/85 px-2.5 sm:px-3 text-xs font-medium text-slate-200 hover:border-amber-400/60 hover:text-white transition-colors whitespace-nowrap"
            title="Importar modelos 3D GLB"
          >
            <Box className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">Modelos GLB</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1120]/85 text-slate-200 hover:border-slate-500 transition-colors"
            aria-label={audioEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
          >
            {audioEnabled ? (
              <Volume2 className="h-4 w-4 text-sky-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1120]/85 text-slate-200 hover:border-slate-500 transition-colors"
            aria-label="Pausar jogo"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Center Reticle (only when pointer is locked on PC) */}
      {stats.isPointerLocked && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="h-1.5 w-1.5 rounded-full bg-white/75" />
        </div>
      )}

      {/* Desktop Bottom Helper Strip & Shrine Prompt (hidden on touch mode where MobileControls handles it) */}
      {!isTouchVisible && (
        <div className="flex flex-col items-center gap-2.5">
          {stats.nearShrinePrompt && (
            <div className="rounded-xl border border-amber-400/70 bg-[#0b1120]/90 px-4 py-2 text-sm font-semibold text-amber-300 shadow-lg flex items-center gap-2">
              <Flame className="h-4 w-4" />
              <span>Pressione E para Purificar o Santuário</span>
            </div>
          )}

          <div className="hidden sm:flex items-center gap-4 rounded-xl border border-slate-700/70 bg-[#0b1120]/80 px-4 py-2 text-xs text-slate-300">
            <span>WASD Mover</span>
            <span className="text-slate-600">·</span>
            <span>Arraste ou Clique p/ Câmera</span>
            <span className="text-slate-600">·</span>
            <span>Clique Esq / J Atacar</span>
            <span className="text-slate-600">·</span>
            <span>Q / Clique Dir Esquivar</span>
            <span className="text-slate-600">·</span>
            <span>
              R Onda Rúnica{' '}
              <span className="font-mono-num text-sky-400">
                {skillReady ? '(Pronta)' : `(${stats.skillCooldown}s)`}
              </span>
            </span>
            <span className="text-slate-600">·</span>
            <span>Espaço Pular</span>
          </div>
        </div>
      )}
    </div>
  );
};
