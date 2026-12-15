import React from 'react';
import { Compass, Map as MapIcon, MapPin, Navigation, X } from 'lucide-react';
import { QUEST_CATALOG, WORLD_NPCS } from '../game/rpg/QuestCatalog';
import { PlayerRpgProfile, WorldZoneId } from '../game/types';
import { ZONE_CATALOG } from '../game/world/WorldNoise';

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
  'abyssal_dungeon',
  'shadow_swamp',
  'snow_peaks',
  'volcanic_wastes',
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

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="flex w-full max-w-5xl max-h-[92vh] flex-col rounded-2xl border border-slate-700 bg-[#0b1120] p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <MapIcon className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Mapa do Mundo Aberto · Aetheria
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
          {/* Interactive Biome Map Canvas */}
          <div className="lg:col-span-7 relative aspect-square w-full max-h-[56vh] rounded-2xl border border-slate-700 bg-[#14231d] overflow-hidden shadow-inner">
            {/* Biome Quadrants */}
            {/* North Snow Peaks */}
            <div
              className="absolute inset-x-0 top-0 h-[18%] bg-sky-200/20 border-b border-sky-300/20 flex items-start justify-center pt-1.5 text-[10px] font-bold text-sky-200"
            >
              Montanhas Nevadas (Norte)
            </div>
            {/* West Dense Forest */}
            <div
              className="absolute left-0 top-[18%] bottom-[22%] w-[42%] bg-emerald-900/35 flex items-center justify-start pl-3 text-[10px] font-bold text-emerald-300"
            >
              Floresta Densa
            </div>
            {/* East Ancient Ruins */}
            <div
              className="absolute right-0 top-[18%] bottom-[38%] w-[42%] bg-slate-700/35 flex items-center justify-end pr-3 text-[10px] font-bold text-slate-300"
            >
              Ruínas Antigas
            </div>
            {/* South Shadow Swamp */}
            <div
              className="absolute left-0 bottom-0 h-[22%] w-[58%] bg-lime-950/50 border-t border-lime-700/30 flex items-end justify-start p-2 text-[10px] font-bold text-lime-300"
            >
              Pântano das Brumas
            </div>
            {/* South-East Volcanic Wastes */}
            <div
              className="absolute right-0 bottom-0 h-[38%] w-[42%] bg-orange-950/45 border-t border-l border-orange-600/30 flex items-end justify-end p-2 text-[10px] font-bold text-orange-300"
            >
              Área Vulcânica
            </div>

            {/* Winding River Band */}
            <div
              className="absolute inset-x-0 h-2.5 bg-sky-500/40"
              style={{ top: `${toPct(56)}%` }}
              title="Rio do Vale"
            />
            <div
              className="absolute top-0 bottom-[40%] w-2 bg-sky-500/35"
              style={{ left: `${toPct(-46)}%` }}
              title="Riacho da Floresta"
            />

            {/* Imperial Roads */}
            <div
              className="absolute top-[28%] bottom-[25%] w-1 bg-amber-200/25 -translate-x-1/2"
              style={{ left: '50%' }}
            />
            <div
              className="absolute left-[22%] right-[22%] h-1 bg-amber-200/25 -translate-y-1/2"
              style={{ top: `${toPct(6)}%` }}
            />

            {/* Landmarks */}
            {/* Royal Castle */}
            <div
              style={{ left: `${toPct(0)}%`, top: `${toPct(-69)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              title="Castelo Real"
            >
              <span className="h-3.5 w-3.5 rounded bg-amber-400 border border-white shadow" />
              <span className="mt-0.5 rounded bg-slate-950/80 px-1 text-[9px] font-bold text-amber-200 whitespace-nowrap">
                Castelo Real
              </span>
            </div>

            {/* Abyssal Dungeon */}
            <div
              style={{ left: `${toPct(56)}%`, top: `${toPct(-54)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              title="Masmorra Abissal"
            >
              <span className="h-3.5 w-3.5 rounded bg-violet-400 border border-white shadow" />
              <span className="mt-0.5 rounded bg-slate-950/80 px-1 text-[9px] font-bold text-violet-200 whitespace-nowrap">
                Masmorra
              </span>
            </div>

            {/* Vila de Aetheria */}
            <div
              style={{ left: `${toPct(0)}%`, top: `${toPct(26)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              title="Vila de Aetheria"
            >
              <span className="h-4 w-4 rounded-full bg-emerald-400 border-2 border-white shadow" />
              <span className="mt-0.5 rounded bg-slate-950/85 px-1.5 text-[9px] font-bold text-emerald-200 whitespace-nowrap">
                Vila de Aetheria
              </span>
            </div>

            {/* Shrines */}
            {shrines.map((s) => (
              <div
                key={s.name}
                style={{ left: `${toPct(s.x)}%`, top: `${toPct(s.z)}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                title={s.name}
              >
                <span className="block h-2.5 w-2.5 rotate-45 bg-sky-400 border border-white" />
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
                <span className="block h-2 w-2 rounded-full bg-amber-200" />
              </div>
            ))}

            {/* Player Live Position */}
            <div
              style={{ left: `${toPct(playerPos.x)}%`, top: `${toPct(playerPos.z)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            >
              <div className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 shadow-lg">
                <Navigation className="h-3 w-3 text-white" />
              </div>
              <span className="mt-0.5 rounded bg-rose-950/90 px-1 text-[9px] font-bold text-white">
                Você
              </span>
            </div>

            <div className="absolute bottom-2 left-2 rounded-lg bg-slate-950/80 px-2 py-1 text-[10px] text-slate-300">
              Mundo contínuo sem barreiras além das bordas do mapa
            </div>
          </div>

          {/* Right: Discovered Biomes & Regions Checklist */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Compass className="h-4 w-4" />
                <span>Regiões & Biomas</span>
              </div>
              <span className="font-mono-num text-xs font-semibold text-emerald-300">
                {profile.discoveredZones.length}/{ZONE_ORDER.length} Descobertas
              </span>
            </div>

            <div className="space-y-2 max-h-[48vh] overflow-y-auto custom-scroll pr-1">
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
