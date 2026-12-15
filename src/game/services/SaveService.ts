import {
  DEFAULT_CUSTOMIZATION,
  loadSavedCustomization,
  saveCustomization,
} from '../assets/CustomizationCatalog';
import { createInitialMerchantStocks } from '../rpg/MerchantsCatalog';
import {
  createEmptyAllocatedAttributes,
  createInitialQuestMap,
  createInitialSkillLevels,
  createStarterRpgProfile,
  normalizeInventorySlots,
  xpRequiredForLevel,
} from '../rpg/ProgressionSystem';
import {
  GameSettings,
  PerformancePreset,
  PlayerCustomization,
  PlayerRpgProfile,
} from '../types';

export interface PersistedSaveDocument {
  schemaVersion: number;
  updatedAtIso: string;
  accountId: string;
  customization: PlayerCustomization;
  rpg: PlayerRpgProfile;
  settings: GameSettings;
  bestScore: number;
}

export interface IGameSaveProvider {
  readonly mode: 'local' | 'remote';
  load(): Promise<PersistedSaveDocument>;
  save(doc: PersistedSaveDocument): Promise<void>;
  reset(): Promise<PersistedSaveDocument>;
}

const SAVE_STORAGE_KEY = 'aetheria_mmorpg_save_v1';
const SETTINGS_STORAGE_KEY = 'aetheria_settings_v1';
const BEST_SCORE_STORAGE_KEY = 'aetheria_best_score_v1';

export function buildDefaultSettings(defaultTouch: boolean): GameSettings {
  return applyPerformancePreset(defaultTouch ? 'medium' : 'high', {
    controlMode: 'auto',
    audioEnabled: true,
    masterVolume: 0.85,
    quality: defaultTouch ? 'balanced' : 'high',
    performancePreset: defaultTouch ? 'medium' : 'high',
    fpsCap: defaultTouch ? 30 : 60,
    shadowQuality: defaultTouch ? 'low' : 'high',
    renderDistance: defaultTouch ? 1 : 2,
    foliageDensity: defaultTouch ? 0.55 : 0.9,
    textureQuality: defaultTouch ? 'low' : 'high',
    dynamicResolution: defaultTouch,
    batterySaver: defaultTouch,
    showPerfStats: false,
    cameraSensitivity: 1.0,
    invertCameraY: false,
    mobileButtonScale: 1.0,
  });
}

export function applyPerformancePreset(
  preset: PerformancePreset,
  base: GameSettings,
): GameSettings {
  if (preset === 'low') {
    return {
      ...base,
      performancePreset: 'low',
      quality: 'balanced',
      fpsCap: 30,
      shadowQuality: 'off',
      renderDistance: 1,
      foliageDensity: 0.35,
      textureQuality: 'low',
      dynamicResolution: true,
      batterySaver: true,
    };
  }
  if (preset === 'medium') {
    return {
      ...base,
      performancePreset: 'medium',
      quality: 'balanced',
      fpsCap: 60,
      shadowQuality: 'low',
      renderDistance: 1,
      foliageDensity: 0.6,
      textureQuality: 'low',
      dynamicResolution: true,
      batterySaver: false,
    };
  }
  return {
    ...base,
    performancePreset: 'high',
    quality: 'high',
    fpsCap: 60,
    shadowQuality: 'high',
    renderDistance: 2,
    foliageDensity: 0.95,
    textureQuality: 'high',
    dynamicResolution: false,
    batterySaver: false,
  };
}

