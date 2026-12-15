import React from 'react';
import {
  Backpack,
  Box,
  Camera,
  Coins,
  Compass,
  Crosshair,
  Flame,
  FlaskConical,
  Map as MapIcon,
  MessageCircle,
  Moon,
  Pause,
  Pickaxe,
  ScrollText,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { WORLD_NPCS } from '../game/rpg/QuestCatalog';
import {
  ActiveSkillId,
  FloatingCombatTextEvent,
  GameSettings,
  PlayerCustomization,
  PlayerHudStats,
} from '../game/types';
import { PortraitIcon } from './PortraitIcon';

interface GameHUDProps {
  stats: PlayerHudStats;
  customization: PlayerCustomization;
  settings: GameSettings;
  isTouchVisible: boolean;
  toasts: FloatingCombatTextEvent[];
  onPause: () => void;
  onEnterPhotoMode: () => void;
  onToggleAudio: () => void;
  onOpenGLBModal: () => void;
  onOpenInventory: () => void;
  onOpenQuests: () => void;
  onOpenSkills: () => void;
  onOpenMap: () => void;
  onUseHpPotion: () => void;
  onUseManaPotion: () => void;
  onTriggerSkillSlot: (skillId: ActiveSkillId) => void;
  onInteract: () => void;
  onLockPointer: () => void;
}

const TOAST_STYLES: Record<FloatingCombatTextEvent['tone'], string> = {
  level: 'border-amber-400 bg-amber-950/90 text-amber-200 font-bold',
  loot: 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200 font-semibold',
  quest: 'border-sky-400/75 bg-sky-950/90 text-sky-200 font-semibold',
  coin: 'border-amber-500/60 bg-slate-900/90 text-amber-300',
  xp: 'border-sky-500/50 bg-slate-900/90 text-sky-300',
};

export const GameHUD: React.FC<GameHUDProps> = ({
  stats,
  customization,
  settings,
  isTouchVisible,
  toasts,
  onPause,
  onEnterPhotoMode,
  onToggleAudio,
  onOpenGLBModal,
  onOpenInventory,
  onOpenQuests,
  onOpenSkills,
  onOpenMap,
  onUseHpPotion,
  onUseManaPotion,
  onTriggerSkillSlot,
  onInteract,
  onLockPointer,
}) => {
  const hpPct = Math.max(0, Math.min(100, (stats.hp / Math.max(1, stats.maxHp)) * 100));
  const manaPct = Math.max(
    0,
    Math.min(100, (stats.mana / Math.max(1, stats.maxMana)) * 100),
  );
  const stamPct = Math.max(
    0,
    Math.min(100, (stats.stamina / Math.max(1, stats.maxStamina)) * 100),
  );
  const xpPct = Math.max(
    0,
    Math.min(100, (stats.xp / Math.max(1, stats.xpToNext)) * 100),
  );

  const pendingPoints = stats.attributePoints + stats.skillPoints;

  // Mini radar projection (-140..140 -> 0..100%)
  const toMapPct = (val: number) =>
    Math.max(5, Math.min(95, ((val + 140) / 280) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between safe-area-hud sm:p-4">
      {/* TOP BAR HUD */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: MMORPG Hero Unit Frame */}
        <div className="pointer-events-auto w-46 sm:w-68 rounded-xl border border-slate-700/80 bg-[#0b1120]/88 px-3 py-2.5 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b border-slate-800/80">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 border border-amber-400/50 shrink-0">
                <PortraitIcon id={customization.portraitId} className="h-3.5 w-3.5" />
              </div>
              <span className="truncate text-xs font-bold text-white">
                {customization.playerName || 'Viajante'}
              </span>
              <span className="font-mono-num rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 shrink-0">
                Nv.{stats.level}
              </span>
            </div>

            <div className="flex items-center gap-1 text-[11px] font-mono-num font-bold text-amber-300 shrink-0">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span>{stats.coins}</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-medium text-slate-200 mb-0.5">
            <span>Vida</span>
            <span className="font-mono-num text-slate-300">
              {stats.hp}/{stats.maxHp}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-300 mb-0.5">
            <span>Mana</span>
            <span className="font-mono-num text-sky-300">
              {stats.mana}/{stats.maxMana}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-100"
              style={{ width: `${manaPct}%` }}
            />
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-2 items-center">
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800" title="Vigor">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-100"
                style={{ width: `${stamPct}%` }}
              />
            </div>
            <div
              className="h-1 w-full overflow-hidden rounded-full bg-slate-800"
              title={`XP: ${stats.xp}/${stats.xpToNext}`}
            >
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-200"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Top-Center: Current RPG Zone Banner & Telemetry */}
        <div className="hidden md:flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-[#0b1120]/88 px-4 py-2 text-xs text-slate-200 shadow-lg">
            <Compass className="h-4 w-4 text-sky-400 shrink-0" />
            <div>
              <div className="font-display text-sm font-bold text-white leading-tight">
                {stats.currentZone.name}
              </div>
              <div className="text-[11px] text-slate-400">
                {stats.currentZone.subtitle} ·{' '}
                <span
                  className={
                    stats.currentZone.isSafeZone ? 'text-emerald-300' : 'text-amber-300'
                  }
                >
                  {stats.currentZone.levelRange}
                </span>
              </div>
            </div>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-1 font-mono-num text-[11px] text-slate-200">
              {stats.isNight ? (
                <Moon className="h-3.5 w-3.5 text-indigo-300" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span>{stats.worldTimeLabel}</span>
            </div>
            {stats.activeEventLabel && (
              <>
                <span className="text-slate-700">|</span>
                <div className="text-[11px] text-cyan-300">{stats.activeEventLabel}</div>
              </>
            )}
            <span className="text-slate-700">|</span>
            <div className="text-[11px] text-slate-300">
              Inimigos{' '}
              <strong className="font-mono-num text-amber-300">
                {stats.enemiesRemaining}
              </strong>
            </div>
            {settings.showPerfStats && (
              <>
                <span className="text-slate-700">|</span>
                <div className="font-mono-num text-[11px] text-emerald-300">
                  {stats.fps} FPS{stats.heapMb !== null ? ` · ${stats.heapMb}MB` : ''}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col items-center gap-1">
            {toasts.slice(-3).map((t) => (
              <div
                key={t.id}
                className={`rounded-lg border px-3 py-1 text-xs shadow-md ${TOAST_STYLES[t.tone]}`}
              >
                {t.text}
              </div>
            ))}
          </div>
        </div>

        {/* Top-Right: RPG Action Buttons + Mini Radar */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenInventory}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/88 px-2.5 sm:px-3 text-xs font-semibold text-amber-300 hover:border-amber-400/60 transition-colors"
              title="Inventário (I)"
            >
              <Backpack className="h-4 w-4" />
              <span className="hidden sm:inline">Mochila</span>
            </button>

            <button
              type="button"
              onClick={onOpenSkills}
              className="relative flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/88 px-2.5 sm:px-3 text-xs font-semibold text-cyan-300 hover:border-cyan-400/60 transition-colors"
              title="Habilidades & Atributos (K)"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Skills</span>
              {pendingPoints > 0 && (
                <span className="font-mono-num rounded bg-cyan-400 px-1 text-[10px] font-bold text-slate-950">
                  +{pendingPoints}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenQuests}
              className="relative flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/88 px-2.5 sm:px-3 text-xs font-semibold text-emerald-300 hover:border-emerald-400/60 transition-colors"
              title="Missões (L)"
            >
              <ScrollText className="h-4 w-4" />
              <span className="hidden sm:inline">Missões</span>
              {stats.activeQuestsReady > 0 && (
                <span className="font-mono-num rounded bg-amber-500 px-1 text-[10px] font-bold text-slate-950">
                  {stats.activeQuestsReady}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenMap}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1120]/88 text-emerald-300 hover:border-emerald-400/60"
              title="Mapa do Mundo (M)"
              aria-label="Mapa do Mundo"
            >
              <MapIcon className="h-4 w-4" />
            </button>

            {!isTouchVisible && !stats.isPointerLocked && (
              <button
                type="button"
                onClick={onLockPointer}
                className="hidden lg:flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/88 px-2.5 text-xs font-medium text-slate-200 hover:border-sky-400/60"
                title="Travar cursor para câmera livre"
              >
                <Crosshair className="h-4 w-4 text-sky-400" />
              </button>
            )}

            <button
              type="button"
              onClick={onEnterPhotoMode}
              className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1120]/88 text-sky-400 hover:border-sky-400/60"
              title="Modo Foto (F9)"
              aria-label="Abrir Modo Foto"
            >
              <Camera className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenGLBModal}
              className="hidden lg:flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1120]/88 text-amber-400 hover:border-amber-400/60"
              title="Importar modelos 3D GLB"
              aria-label="Importar GLB"
            >
              <Box className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1120]/88 text-slate-200 hover:border-slate-500"
              aria-label={settings.audioEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            >
              {settings.audioEnabled ? (
                <Volume2 className="h-4 w-4 text-sky-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onPause}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0b1120]/88 text-slate-200 hover:border-slate-500"
              aria-label="Pausar jogo"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Clickable Compact World Mini-Radar (Desktop/Tablet) */}
          <button
            type="button"
            onClick={onOpenMap}
            title="Abrir Mapa Completo (M)"
            className="hidden sm:block relative h-24 w-24 rounded-xl border border-slate-700/80 bg-[#0b1120]/88 shadow-lg overflow-hidden hover:border-emerald-400/60"
          >
            <span
              className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-amber-400"
              style={{ left: `${toMapPct(0)}%`, top: `${toMapPct(-69)}%` }}
            />
            <span
              className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-violet-400"
              style={{ left: `${toMapPct(56)}%`, top: `${toMapPct(-54)}%` }}
            />
            <span
              className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400"
              style={{ left: `${toMapPct(0)}%`, top: `${toMapPct(24)}%` }}
            />
            {WORLD_NPCS.map((n) => (
              <span
                key={n.id}
                className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-300"
                style={{ left: `${toMapPct(n.x)}%`, top: `${toMapPct(n.z)}%` }}
              />
            ))}
            <span
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-rose-500"
              style={{
                left: `${toMapPct(stats.playerPos.x)}%`,
                top: `${toMapPct(stats.playerPos.z)}%`,
              }}
            />
            <span className="absolute bottom-0.5 right-1 text-[8px] font-bold text-slate-400">
              N↑
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Zone Badge, Performance & Toasts */}
      <div className="flex md:hidden flex-col items-center gap-1 pointer-events-none">
        <div className="rounded-lg border border-slate-700/70 bg-[#0b1120]/85 px-2.5 py-1 text-[11px] text-slate-200">
          {stats.currentZone.name} ·{' '}
          <span className="text-sky-300">{stats.currentZone.levelRange}</span> ·{' '}
          <span className="text-amber-200">{stats.worldTimeLabel}</span>
          {settings.showPerfStats && (
            <span className="ml-2 font-mono-num text-emerald-300">{stats.fps} FPS</span>
          )}
        </div>
        {toasts.slice(-2).map((t) => (
          <div
            key={t.id}
            className={`rounded-lg border px-2.5 py-0.5 text-[11px] ${TOAST_STYLES[t.tone]}`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Center Reticle (only when pointer is locked on PC) */}
      {stats.isPointerLocked && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="h-1.5 w-1.5 rounded-full bg-white/75" />
        </div>
      )}

      {/* Desktop Bottom Prompts, Active Skill Bar & Quick Potions */}
      {!isTouchVisible && (
        <div className="flex flex-col items-center gap-2">
          {stats.nearbyNpc && (
            <button
              type="button"
              onClick={onInteract}
              className="pointer-events-auto rounded-xl border border-sky-400/80 bg-[#0b1120]/92 px-4 py-2 text-sm font-semibold text-sky-200 shadow-lg flex items-center gap-2 hover:bg-slate-900"
            >
              <MessageCircle className="h-4 w-4 text-sky-400" />
              <span>
                [E] Falar com {stats.nearbyNpc.name} ({stats.nearbyNpc.title})
              </span>
            </button>
          )}

          {!stats.nearbyNpc && stats.nearbyGatherNode && (
            <button
              type="button"
              onClick={onInteract}
              className={`pointer-events-auto rounded-xl border px-4 py-2 text-sm font-semibold shadow-lg flex items-center gap-2 hover:bg-slate-900 ${
                stats.nearbyGatherNode.isChest
                  ? 'border-amber-400/85 bg-[#0b1120]/92 text-amber-200'
                  : 'border-emerald-400/80 bg-[#0b1120]/92 text-emerald-200'
              }`}
            >
              <Pickaxe
                className={`h-4 w-4 ${
                  stats.nearbyGatherNode.isChest ? 'text-amber-400' : 'text-emerald-400'
                }`}
              />
              <span>
                [E] {stats.nearbyGatherNode.isChest ? 'Abrir' : 'Coletar'}{' '}
                {stats.nearbyGatherNode.label}
              </span>
            </button>
          )}

          {!stats.nearbyNpc && !stats.nearbyGatherNode && stats.nearShrinePrompt && (
            <button
              type="button"
              onClick={onInteract}
              className="pointer-events-auto rounded-xl border border-amber-400/70 bg-[#0b1120]/90 px-4 py-2 text-sm font-semibold text-amber-300 shadow-lg flex items-center gap-2"
            >
              <Flame className="h-4 w-4" />
              <span>[E] Purificar Santuário</span>
            </button>
          )}

          {/* Quick Potions + 4 Active Combat Skills Bar */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onUseHpPotion}
              disabled={stats.hpPotionsCount <= 0}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-[#0b1120]/88 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/50 disabled:opacity-40"
              title="Poção de Vida (Tecla 1)"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>[1] HP</span>
              <span className="font-mono-num text-white">x{stats.hpPotionsCount}</span>
            </button>

            <button
              type="button"
              onClick={onUseManaPotion}
              disabled={stats.manaPotionsCount <= 0}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-sky-500/50 bg-[#0b1120]/88 px-3 text-xs font-semibold text-sky-300 hover:bg-sky-950/50 disabled:opacity-40"
              title="Poção de Mana (Tecla 2)"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>[2] MP</span>
              <span className="font-mono-num text-white">x{stats.manaPotionsCount}</span>
            </button>

            {stats.activeSkills.map((sk) => {
              const ready = sk.unlocked && sk.cooldown <= 0 && stats.mana >= sk.manaCost;
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={!sk.unlocked}
                  onClick={() => onTriggerSkillSlot(sk.id)}
                  className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    !sk.unlocked
                      ? 'border-slate-800 bg-slate-950/75 text-slate-600'
                      : ready
                        ? 'border-sky-400/70 bg-[#0b1120]/90 text-sky-200 hover:border-sky-300'
                        : 'border-slate-700 bg-slate-900/85 text-slate-400'
                  }`}
                  title={`${sk.name} · Mana: ${sk.manaCost}`}
                >
                  <Zap className="h-3.5 w-3.5 text-sky-400" />
                  <span>
                    [{sk.keyLabel}] {sk.name}
                  </span>
                  {sk.unlocked && sk.cooldown > 0 && (
                    <span className="font-mono-num text-amber-300">
                      {sk.cooldown.toFixed(1)}s
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-3 rounded-xl border border-slate-700/70 bg-[#0b1120]/82 px-3.5 py-1.5 text-[11px] text-slate-300">
            <span>WASD Mover</span>
            <span className="text-slate-600">·</span>
            <span>Clique Esq / J Atacar</span>
            <span className="text-slate-600">·</span>
            <span>Q Esquiva</span>
            <span className="text-slate-600">·</span>
            <span>E Coletar / Interagir</span>
            <span className="text-slate-600">·</span>
            <span>I Mochila · K Skills · L Missões · M Mapa</span>
          </div>
        </div>
      )}
    </div>
  );
};
