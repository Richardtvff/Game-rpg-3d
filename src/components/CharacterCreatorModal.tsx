import React, { useState } from 'react';
import {
  Box,
  Check,
  Palette,
  RotateCw,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  AVATAR_CATALOG,
  CAPE_ACCENT_SWATCHES,
  EYE_COLOR_SWATCHES,
  HAIR_COLOR_SWATCHES,
  HAIR_STYLE_CATALOG,
  PORTRAIT_CATALOG,
  SKIN_CATALOG,
  SKIN_TONE_SWATCHES,
} from '../game/assets/CustomizationCatalog';
import {
  AvatarId,
  CharacterGender,
  HairStyleId,
  PlayerCustomization,
  PortraitId,
  SkinId,
} from '../game/types';
import { PortraitIcon } from './PortraitIcon';

interface CharacterCreatorModalProps {
  isOpen: boolean;
  customization: PlayerCustomization;
  hasCustomGLB: boolean;
  onUpdate: (next: PlayerCustomization) => void;
  onRotatePreview: (deltaX: number) => void;
  onOpenGLBModal: () => void;
  onClose: () => void;
}

type CreatorTab = 'identity' | 'appearance' | 'gear_style';

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  isOpen,
  customization,
  hasCustomGLB,
  onUpdate,
  onRotatePreview,
  onOpenGLBModal,
  onClose,
}) => {
  const [tab, setTab] = useState<CreatorTab>('identity');

  if (!isOpen) return null;

  const setGender = (gender: CharacterGender) => {
    const defaultHair: HairStyleId =
      gender === 'female' && customization.hairStyle === 'spiky_hero'
        ? 'long_ponytail'
        : gender === 'male' && customization.hairStyle === 'twin_tails'
          ? 'spiky_hero'
          : customization.hairStyle;
    onUpdate({ ...customization, gender, hairStyle: defaultHair });
  };

  const setClass = (avatarId: AvatarId) => {
    onUpdate({ ...customization, avatarId });
  };

  const setSkin = (skinId: SkinId) => {
    onUpdate({ ...customization, skinId });
  };

  const setPortrait = (portraitId: PortraitId) => {
    onUpdate({ ...customization, portraitId });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-end lg:items-center justify-start p-3 sm:p-5">
      {/* Side / Bottom Panel keeping 3D character visible in real time on the right/center */}
      <div className="pointer-events-auto flex w-full max-h-[68vh] lg:max-h-[calc(100vh-2.5rem)] lg:w-[440px] flex-col rounded-2xl border border-slate-700/90 bg-[#0b1120]/94 p-4 sm:p-5 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                Criação de Personagem
              </h2>
              <p className="text-[11px] text-slate-400">
                Atualização 3D em tempo real no Santuário
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRotatePreview(28)}
              className="flex h-9 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 text-xs text-slate-200 hover:border-sky-400/60"
              title="Girar modelo 3D"
            >
              <RotateCw className="h-3.5 w-3.5 text-sky-400" />
              <span>Girar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white"
              aria-label="Fechar criação de personagem"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
          <button
            type="button"
            onClick={() => setTab('identity')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'identity'
                ? 'bg-slate-800 text-white border border-slate-600/80'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="h-3.5 w-3.5 text-amber-400" />
            <span>Classe & Nome</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('appearance')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'appearance'
                ? 'bg-slate-800 text-white border border-slate-600/80'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>Rosto & Cabelo</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('gear_style')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'gear_style'
                ? 'bg-slate-800 text-white border border-slate-600/80'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-emerald-400" />
            <span>Armadura & Cores</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="mt-3 flex-1 overflow-y-auto custom-scroll pr-1 space-y-4">
          {tab === 'identity' && (
            <>
              {/* Nickname */}
              <div>
                <label
                  htmlFor="mmorpg-nickname"
                  className="block text-xs font-medium text-slate-400 mb-1.5"
                >
                  Nickname do Personagem
                </label>
                <input
                  id="mmorpg-nickname"
                  type="text"
                  maxLength={18}
                  value={customization.playerName}
                  onChange={(e) =>
                    onUpdate({ ...customization, playerName: e.target.value })
                  }
                  placeholder="Nome do Herói..."
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              {/* Gender */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Modelo Anatômico
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGender('male')}
                    className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                      customization.gender === 'male'
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Masculino
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('female')}
                    className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                      customization.gender === 'female'
                        ? 'border-rose-400 bg-rose-500/20 text-white'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Feminino
                  </button>
                </div>
              </div>

              {/* Class Selection */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Classe de Combate
                </span>
                <div className="space-y-2">
                  {AVATAR_CATALOG.map((av) => {
                    const selected = customization.avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setClass(av.id)}
                        className={`w-full rounded-xl border p-3 text-left transition-colors ${
                          selected
                            ? 'border-sky-400 bg-sky-500/15'
                            : 'border-slate-800 bg-slate-900/65 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-white">
                            {av.name}
                          </span>
                          <span className="text-[11px] font-medium text-sky-300">
                            {av.role}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-snug">
                          {av.description}
                        </p>
                      </button>
                    );
                  })}

                  {hasCustomGLB && (
                    <button
                      type="button"
                      onClick={() => setClass('custom_glb')}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        customization.avatarId === 'custom_glb'
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-slate-800 bg-slate-900/65 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-amber-200">
                          Personagem GLB Importado
                        </span>
                        <span className="text-[11px] text-amber-400">Personalizado</span>
                      </div>
                    </button>
                  )}
                </div>
              </div>

              {/* Portrait Badge */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Emblema de Perfil
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {PORTRAIT_CATALOG.map((p) => {
                    const selected = customization.portraitId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPortrait(p.id)}
                        className={`flex h-12 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors ${
                          selected
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-900/65 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <PortraitIcon id={p.id} className="h-4 w-4" />
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'appearance' && (
            <>
              {/* Hair Style */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Estilo de Cabelo Modelado 3D
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {HAIR_STYLE_CATALOG.map((h) => {
                    const selected = customization.hairStyle === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          onUpdate({ ...customization, hairStyle: h.id })
                        }
                        className={`flex h-10 items-center justify-between rounded-xl border px-3 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="truncate">{h.name}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-sky-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hair Color */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Cor do Cabelo
                </span>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLOR_SWATCHES.map((sw) => {
                    const selected =
                      customization.hairColorHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() =>
                          onUpdate({ ...customization, hairColorHex: sw.hex })
                        }
                        title={sw.name}
                        className={`h-9 w-9 rounded-full border-2 transition-transform ${
                          selected
                            ? 'border-white scale-110'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                        aria-label={sw.name}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Skin Tone */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Tom de Pele
                </span>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONE_SWATCHES.map((sw) => {
                    const selected =
                      customization.skinToneHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() =>
                          onUpdate({ ...customization, skinToneHex: sw.hex })
                        }
                        title={sw.name}
                        className={`h-9 w-9 rounded-full border-2 transition-transform ${
                          selected
                            ? 'border-white scale-110'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                        aria-label={sw.name}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Eye Color */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Cor dos Olhos
                </span>
                <div className="flex flex-wrap gap-2">
                  {EYE_COLOR_SWATCHES.map((sw) => {
                    const selected =
                      customization.eyeColorHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() =>
                          onUpdate({ ...customization, eyeColorHex: sw.hex })
                        }
                        title={sw.name}
                        className={`h-9 w-9 rounded-full border-2 transition-transform ${
                          selected
                            ? 'border-white scale-110'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                        aria-label={sw.name}
                      />
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'gear_style' && (
            <>
              {/* Armor Skin Preset */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Paleta de Armadura & Traje
                </span>
                <div className="space-y-2">
                  {SKIN_CATALOG.map((skin) => {
                    const selected = customization.skinId === skin.id;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => setSkin(skin.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? 'border-sky-400 bg-sky-500/15'
                            : 'border-slate-800 bg-slate-900/65 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex items-center -space-x-1.5">
                            <span
                              className="h-5 w-5 rounded-full border border-white/25"
                              style={{ backgroundColor: skin.swatchPrimary }}
                            />
                            <span
                              className="h-5 w-5 rounded-full border border-white/25"
                              style={{ backgroundColor: skin.swatchSecondary }}
                            />
                            <span
                              className="h-5 w-5 rounded-full border border-white/25"
                              style={{ backgroundColor: skin.swatchGlow }}
                            />
                          </div>
                          <span className="text-xs sm:text-sm font-semibold text-white">
                            {skin.name}
                          </span>
                        </div>
                        {selected && <Check className="h-4 w-4 text-sky-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cape Color */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Cor da Capa & Tecido
                </span>
                <div className="flex flex-wrap gap-2">
                  {CAPE_ACCENT_SWATCHES.map((sw) => {
                    const selected =
                      customization.capeColorHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() =>
                          onUpdate({ ...customization, capeColorHex: sw.hex })
                        }
                        title={sw.name}
                        className={`h-9 w-9 rounded-full border-2 transition-transform ${
                          selected
                            ? 'border-white scale-110'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                        aria-label={sw.name}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Accessory Accent */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">
                  Acabamento de Acessórios & Brilho
                </span>
                <div className="flex flex-wrap gap-2">
                  {['#e6a838', '#38bdf8', '#34d399', '#e879f9', '#f43f5e', '#f8fafc'].map(
                    (hex) => {
                      const selected =
                        customization.accessoryAccentHex.toLowerCase() ===
                        hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            onUpdate({ ...customization, accessoryAccentHex: hex })
                          }
                          className={`h-9 w-9 rounded-full border-2 transition-transform ${
                            selected
                              ? 'border-white scale-110'
                              : 'border-slate-700 hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Cor de acessório ${hex}`}
                        />
                      );
                    },
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenGLBModal}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/60 text-xs font-semibold text-amber-300 hover:border-amber-400/70 transition-colors"
              >
                <Box className="h-4 w-4" />
                <span>Importar Personagem .GLB Customizado</span>
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-sky-500 text-sm font-bold text-slate-950 hover:bg-sky-400 transition-colors"
          >
            Confirmar Aparência
          </button>
        </div>
      </div>
    </div>
  );
};
