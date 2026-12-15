import React from 'react';
import { Compass, Crown, Map as MapIcon, MapPin, Navigation, Sparkles, X } from 'lucide-react';
import { WORLD_BOSS_SPOTS } from '../game/entities/EnemyManager';
import { QUEST_CATALOG, WORLD_NPCS } from '../game/rpg/QuestCatalog';
import { PlayerRpgProfile, WorldZoneId } from '../game/types';
import { WORLD_POIS, ZONE_CATALOG } from '../game/world/WorldNoise';

interface WorldMapModalProps {
  isOpen: boolean;
  playerPos: { x: number; z: number };
  chunkCoord: { cx: number; cz: number };
  currentZoneId: WorldZoneId;
  profile: PlayerRpgProfile;
  onClose: () => void;
}

const ZONE_ORDER: WorldZoneId[] = [
  'sanctuary',
  'village',
  'whispering_forest',
  'ancient_ruins',
  'royal_castle',
  'enchanted_forest',
  'shadow_swamp',
  'golden_desert',
  'abyssal_dungeon',
  'snow_peaks',
  'volcanic_wastes',
  'celestial_highlands',
  'demonic_wastes',
  'transcendental_rift',
];

// Map coordinates -160..+160 -> 0..100%
const WORLD_SPAN = 320;
const toPct = (val: number) => Math.max(4, Math.min(96, ((val + WORLD_SPAN / 2) / WORLD_SPAN) * 100));

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  isOpen,
  playerPos,
  chunkCoord,
  currentZoneId,
  profile,
  onClose,
}) => {
  if (!isOpen) return null;

  const shrines: Array<{ name: string; x: number; z: number }> = [
    { name: 'Santuário Norte', x: 0, z: -34 },
    { name: 'Santuário Oeste', x: -52, z: 8 },
    { name: 'Santuário Leste', x: 54, z: -6 },
  ];

  const activeQuestCount = Object.values(profile.quests).filter(
    (q) => q.status === 'active' || q.status === 'ready',
  ).length;
  const nowMs = Date.now();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="flex w-full max-w-5xl max-h-[92vh] flex-col rounded-2xl border border-slate-700 bg-[#0b1120] p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <MapIcon className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Mapa do Mundo Aberto · Aetheria (11 Biomas)
              </h2>
              <p className="text-xs text-slate-400 font-mono-num">
                Posição: X {Math.round(playerPos.x)} · Z {Math.round(playerPos.z)} · Chunk ({chunkCoord.cx}, {chunkCoord.cz}) · Missões Ativas: {activeQuestCount}/{QUEST_CATALOG.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
            aria-label="Fechar mapa"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto custom-scroll grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive 11-Biome Map Canvas */}
          <div className="lg:col-span-7 relative aspect-square w-full max-h-[58vh] rounded-2xl border border-slate-700 bg-[#17281e] overflow-hidden shadow-inner">
            {/* Outer Corner End-Game Biomes */}
            {/* NW: Celestial Highlands */}
            <div className="absolute left-0 top-0 h-[25%] w-[26%] bg-amber-200/20 border-r border-b border-amber-300/25 flex items-start justify-start p-1.5 text-[9px] font-bold text-amber-200">
              Celestial
            </div>
            {/* N: Snow Peaks */}
            <div className="absolute left-[26%] right-[26%] top-0 h-[22%] bg-sky-200/20 border-b border-sky-300/20 flex items-start justify-center pt-1.5 text-[10px] font-bold text-sky-200">
              Picos Nevados
            </div>
            {/* NE: Transcendental Rift */}
            <div className="absolute right-0 top-0 h-[25%] w-[26%] bg-fuchsia-900/35 border-l border-b border-fuchsia-400/30 flex items-start justify-end p-1.5 text-[9px] font-bold text-fuchsia-200">
              Transcendental
            </div>

            {/* W Outer: Enchanted Forest */}
            <div className="absolute left-0 top-[25%] h-[42%] w-[24%] bg-teal-900/40 border-r border-teal-400/25 flex items-center justify-start pl-1.5 text-[9px] font-bold text-teal-200">
              Fl. Encantada
            </div>
            {/* W Inner: Whispering Forest */}
            <div className="absolute left-[24%] top-[22%] h-[45%] w-[19%] bg-emerald-900/35 flex items-center justify-center text-[9px] font-bold text-emerald-300">
              Floresta
            </div>

            {/* E Inner: Ancient Ruins */}
            <div className="absolute right-[22%] top-[22%] h-[36%] w-[20%] bg-slate-700/35 flex items-center justify-center text-[9px] font-bold text-slate-300">
              Ruínas
            </div>
            {/* E Outer: Volcanic Wastes */}
            <div className="absolute right-0 top-[25%] h-[42%] w-[22%] bg-orange-950/50 border-l border-orange-500/30 flex items-center justify-end pr-1.5 text-[9px] font-bold text-orange-300">
              Vulcão
            </div>

            {/* SW: Shadow Swamp */}
            <div className="absolute left-0 bottom-0 h-[33%] w-[42%] bg-lime-950/55 border-t border-lime-700/30 flex items-end justify-start p-2 text-[10px] font-bold text-lime-300">
              Pântano das Brumas
            </div>
            {/* S Center: Golden Desert */}
            <div className="absolute left-[42%] right-[26%] bottom-0 h-[28%] bg-amber-700/35 border-t border-amber-400/30 flex items-end justify-center pb-2 text-[10px] font-bold text-amber-200">
              Deserto Dourado
            </div>
            {/* SE: Demonic Wastes */}
            <div className="absolute right-0 bottom-0 h-[33%] w-[26%] bg-rose-950/60 border-t border-l border-rose-500/35 flex items-end justify-end p-2 text-[9px] font-bold text-rose-300">
              Terras Demoníacas
            </div>

            {/* Winding Rivers */}
            <div
              className="absolute inset-x-0 h-2 bg-sky-500/35"
              style={{ top: `${toPct(56)}%` }}
              title="Rio do Vale"
            />
            <div
              className="absolute top-0 bottom-[38%] w-1.5 bg-sky-500/35"
              style={{ left: `${toPct(-46)}%` }}
              title="Riacho da Floresta"
            />

            {/* Imperial Roads */}
            <div
              className="absolute top-[25%] bottom-[22%] w-1 bg-amber-200/25 -translate-x-1/2"
              style={{ left: '50%' }}
            />
            <div
              className="absolute left-[20%] right-[20%] h-1 bg-amber-200/25 -translate-y-1/2"
              style={{ top: `${toPct(6)}%` }}
            />

            {/* Castelo Real */}
            <div
              style={{ left: `${toPct(0)}%`, top: `${toPct(-69)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              title="Castelo Real"
            >
              <span className="h-3 w-3 rounded bg-amber-400 border border-white shadow" />
              <span className="mt-0.5 rounded bg-slate-950/80 px-1 text-[8px] font-bold text-amber-200 whitespace-nowrap">
                Castelo
              </span>
            </div>

            {/* Abyssal Dungeon */}
            <div
              style={{ left: `${toPct(56)}%`, top: `${toPct(-54)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              title="Masmorra Abissal"
            >
              <span className="h-3 w-3 rounded bg-violet-400 border border-white shadow" />
              <span className="mt-0.5 rounded bg-slate-950/80 px-1 text-[8px] font-bold text-violet-200 whitespace-nowrap">
                Masmorra
              </span>
            </div>

            {/* Vila de Aetheria */}
            <div
              style={{ left: `${toPct(0)}%`, top: `${toPct(26)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              title="Vila de Aetheria"
            >
              <span className="h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-white shadow" />
              <span className="mt-0.5 rounded bg-slate-950/85 px-1 text-[8px] font-bold text-emerald-200 whitespace-nowrap">
                Vila de Aetheria
              </span>
            </div>

            {/* 11 Points of Interest */}
            {WORLD_POIS.map((poi) => (
              <div
                key={poi.id}
                style={{ left: `${toPct(poi.x)}%`, top: `${toPct(poi.z)}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                title={`Ponto de Interesse: ${poi.name}`}
              >
                <Sparkles className="h-2.5 w-2.5 text-cyan-300 drop-shadow" />
              </div>
            ))}

            {/* 8 World Boss Spots */}
            {WORLD_BOSS_SPOTS.map((boss) => {
              const respawnAt = profile.defeatedBosses?.[boss.id] ?? 0;
              const onCooldown = respawnAt > nowMs;
              return (
                <div
                  key={boss.id}
                  style={{ left: `${toPct(boss.x)}%`, top: `${toPct(boss.z)}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  title={`Chefe Nv.${boss.level}${onCooldown ? ' (Derrotado recentemente)' : ' (Ativo)'}`}
                >
                  <Crown
                    className={`h-3 w-3 drop-shadow ${
                      onCooldown ? 'text-slate-400 opacity-60' : 'text-amber-300'
                    }`}
                  />
                </div>
              );
            })}

            {/* Shrines */}
            {shrines.map((s) => (
              <div
                key={s.name}
                style={{ left: `${toPct(s.x)}%`, top: `${toPct(s.z)}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                title={s.name}
              >
                <span className="block h-2 w-2 rotate-45 bg-sky-400 border border-white" />
              </div>
            ))}

            {/* NPCs */}
            {WORLD_NPCS.map((n) => (
              <div
                key={n.id}
                style={{ left: `${toPct(n.x)}%`, top: `${toPct(n.z)}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                title={`${n.name} (${n.title})`}
              >
                <span className="block h-1.5 w-1.5 rounded-full bg-amber-200" />
              </div>
            ))}

            {/* Player Live Position */}
            <div
              style={{ left: `${toPct(playerPos.x)}%`, top: `${toPct(playerPos.z)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
            >
              <div className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 shadow-lg">
                <Navigation className="h-3 w-3 text-white" />
              </div>
              <span className="mt-0.5 rounded bg-rose-950/90 px-1 text-[9px] font-bold text-white">
                Você
              </span>
            </div>

            <div className="absolute bottom-2 left-2 flex flex-wrap items-center gap-2 rounded-lg bg-slate-950/85 px-2 py-1 text-[9px] text-slate-300">
              <span className="text-cyan-300">✦ Ponto de Interesse</span>
              <span>·</span>
              <span className="text-amber-300">👑 Chefe Mundial</span>
            </div>
          </div>

          {/* Right: Discovered Biomes & Regions Checklist */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Compass className="h-4 w-4" />
                <span>14 Regiões & 11 Biomas</span>
              </div>
              <span className="font-mono-num text-xs font-semibold text-emerald-300">
                {profile.discoveredZones.length}/{ZONE_ORDER.length} Descobertas
              </span>
            </div>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto custom-scroll pr-1">
              {ZONE_ORDER.map((zId) => {
                const z = ZONE_CATALOG[zId];
                const discovered = profile.discoveredZones.includes(zId);
                const here = currentZoneId === zId;
                return (
                  <div
                    key={zId}
                    className={`rounded-xl border p-2.5 text-xs ${
                      here
                        ? 'border-amber-400 bg-amber-950/25'
                        : discovered
                          ? 'border-slate-700 bg-slate-900/75'
                          : 'border-slate-800/70 bg-slate-950/55 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-white">
                        <MapPin
                          className={`h-3.5 w-3.5 ${
                            here
                              ? 'text-amber-400'
                              : discovered
                                ? 'text-emerald-400'
                                : 'text-slate-500'
                          }`}
                        />
                        <span>{z.name}</span>
                      </div>
                      <span className="font-mono-num text-[10px] text-sky-300">
                        {z.levelRange}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{z.subtitle}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
