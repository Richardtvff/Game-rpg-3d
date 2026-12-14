import React from 'react';
import { Box, Play, RotateCcw, Sliders } from 'lucide-react';
import { ControlMode, GameSettings, RenderQuality } from '../game/types';

interface PauseModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenGLBModal: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onOpenGLBModal,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto custom-scroll rounded-2xl border border-slate-700 bg-[#0f172a] p-5 sm:p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
          <Sliders className="h-5 w-5 text-sky-400" />
          <h2 className="font-display text-xl font-bold">Jogo Pausado</h2>
        </div>

        <div className="mt-4 space-y-4">
          {/* Control Mode */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Modo de Controles
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'auto', label: 'Automático' },
                  { id: 'desktop', label: 'PC Teclado' },
                  { id: 'touch', label: 'Touch Mobile' },
                ] as { id: ControlMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, controlMode: m.id })
                  }
                  className={`h-10 rounded-lg border text-xs font-medium transition-colors ${
                    settings.controlMode === m.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quality */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Qualidade Gráfica
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'high', label: 'Alta (Sombras 2K)' },
                  { id: 'balanced', label: 'Leve (Android)' },
                ] as { id: RenderQuality; label: string }[]
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, quality: q.id })
                  }
                  className={`h-10 rounded-lg border text-xs font-medium transition-colors ${
                    settings.quality === q.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Camera Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">Sensibilidade da Câmera</span>
              <span className="font-mono-num text-slate-200">
                {settings.cameraSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min="0.4"
              max="2.2"
              step="0.1"
              value={settings.cameraSensitivity}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  cameraSensitivity: Number(e.target.value),
                })
              }
              className="w-full accent-sky-400"
            />
          </div>

          {/* Audio Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5">
            <span className="text-sm text-slate-200">Efeitos Sonoros (Web Audio)</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  audioEnabled: !settings.audioEnabled,
                })
              }
              className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                settings.audioEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {settings.audioEnabled ? 'Ligado' : 'Desligado'}
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <Play className="h-4 w-4" />
            <span>Continuar</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenGLBModal}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <Box className="h-4 w-4 text-amber-400" />
              <span>Importar GLB</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="h-4 w-4 text-sky-400" />
              <span>Reiniciar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
