import React, { useRef } from 'react';
import {
  Backpack,
  Box,
  Camera,
  Coins,
  Map as MapIcon,
  Play,
  RotateCw,
  ScrollText,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCog,
} from 'lucide-react';
import { AVATAR_CATALOG } from '../game/assets/CustomizationCatalog';
import { QUEST_CATALOG } from '../game/rpg/QuestCatalog';
import { PlayerCustomization, PlayerHudStats, PlayerRpgProfile } from '../game/types';
import { PortraitIcon } from './PortraitIcon';

interface LobbyOverlayProps {
  customization: PlayerCustomization;
  rpgProfile: PlayerRpgProfile;
  stats: PlayerHudStats;
  isTouchDevice: boolean;
  onRotatePreview: (deltaX: number) => void;
  onEnterWorld: () => void;
  onOpenCharacter: () => void;
  onOpenInventory: () => void;
  onOpenQuests: () => void;
  onOpenSkills: () => void;
  onOpenMap: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onEnterPhotoMode: () => void;
  onOpenGLBModal: () => void;
}

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  customization,
  rpgProfile,
  stats,
  isTouchDevice,
  onRotatePreview,
  onEnterWorld,
  onOpenCharacter,
  onOpenInventory,
  onOpenQuests,
  onOpenSkills,
  onOpenMap,
  onOpenShop,
  onOpenSettings,
  onEnterPhotoMode,
  onOpenGLBModal,
}) => {
  const dragPointerId = useRef<number | null>(null);
  const lastDragX = useRef<number>(0);

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragPointerId.current = e.pointerId;
    lastDragX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lastDragX.current;
    lastDragX.current = e.clientX;
    onRotatePreview(dx);
  };

  const handleViewportPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerId.current !== e.pointerId) return;
    dragPointerId.current = null;
  };

  const classLabel =
    customization.avatarId === 'custom_glb'
      ? 'Modelo GLB'
      : AVATAR_CATALOG.find((a) => a.id === customization.avatarId)?.name ??
        'Guardião Solar';

  const xpPct = Math.max(
    0,
    Math.min(100, (rpgProfile.xp / Math.max(1, rpgProfile.xpToNext)) * 100),
  );
  const completedQuests = Object.values(rpgProfile.quests).filter(
    (q) => q.status === 'completed',
  ).length;
  const readyQuests = Object.values(rpgProfile.quests).filter(
    (q) => q.status === 'ready',
  ).length;
  const totalQuests = QUEST_CATALOG.length;
  const pendingPoints =
    (rpgProfile.attributePoints ?? 0) + (rpgProfile.skillPoints ?? 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Unobstructed 3D Center Viewport Turntable Drag Surface */}
      <div
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerEnd}
        onPointerCancel={handleViewportPointerEnd}
        className="pointer-events-auto fixed inset-0 cursor-grab active:cursor-grabbing touch-none-zone"
        aria-label="Arraste para girar o personagem 3D"
      />

      {/* TOP MMORPG PLAYER BANNER (Compact so center character stands completely clear) */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2.5">
        {/* Left: Avatar, Nickname, Level, XP Bar, Class, Coins & Progress */}
        <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-slate-700/80 bg-[#0b1120]/90 px-3.5 py-2.5 sm:px-4 sm:py-3 text-slate-100 shadow-xl max-w-full">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-slate-900">
              <PortraitIcon id={customization.portraitId} className="h-6 w-6" />
              <span className="font-mono-num absolute -bottom-1.5 -right-1.5 rounded-md border border-amber-400/60 bg-slate-950 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                Nv.{rpgProfile.level}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-base sm:text-lg font-bold text-white leading-tight">
                  {customization.playerName || 'Viajante'}
                </h2>
                <span className="text-[11px] font-medium text-sky-300 whitespace-nowrap">
                  {classLabel}
                </span>
              </div>

              {/* XP Bar */}
              <div className="mt-1.5 w-44 sm:w-56">
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                  <span>Experiência</span>
                  <span className="font-mono-num text-slate-200">
                    {rpgProfile.xp}/{rpgProfile.xpToNext} XP
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-amber-400 transition-all duration-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:border-l sm:border-slate-800 sm:pl-3 text-xs">
            <div className="flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 leading-none">Moedas</div>
                <div className="font-mono-num font-bold text-amber-300">
                  {rpgProfile.coins.toLocaleString('pt-BR')}
                </div>
              </div>
            </div>

            <span className="text-slate-700">|</span>

            <div>
              <div className="text-[10px] text-slate-400 leading-none">Progresso</div>
              <div className="font-mono-num font-semibold text-emerald-300">
                {completedQuests}/{totalQuests} Missões · {rpgProfile.discoveredZones.length}/9 Regiões
              </div>
            </div>
          </div>
        </div>

        {/* Right: Realm Title + Quick 3D Camera/GLB Helpers */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden lg:flex items-center gap-2 rounded-xl border border-slate-700/75 bg-[#0b1120]/88 px-3.5 py-2 text-xs text-slate-300 shadow-lg">
            <RotateCw className="h-3.5 w-3.5 text-sky-400" />
            <span>Arraste no centro para girar o herói</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">
              {isTouchDevice ? 'Modo Android/Touch' : 'Modo PC'}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenMap}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/90 px-3 text-xs font-semibold text-emerald-300 hover:border-emerald-400/60 transition-colors"
            title="Mapa do Mundo"
          >
            <MapIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Mapa</span>
          </button>

          <button
            type="button"
            onClick={onEnterPhotoMode}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/90 px-3 text-xs font-semibold text-sky-300 hover:border-sky-400/60 transition-colors"
            title="Modo Foto (F9)"
          >
            <Camera className="h-4 w-4" />
            <span className="hidden sm:inline">Modo Foto</span>
          </button>

          <button
            type="button"
            onClick={onOpenGLBModal}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1120]/90 px-3 text-xs font-semibold text-amber-300 hover:border-amber-400/60 transition-colors"
            title="Importar modelos GLB"
          >
            <Box className="h-4 w-4" />
            <span className="hidden sm:inline">GLB</span>
          </button>
        </div>
      </div>

      {/* CENTER REMAINS OPEN FOR 3D CHARACTER SHOWCASE */}

      {/* BOTTOM MMORPG COMMAND DOCK */}
      <div className="relative z-10 flex flex-col items-center gap-2">
        {/* Compact Combat Stats Preview Line */}
        <div className="pointer-events-auto hidden sm:flex items-center gap-4 rounded-xl border border-slate-700/70 bg-[#0b1120]/85 px-4 py-1.5 text-[11px] text-slate-300">
          <span className="font-display font-bold text-white tracking-wide">
            AETHERIA: VALE DAS RUNAS
          </span>
          <span className="text-slate-600">·</span>
          <span>
            Vida <strong className="font-mono-num text-rose-300">{stats.maxHp}</strong>
          </span>
          <span>
            Mana <strong className="font-mono-num text-sky-300">{stats.maxMana}</strong>
          </span>
          <span>
            Força{' '}
            <strong className="font-mono-num text-amber-300">
              {stats.attributes.strength}
            </strong>
          </span>
          <span>
            Defesa{' '}
            <strong className="font-mono-num text-emerald-300">
              {stats.attributes.defense}
            </strong>
          </span>
          <span>
            Agilidade{' '}
            <strong className="font-mono-num text-cyan-300">
              {stats.attributes.agility}
            </strong>
          </span>
          <span>
            Inteligência{' '}
            <strong className="font-mono-num text-violet-300">
              {stats.attributes.intelligence}
            </strong>
          </span>
        </div>

        {/* Main MMORPG Lobby Action Buttons */}
        <div className="pointer-events-auto w-full max-w-5xl rounded-2xl border border-slate-700/85 bg-[#0b1120]/92 p-2.5 sm:p-3 shadow-2xl">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            <button
              type="button"
              onClick={onEnterWorld}
              className="col-span-2 sm:col-span-4 lg:col-span-2 flex h-12 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 font-display text-sm font-bold tracking-wide text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all shadow-lg"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>ENTRAR NO MUNDO</span>
            </button>

            <button
              type="button"
              onClick={onOpenCharacter}
              className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-bold text-slate-100 hover:border-sky-400/70 hover:text-sky-200 transition-colors"
            >
              <UserCog className="h-4 w-4 text-sky-400 shrink-0" />
              <span>PERSONAGEM</span>
            </button>

            <button
              type="button"
              onClick={onOpenInventory}
              className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-bold text-slate-100 hover:border-amber-400/70 hover:text-amber-200 transition-colors"
            >
              <Backpack className="h-4 w-4 text-amber-400 shrink-0" />
              <span>INVENTÁRIO</span>
            </button>

            <button
              type="button"
              onClick={onOpenSkills}
              className="relative flex h-12 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-bold text-slate-100 hover:border-cyan-400/70 hover:text-cyan-200 transition-colors"
            >
              <Sparkles className="h-4 w-4 text-cyan-400 shrink-0" />
              <span>SKILLS</span>
              {pendingPoints > 0 && (
                <span className="font-mono-num rounded-md bg-cyan-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                  +{pendingPoints}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenQuests}
              className="relative flex h-12 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-bold text-slate-100 hover:border-emerald-400/70 hover:text-emerald-200 transition-colors"
            >
              <ScrollText className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>MISSÕES</span>
              {readyQuests > 0 && (
                <span className="font-mono-num rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                  {readyQuests}
                </span>
              )}
            </button>

            <div className="col-span-2 sm:col-span-2 lg:col-span-1 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenShop}
                className="flex h-12 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900/90 px-2 text-xs font-bold text-slate-100 hover:border-violet-400/70 hover:text-violet-200 transition-colors"
                title="Mercadores da Vila"
              >
                <ShoppingBag className="h-4 w-4 text-violet-400 shrink-0" />
                <span>LOJA</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="flex h-12 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900/90 px-2 text-xs font-bold text-slate-100 hover:border-slate-500 transition-colors"
                title="Configurações"
                aria-label="Configurações"
              >
                <Settings className="h-4 w-4 text-slate-300 shrink-0" />
                <span className="lg:hidden">CONFIG</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
