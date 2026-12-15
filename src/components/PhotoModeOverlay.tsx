import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import { DEFAULT_PHOTO_SETTINGS } from '../game/core/PhotoModeController';
import { PhotoModeSettings } from '../game/types';

interface PhotoModeOverlayProps {
  settings: PhotoModeSettings;
  onUpdateSettings: (next: PhotoModeSettings) => void;
  onFocusHero: () => void;
  onCapture: () => string;
  onExit: () => void;
}

export const PhotoModeOverlay: React.FC<PhotoModeOverlayProps> = ({
  settings,
  onUpdateSettings,
  onFocusHero,
  onCapture,
  onExit,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [flashVisible, setFlashVisible] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setZenMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCaptureClick = () => {
    const dataUrl = onCapture();
    setCapturedUrl(dataUrl);
    setFlashVisible(true);
    window.setTimeout(() => setFlashVisible(false), 180);
  };

  const handleShare = async () => {
    if (!capturedUrl || !navigator.share) return;
    try {
      const res = await fetch(capturedUrl);
      const blob = await res.blob();
      const file = new File([blob], `aetheria-foto-${Date.now()}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'Aetheria: Vale das Runas',
          text: 'Captura de tela da minha aventura 3D!',
          files: [file],
        });
      }
    } catch {
      // User cancelled share sheet
    }
  };

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-5">
      {/* Camera Shutter Flash */}
      <div
        className={`pointer-events-none fixed inset-0 bg-white transition-opacity duration-150 ${
          flashVisible ? 'opacity-75' : 'opacity-0'
        }`}
      />

      {/* Top Minimal Header */}
      {!zenMode ? (
        <div className="flex items-start justify-between gap-2">
          <div className="pointer-events-auto rounded-xl border border-slate-700/80 bg-[#0b1120]/85 px-3.5 py-2 text-xs text-slate-200 shadow-lg">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Camera className="h-4 w-4 text-amber-400" />
              <span>Modo Foto · Órbita Livre</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400 hidden sm:block">
              Arraste para orbitar · Botão direito/2 dedos para mover · Toque no 3D para
              focar
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZenMode(true)}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/85 px-3 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors"
              title="Ocultar interface (H)"
            >
              <EyeOff className="h-4 w-4 text-sky-400" />
              <span className="hidden sm:inline">Ocultar HUD</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/85 px-3 text-xs font-semibold text-white hover:border-rose-400/70 transition-colors"
            >
              <X className="h-4 w-4 text-rose-400" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setZenMode(false)}
            className="pointer-events-auto flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/80 px-3 text-xs font-medium text-slate-200"
          >
            <Eye className="h-4 w-4 text-sky-400" />
            <span>Mostrar HUD (H)</span>
          </button>
        </div>
      )}

      {/* Captured Screenshot Preview Toast/Card */}
      {capturedUrl && (
        <div className="pointer-events-auto fixed top-16 right-3 sm:top-20 sm:right-5 z-40 w-64 sm:w-72 rounded-2xl border border-slate-700 bg-[#0b1120]/95 p-3 shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-white">
              Captura Pronta
            </span>
            <button
              type="button"
              onClick={() => setCapturedUrl(null)}
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Fechar prévia"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <img
            src={capturedUrl}
            alt="Captura de tela do jogo 3D"
            className="w-full h-36 object-cover rounded-lg border border-slate-800"
          />

          <div className="mt-2.5 flex items-center gap-2">
            <a
              href={capturedUrl}
              download={`aetheria-foto-${Date.now()}.png`}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Baixar PNG</span>
            </a>

            {canShareFiles && (
              <button
                type="button"
                onClick={handleShare}
                className="flex h-9 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
                title="Compartilhar imagem"
              >
                <Share2 className="h-3.5 w-3.5 text-sky-400" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      {!zenMode && (
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="pointer-events-auto flex h-7 items-center gap-1.5 rounded-t-xl border border-b-0 border-slate-700/80 bg-[#0b1120]/90 px-3 text-[11px] font-medium text-slate-300 hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Abrir Controles</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Recolher Controles</span>
              </>
            )}
          </button>

          {!dockCollapsed ? (
            <div className="pointer-events-auto w-full max-w-[780px] rounded-2xl border border-slate-700/80 bg-[#0b1120]/92 p-3.5 sm:p-4 text-slate-100 shadow-2xl">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {/* Focus Distance */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Foco</span>
                    <span className="font-mono-num text-sky-300">
                      {settings.focusDistance.toFixed(1)}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1.5"
                    max="35"
                    step="0.5"
                    value={settings.focusDistance}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        focusDistance: Number(e.target.value),
                        autoFocusHero: false,
                      })
                    }
                    className="w-full accent-sky-400"
                  />
                </div>

                {/* Depth of Field Aperture / Blur */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Profundidade (Bokeh)</span>
                    <span className="font-mono-num text-amber-300">
                      {settings.aperture}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="2"
                    value={settings.aperture}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        aperture: Number(e.target.value),
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>

                {/* Lens FOV */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Lente (FOV)</span>
                    <span className="font-mono-num text-slate-200">
                      {settings.fov}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min="28"
                    max="85"
                    step="1"
                    value={settings.fov}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        fov: Number(e.target.value),
                      })
                    }
                    className="w-full accent-sky-400"
                  />
                </div>

                {/* Exposure */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Exposição</span>
                    <span className="font-mono-num text-slate-200">
                      {settings.exposure.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.6"
                    step="0.02"
                    value={settings.exposure}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        exposure: Number(e.target.value),
                      })
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onFocusHero}
                    className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                      settings.autoFocusHero
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Crosshair className="h-3.5 w-3.5 text-sky-400" />
                    <span>Auto-Foco Herói</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...DEFAULT_PHOTO_SETTINGS })}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Resetar</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCaptureClick}
                  className="flex h-10 items-center gap-2 rounded-xl bg-amber-500 px-5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.98] transition-all"
                >
                  <Camera className="h-4 w-4" />
                  <span>Capturar Foto</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-[#0b1120]/90 px-3 py-2 shadow-xl">
              <button
                type="button"
                onClick={handleCaptureClick}
                className="flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors"
              >
                <Camera className="h-4 w-4" />
                <span>Capturar Foto</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