export function loadSavedSettings(defaultTouch: boolean): GameSettings {
  const fallback = buildDefaultSettings(defaultTouch);
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<GameSettings>;
    return {
      controlMode:
        p.controlMode === 'auto' || p.controlMode === 'desktop' || p.controlMode === 'touch'
          ? p.controlMode
          : fallback.controlMode,
      audioEnabled:
        typeof p.audioEnabled === 'boolean' ? p.audioEnabled : fallback.audioEnabled,
      masterVolume:
        typeof p.masterVolume === 'number' && Number.isFinite(p.masterVolume)
          ? Math.max(0, Math.min(1, p.masterVolume))
          : fallback.masterVolume,
      quality:
        p.quality === 'high' || p.quality === 'balanced' ? p.quality : fallback.quality,
      performancePreset:
        p.performancePreset === 'low' ||
        p.performancePreset === 'medium' ||
        p.performancePreset === 'high'
          ? p.performancePreset
          : fallback.performancePreset,
      fpsCap: p.fpsCap === 30 || p.fpsCap === 60 ? p.fpsCap : fallback.fpsCap,
      shadowQuality:
        p.shadowQuality === 'off' || p.shadowQuality === 'low' || p.shadowQuality === 'high'
          ? p.shadowQuality
          : fallback.shadowQuality,
      renderDistance:
        p.renderDistance === 1 || p.renderDistance === 2 || p.renderDistance === 3
          ? p.renderDistance
          : fallback.renderDistance,
      foliageDensity:
        typeof p.foliageDensity === 'number' && Number.isFinite(p.foliageDensity)
          ? Math.max(0.35, Math.min(1.0, p.foliageDensity))
          : fallback.foliageDensity,
      textureQuality:
        p.textureQuality === 'low' || p.textureQuality === 'high'
          ? p.textureQuality
          : fallback.textureQuality,
      dynamicResolution:
        typeof p.dynamicResolution === 'boolean'
          ? p.dynamicResolution
          : fallback.dynamicResolution,
      batterySaver:
        typeof p.batterySaver === 'boolean' ? p.batterySaver : fallback.batterySaver,
      showPerfStats:
        typeof p.showPerfStats === 'boolean' ? p.showPerfStats : fallback.showPerfStats,
      cameraSensitivity:
        typeof p.cameraSensitivity === 'number' && Number.isFinite(p.cameraSensitivity)
          ? Math.max(0.4, Math.min(2.2, p.cameraSensitivity))
          : fallback.cameraSensitivity,
      invertCameraY:
        typeof p.invertCameraY === 'boolean' ? p.invertCameraY : fallback.invertCameraY,
      mobileButtonScale:
        typeof p.mobileButtonScale === 'number' && Number.isFinite(p.mobileButtonScale)
          ? Math.max(0.8, Math.min(1.3, p.mobileButtonScale))
          : fallback.mobileButtonScale,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export class LocalSaveService implements IGameSaveProvider {
  public readonly mode = 'local' as const;

  public loadSync(defaultTouch = false): PersistedSaveDocument {
    const legacyCustomization = loadSavedCustomization();
    const savedSettings = loadSavedSettings(defaultTouch);
    const savedBest = Number(localStorage.getItem(BEST_SCORE_STORAGE_KEY) || '0');
    const fallbackBest = Number.isFinite(savedBest) ? savedBest : 0;

    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        return {
          schemaVersion: 2,
          updatedAtIso: new Date().toISOString(),
          accountId: 'local_offline_hero',
          customization: legacyCustomization,
          rpg: createStarterRpgProfile(legacyCustomization.avatarId),
          settings: savedSettings,
          bestScore: fallbackBest,
        };
      }
      const parsed = JSON.parse(raw) as Partial<PersistedSaveDocument>;
      const customization: PlayerCustomization = {
        ...DEFAULT_CUSTOMIZATION,
        ...legacyCustomization,
        ...(parsed.customization ?? {}),
      };
      const baseRpg = createStarterRpgProfile(customization.avatarId);
      const rawRpg = parsed.rpg;
      const level = Math.max(1, Number(rawRpg?.level ?? baseRpg.level));

      const rawInv =
        Array.isArray(rawRpg?.inventory) && rawRpg.inventory.length > 0
          ? rawRpg.inventory
          : baseRpg.inventory;

      const rawPos = rawRpg?.savedPosition;
      const validPos =
        rawPos &&
        typeof rawPos.x === 'number' &&
        typeof rawPos.z === 'number' &&
        Number.isFinite(rawPos.x) &&
        Number.isFinite(rawPos.z)
          ? { x: rawPos.x, z: rawPos.z }
          : null;

      const rpg: PlayerRpgProfile = {
        level,
        xp: Math.max(0, Number(rawRpg?.xp ?? 0)),
        xpToNext: xpRequiredForLevel(level),
        coins: Math.max(0, Number(rawRpg?.coins ?? baseRpg.coins)),
        skillPoints: Math.max(0, Number(rawRpg?.skillPoints ?? baseRpg.skillPoints)),
        attributePoints: Math.max(
          0,
          Number(rawRpg?.attributePoints ?? baseRpg.attributePoints),
        ),
        specialization: rawRpg?.specialization ?? 'none',
        allocatedAttributes: {
          ...createEmptyAllocatedAttributes(),
          ...(rawRpg?.allocatedAttributes ?? {}),
        },
        skillLevels: {
          ...createInitialSkillLevels(),
          ...(rawRpg?.skillLevels ?? {}),
        },
        inventory: normalizeInventorySlots(rawInv),
        equipped: {
          ...baseRpg.equipped,
          ...(rawRpg?.equipped ?? {}),
        },
        quests: {
          ...createInitialQuestMap(),
          ...(rawRpg?.quests ?? {}),
        },
        discoveredZones:
          Array.isArray(rawRpg?.discoveredZones) && rawRpg.discoveredZones.length > 0
            ? rawRpg.discoveredZones
            : baseRpg.discoveredZones,
        merchantStocks: {
          ...createInitialMerchantStocks(),
          ...(rawRpg?.merchantStocks ?? {}),
        },
        savedPosition: validPos,
        harvestedNodes: rawRpg?.harvestedNodes ?? {},
        defeatedBosses: rawRpg?.defeatedBosses ?? {},
      };

      return {
        schemaVersion: 2,
        updatedAtIso: parsed.updatedAtIso ?? new Date().toISOString(),
        accountId: parsed.accountId ?? 'local_offline_hero',
        customization,
        rpg,
        settings: savedSettings,
        bestScore: Math.max(fallbackBest, Number(parsed.bestScore ?? 0)),
      };
    } catch {
      return {
        schemaVersion: 2,
        updatedAtIso: new Date().toISOString(),
        accountId: 'local_offline_hero',
        customization: legacyCustomization,
        rpg: createStarterRpgProfile(legacyCustomization.avatarId),
        settings: savedSettings,
        bestScore: fallbackBest,
      };
    }
  }

  public saveSync(doc: PersistedSaveDocument) {
    try {
      saveCustomization(doc.customization);
      saveSettings(doc.settings);
      localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(doc.bestScore));
      localStorage.setItem(
        SAVE_STORAGE_KEY,
        JSON.stringify({
          ...doc,
          schemaVersion: 2,
          updatedAtIso: new Date().toISOString(),
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  public async load(): Promise<PersistedSaveDocument> {
    return this.loadSync();
  }

  public async save(doc: PersistedSaveDocument): Promise<void> {
    this.saveSync(doc);
  }

  public async reset(): Promise<PersistedSaveDocument> {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
      localStorage.removeItem(BEST_SCORE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    const fresh: PersistedSaveDocument = {
      schemaVersion: 2,
      updatedAtIso: new Date().toISOString(),
      accountId: 'local_offline_hero',
      customization: { ...DEFAULT_CUSTOMIZATION },
      rpg: createStarterRpgProfile(DEFAULT_CUSTOMIZATION.avatarId),
      settings: loadSavedSettings(false),
      bestScore: 0,
    };
    this.saveSync(fresh);
    return fresh;
  }
}

export const saveService = new LocalSaveService();
