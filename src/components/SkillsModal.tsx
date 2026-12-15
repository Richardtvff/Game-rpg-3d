import React from 'react';
import { Award, Plus, Sparkles, X, Zap } from 'lucide-react';
import {
  ACTIVE_SKILLS_CATALOG,
  SPECIALIZATIONS_CATALOG,
} from '../game/rpg/SkillsCatalog';
import {
  ActiveSkillId,
  AvatarId,
  ClassSpecializationId,
  PlayerRpgProfile,
  RpgAttributes,
} from '../game/types';

interface SkillsModalProps {
  isOpen: boolean;
  avatarId: AvatarId;
  profile: PlayerRpgProfile;
  attributes: RpgAttributes;
  onAllocateAttribute: (key: keyof RpgAttributes) => void;
  onUpgradeSkill: (skillId: ActiveSkillId) => void;
  onSelectSpecialization: (specId: Exclude<ClassSpecializationId, 'none'>) => void;
  onClose: () => void;
}

const ATTR_ITEMS: Array<{
  key: keyof RpgAttributes;
  label: string;
  gainLabel: string;
  accent: string;
}> = [
  { key: 'maxHp', label: 'Vitalidade (Vida)', gainLabel: '+10 HP por ponto', accent: 'text-rose-300' },
  { key: 'maxMana', label: 'Sabedoria (Mana)', gainLabel: '+6 MP por ponto', accent: 'text-sky-300' },
  { key: 'strength', label: 'Força Física', gainLabel: '+1 FOR por ponto', accent: 'text-amber-300' },
  { key: 'defense', label: 'Resistência', gainLabel: '+1 DEF por ponto', accent: 'text-emerald-300' },
  { key: 'agility', label: 'Agilidade & Crítico', gainLabel: '+1 AGI por ponto', accent: 'text-cyan-300' },
  { key: 'intelligence', label: 'Poder Arcano', gainLabel: '+1 INT por ponto', accent: 'text-violet-300' },
];

export const SkillsModal: React.FC<SkillsModalProps> = ({
  isOpen,
  avatarId,
  profile,
  attributes,
  onAllocateAttribute,
  onUpgradeSkill,
  onSelectSpecialization,
  onClose,
}) => {
  if (!isOpen) return null;

  const availableSpecs = SPECIALIZATIONS_CATALOG.filter(
    (s) => avatarId === 'custom_glb' || s.baseClass === avatarId,
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="flex w-full max-w-5xl max-h-[92vh] flex-col rounded-2xl border border-slate-700 bg-[#0b1120] p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Atributos, Habilidades & Especialização
              </h2>
              <p className="text-xs text-slate-400">
                Nível {profile.level} · Evolua seus status e desbloqueie técnicas de combate
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-3 py-1.5 text-xs font-bold text-amber-300">
              Pts. Atributo: <span className="font-mono-num">{profile.attributePoints}</span>
            </div>
            <div className="rounded-xl border border-sky-500/40 bg-sky-950/30 px-3 py-1.5 text-xs font-bold text-sky-300">
              Pts. Habilidade: <span className="font-mono-num">{profile.skillPoints}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
              aria-label="Fechar habilidades"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto custom-scroll grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT: Attribute Point Allocation + Class Specialization */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Distribuir Atributos
                </h3>
                <span className="text-[11px] text-slate-400">+3 pts por nível</span>
              </div>
              <div className="space-y-2">
                {ATTR_ITEMS.map((item) => {
                  const invested = profile.allocatedAttributes?.[item.key] ?? 0;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                    >
                      <div>
                        <div className={`text-xs font-bold ${item.accent}`}>
                          {item.label}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {item.gainLabel} {invested > 0 ? `(Investido: ${invested})` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-sm font-bold text-white">
                          {attributes[item.key]}
                        </span>
                        <button
                          type="button"
                          disabled={profile.attributePoints <= 0}
                          onClick={() => onAllocateAttribute(item.key)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-30 transition-colors"
                          aria-label={`Aumentar ${item.label}`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Class Specialization */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-300">
                  <Award className="h-4 w-4" />
                  <span>Especialização de Classe</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {profile.level >= 3 ? 'Desbloqueada' : 'Requer Nível 3'}
                </span>
              </div>
              <div className="space-y-2">
                {availableSpecs.map((spec) => {
                  const active = profile.specialization === spec.id;
                  const locked = profile.level < 3;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onSelectSpecialization(spec.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        active
                          ? 'border-violet-400 bg-violet-500/20'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                      } disabled:opacity-45`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-white">
                          {spec.name}
                        </span>
                        {active && (
                          <span className="rounded bg-violet-400/25 px-2 py-0.5 text-[10px] font-bold text-violet-200">
                            Ativa
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{spec.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: 4 Active Combat Skills */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Habilidades Ativas de Combate
              </h3>
              <span className="text-[11px] text-slate-400">+1 pt de habilidade por nível</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACTIVE_SKILLS_CATALOG.map((sk) => {
                const lv = profile.skillLevels?.[sk.id] ?? 0;
                const levelLocked = profile.level < sk.unlockLevel;
                const maxed = lv >= sk.maxLevel;
                const canUpgrade = !levelLocked && !maxed && profile.skillPoints > 0;
                const cooldownAdjusted = Math.max(
                  2.5,
                  sk.baseCooldown - Math.max(0, lv - 1) * 0.4,
                ).toFixed(1);

                return (
                  <div
                    key={sk.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                      lv > 0
                        ? 'border-sky-500/40 bg-slate-900/85'
                        : 'border-slate-800 bg-slate-950/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4 text-sky-400 shrink-0" />
                          <h4 className="font-display text-sm font-bold text-white">
                            {sk.name}
                          </h4>
                        </div>
                        <span className="font-mono-num rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          Tecla {sk.keyLabel}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                        {sk.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-mono-num text-slate-300">
                        <span className="text-sky-300">Mana: {sk.manaCost}</span>
                        <span>·</span>
                        <span>Recarga: {cooldownAdjusted}s</span>
                        <span>·</span>
                        <span className={lv > 0 ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                          Nível {lv}/{sk.maxLevel}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => onUpgradeSkill(sk.id)}
                        className="flex h-9 w-full items-center justify-center rounded-lg bg-sky-500 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-35 transition-colors"
                      >
                        {levelLocked
                          ? `Requer Herói Nv.${sk.unlockLevel}`
                          : maxed
                            ? 'Nível Máximo'
                            : lv === 0
                              ? 'Aprender (1 Pt)'
                              : 'Evoluir Técnica (1 Pt)'}
                      </button>
                    </div>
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
