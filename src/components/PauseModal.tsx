import React, { useState } from 'react';
import {
  Box,
  Camera,
  Home,
  Play,
  RotateCcw,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { applyPerformancePreset } from '../game/services/SaveService';
import {
  ControlMode,
  GameSettings,
  PerformancePreset,
  ShadowQuality,
} from '../game/types';

interface PauseModalProps {
  isLobbySettings?: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToLobby: () => void;
  onEnterPhotoMode: () => void;
  onOpenGLBModal: () => void;
  onResetSave?: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isLobbySettings = false,
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onReturnToLobby,
  onEnterPhotoMode,
  onOpenGLBModal,
  onResetSave,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto custom-scroll rounded-2xl border border-slate-700 bg-[#0f172a] p-5 sm:p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-2.5 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-sky-400" />
            <h2 className="font-display text-xl font-bold">
              {isLobbySettings ? 'Configurações & Desempenho' : 'Jogo Pausado'}
            </h2>
          </div>
          {isLobbySettings && (
            <button
              type="button"
              onClick={onResume}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
              aria-label="Fechar configurações"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-4 space-y-4">
          {/* Performance Presets */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Predefinição de Desempenho (PC / Android)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'low', label: 'Baixo (Leve)' },
                  { id: 'medium', label: 'Médio (Android)' },
                  { id: 'high', label: 'Alto (PC/Pro)' },
                ] as { id: PerformancePreset; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings(applyPerformancePreset(p.id, settings))
                  }
                  className={`h-10 rounded-lg border text-xs font-semibold transition-colors ${
                    settings.performancePreset === p.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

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
                  className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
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

          {/* FPS Cap + Render Distance + Shadow Quality */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Limite de FPS
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {([30, 60] as const).map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, fpsCap: cap })}
                    className={`h-9 rounded-lg border text-xs font-mono-num font-bold ${
                      settings.fpsCap === cap
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    {cap} FPS
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Distância de Chunks
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((dist) => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, renderDistance: dist })
                    }
                    className={`h-9 rounded-lg border text-xs font-mono-num font-bold ${
                      settings.renderDistance === dist
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-800/60 text-slate-300'
                    }`}
                  >
                    {dist}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Qualidade das Sombras & Texturas
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'off', label: 'Sem Sombras' },
                  { id: 'low', label: 'Sombra Baixa' },
                  { id: 'high', label: 'Sombra Alta' },
                ] as { id: ShadowQuality; label: string }[]
              ).map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      shadowQuality: sh.id,
                      quality: sh.id === 'high' ? 'high' : 'balanced',
                    })
                  }
                  className={`h-9 rounded-lg border text-xs font-medium ${
                    settings.shadowQuality === sh.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300'
                  }`}
                >
                  {sh.label}
                </button>
              ))}
            </div>
          </div>

          {/* Foliage Density & Mobile Button Scale */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400">Vegetação & Grama</span>
                <span className="font-mono-num text-slate-200">
                  {Math.round(settings.foliageDensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.35"
                max="1"
                step="0.05"
                value={settings.foliageDensity}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    foliageDensity: Number(e.target.value),
                  })
                }
                className="w-full accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400">Escala Botões Mobile</span>
                <span className="font-mono-num text-slate-200">
                  {settings.mobileButtonScale.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.8"
                max="1.3"
                step="0.05"
                value={settings.mobileButtonScale}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    mobileButtonScale: Number(e.target.value),
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>
          </div>

          {/* Camera Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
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

          {/* Optimization Toggles */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              [
                { key: 'dynamicResolution', label: 'Resolução Dinâmica' },
                { key: 'batterySaver', label: 'Modo Bateria (30fps)' },
                { key: 'showPerfStats', label: 'Mostrar FPS & RAM' },
                { key: 'invertCameraY', label: 'Inverter Eixo Y' },
              ] as const
            ).map((t) => {
              const active = settings[t.key];
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, [t.key]: !active })
                  }
                  className={`flex h-9 items-center justify-between rounded-lg border px-2.5 font-medium ${
                    active
                      ? 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200'
                      : 'border-slate-700 bg-slate-900/60 text-slate-400'
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="font-bold">{active ? 'ON' : 'OFF'}</span>
                </button>
              );
            })}
          </div>

          {/* Audio Toggle & Master Volume */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-200">Áudio Espacial 3D</span>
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
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400">Volume Geral</span>
                <span className="font-mono-num text-slate-200">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.masterVolume}
                disabled={!settings.audioEnabled}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    masterVolume: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-400 disabled:opacity-40"
              />
            </div>
          </div>

          {/* Local Save Management */}
          {onResetSave && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs">
                  <div className="font-semibold text-slate-200">
                    Salvamento Local v2 Ativo
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Progresso, inventário, habilidades e posição no mundo salvos.
                  </div>
                </div>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/30 px-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-950/55"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Zerar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                    }}
                    className="h-8 shrink-0 rounded-lg bg-rose-500 px-2.5 text-xs font-bold text-white hover:bg-rose-400"
                  >
                    Confirmar Reset
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <Play className="h-4 w-4" />
            <span>{isLobbySettings ? 'Voltar ao Lobby' : 'Continuar'}</span>
          </button>

          {!isLobbySettings && (
            <>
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
                  <span>Reiniciar na Vila</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onEnterPhotoMode}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  <Camera className="h-4 w-4 text-sky-400" />
                  <span>Modo Foto</span>
                </button>

                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  <Home className="h-4 w-4 text-amber-400" />
                  <span>Lobby</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
