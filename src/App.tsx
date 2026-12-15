import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { GameHUD } from './components/GameHUD';
import { GLBImporterModal } from './components/GLBImporterModal';
import { InventoryModal } from './components/InventoryModal';
import { LobbyOverlay } from './components/LobbyOverlay';
import { MobileControls } from './components/MobileControls';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { PauseModal } from './components/PauseModal';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { QuestModal } from './components/QuestModal';
import { ShopModal } from './components/ShopModal';
import { SkillsModal } from './components/SkillsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import { loadSavedCustomization } from './game/assets/CustomizationCatalog';
import { DEFAULT_PHOTO_SETTINGS } from './game/core/PhotoModeController';
import { ZONE_CATALOG } from './game/core/WorldTerrain';
import { GameEngine } from './game/GameEngine';
import { createStarterRpgProfile } from './game/rpg/ProgressionSystem';
import { ACTIVE_SKILLS_CATALOG } from './game/rpg/SkillsCatalog';
import { buildDefaultSettings } from './game/services/SaveService';
import {
  FloatingCombatTextEvent,
  GamePhase,
  GameSettings,
  GLBCategory,
  MerchantId,
  MonsterSpeciesId,
  NpcSummary,
  PhotoModeSettings,
  PlayerCustomization,
  PlayerHudStats,
  PlayerRpgProfile,
  RpgAttributes,
} from './game/types';

const INITIAL_ATTRIBUTES: RpgAttributes = {
  maxHp: 135,
  maxMana: 65,
  strength: 14,
  defense: 14,
  agility: 9,
  intelligence: 8,
};

const INITIAL_STATS: PlayerHudStats = {
  hp: 135,
  maxHp: 135,
  mana: 65,
  maxMana: 65,
  stamina: 100,
  maxStamina: 100,
  level: 1,
  xp: 0,
  xpToNext: 145,
  coins: 180,
  skillPoints: 1,
  attributePoints: 2,
  specializationLabel: 'Sem especialização',
  attributes: INITIAL_ATTRIBUTES,
  skillCooldown: 0,
  skillMaxCooldown: 5.5,
  activeSkills: ACTIVE_SKILLS_CATALOG.map((s) => ({
    id: s.id,
    name: s.name,
    keyLabel: s.keyLabel,
    manaCost: s.manaCost,
    cooldown: 0,
    maxCooldown: s.baseCooldown,
    unlocked: s.id === 'rune_shockwave',
    level: s.id === 'rune_shockwave' ? 1 : 0,
  })),
  score: 0,
  bestScore: 0,
  combo: 0,
  comboTimer: 0,
  wave: 1,
  enemiesRemaining: 0,
  shrinesPurified: 0,
  totalShrines: 3,
  kills: 0,
  nearShrinePrompt: false,
  nearbyNpc: null,
  nearbyGatherNode: null,
  currentZone: ZONE_CATALOG.sanctuary,
  activeEventLabel: null,
  worldTimeLabel: 'Manhã · 10:30',
  isNight: false,
  playerPos: { x: 0, z: 0 },
  chunkCoord: { cx: 0, cz: 0 },
  discoveredZonesCount: 2,
  hpPotionsCount: 3,
  manaPotionsCount: 2,
  activeQuestsReady: 0,
  activeQuestsTotal: 1,
  completedQuestsTotal: 0,
  isPointerLocked: false,
  playerModelLabel: 'Guardião Solar',
  monsterOverrideLabel: null,
  importedPropsCount: 0,
  fps: 60,
  heapMb: null,
};

function detectTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('menu');
  const [stats, setStats] = useState<PlayerHudStats>(INITIAL_STATS);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchCapable, setIsTouchCapable] = useState(detectTouchCapability);

  const [customization, setCustomization] = useState<PlayerCustomization>(
    loadSavedCustomization,
  );
  const [rpgProfile, setRpgProfile] = useState<PlayerRpgProfile>(() =>
    createStarterRpgProfile('guardian'),
  );
  const [attributes, setAttributes] = useState<RpgAttributes>(INITIAL_ATTRIBUTES);
  const [hasCustomGLB, setHasCustomGLB] = useState(false);
  const [photoSettings, setPhotoSettings] = useState<PhotoModeSettings>(
    DEFAULT_PHOTO_SETTINGS,
  );
  const [toasts, setToasts] = useState<FloatingCombatTextEvent[]>([]);

  // Modal states
  const [isGlbModalOpen, setIsGlbModalOpen] = useState(false);
  const [isCharacterOpen, setIsCharacterOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);
  const [isSkillsOpen, setIsSkillsOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [activeMerchantId, setActiveMerchantId] = useState<MerchantId>('geral');
  const [isLobbySettingsOpen, setIsLobbySettingsOpen] = useState(false);
  const [activeNpc, setActiveNpc] = useState<NpcSummary | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() =>
    buildDefaultSettings(detectTouchCapability()),
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const onChange = () => setIsTouchCapable(detectTouchCapability());
    mq?.addEventListener?.('change', onChange);
    return () => mq?.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, {
      onPhaseChange: (nextPhase) => setPhase(nextPhase),
      onHudUpdate: (snapshot) => setStats(snapshot),
      onRpgUpdate: (nextProfile, nextAttrs) => {
        setRpgProfile(nextProfile);
        setAttributes(nextAttrs);
      },
      onFloatingToast: (evt) => {
        setToasts((prev) => [...prev.slice(-4), evt]);
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== evt.id));
        }, 3400);
      },
      onOpenNpcDialogue: (npc) => {
        setActiveNpc(npc);
      },
      onPhotoSettingsChange: (nextPhoto) => setPhotoSettings(nextPhoto),
      onContextLost: (lost) => setContextLost(lost),
    });

    engineRef.current = engine;
    setCustomization(engine.getCustomization());
    setSettings(engine.getSettings());
    const initRpg = engine.getRpgProfile();
    setRpgProfile(initRpg.profile);
    setAttributes(initRpg.attributes);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts: F9 Photo, I Inventory, L Quests, K Skills, M Map, 1/2 Potions
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.code === 'F9') {
        e.preventDefault();
        if (phase === 'playing' || phase === 'paused' || phase === 'menu') {
          engineRef.current?.enterPhotoMode();
        } else if (phase === 'photo') {
          engineRef.current?.exitPhotoMode();
        }
        return;
      }

      if (phase === 'playing') {
        if (e.code === 'KeyI') {
          e.preventDefault();
          engineRef.current?.input.exitPointerLock();
          setIsInventoryOpen((v) => !v);
          setIsQuestsOpen(false);
          setIsSkillsOpen(false);
          setIsMapOpen(false);
        } else if (e.code === 'KeyL') {
          e.preventDefault();
          engineRef.current?.input.exitPointerLock();
          setIsQuestsOpen((v) => !v);
          setIsInventoryOpen(false);
          setIsSkillsOpen(false);
          setIsMapOpen(false);
        } else if (e.code === 'KeyK') {
          e.preventDefault();
          engineRef.current?.input.exitPointerLock();
          setIsSkillsOpen((v) => !v);
          setIsInventoryOpen(false);
          setIsQuestsOpen(false);
          setIsMapOpen(false);
        } else if (e.code === 'KeyM') {
          e.preventDefault();
          engineRef.current?.input.exitPointerLock();
          setIsMapOpen((v) => !v);
          setIsInventoryOpen(false);
          setIsQuestsOpen(false);
          setIsSkillsOpen(false);
        } else if (e.code === 'Digit1') {
          if (!engineRef.current?.useItem('potion_hp_small')) {
            engineRef.current?.useItem('potion_hp_greater');
          }
        } else if (e.code === 'Digit2') {
          engineRef.current?.useItem('potion_mana_small');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase]);

  const closeAllModals = useCallback(() => {
    setIsGlbModalOpen(false);
    setIsCharacterOpen(false);
    setIsInventoryOpen(false);
    setIsQuestsOpen(false);
    setIsSkillsOpen(false);
    setIsMapOpen(false);
    setIsShopOpen(false);
    setIsLobbySettingsOpen(false);
    setActiveNpc(null);
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleUpdateCustomization = useCallback((next: PlayerCustomization) => {
    setCustomization(next);
    engineRef.current?.setCustomization(next, true);
  }, []);

  const handleEnterWorld = useCallback(
    (useSavedPosition = true) => {
      closeAllModals();
      engineRef.current?.startNewGame(useSavedPosition);
    },
    [closeAllModals],
  );

  const handleRespawn = useCallback(() => {
    closeAllModals();
    engineRef.current?.respawnAtVillage();
  }, [closeAllModals]);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleEnterPhotoMode = useCallback(() => {
    closeAllModals();
    engineRef.current?.enterPhotoMode();
  }, [closeAllModals]);

  const handleExitPhotoMode = useCallback(() => {
    engineRef.current?.exitPhotoMode();
  }, []);

  const handleReturnToLobby = useCallback(() => {
    closeAllModals();
    engineRef.current?.returnToLobby();
  }, [closeAllModals]);

  const handleToggleAudio = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, audioEnabled: !prev.audioEnabled };
      engineRef.current?.updateSettings(next);
      return next;
    });
  }, []);

  const handleOpenGLBModal = useCallback(() => {
    if (phase === 'playing') {
      engineRef.current?.pauseGame();
    }
    setIsGlbModalOpen(true);
  }, [phase]);

  const handleImportGLB = useCallback(
    async (file: File, category: GLBCategory, species?: MonsterSpeciesId) => {
      if (!engineRef.current) {
        throw new Error('Motor 3D ainda não inicializado.');
      }
      const res = await engineRef.current.importGLBFile(file, category, species);
      setHasCustomGLB(engineRef.current.hasCustomGLBPlayer());
      setCustomization(engineRef.current.getCustomization());
      return res;
    },
    [],
  );

  const handleRestorePlayer = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.restoreProceduralPlayer();
    setHasCustomGLB(engineRef.current.hasCustomGLBPlayer());
    setCustomization(engineRef.current.getCustomization());
  }, []);

  const handleUseHpPotion = useCallback(() => {
    if (!engineRef.current?.useItem('potion_hp_small')) {
      engineRef.current?.useItem('potion_hp_greater');
    }
  }, []);

  const handleUseManaPotion = useCallback(() => {
    engineRef.current?.useItem('potion_mana_small');
  }, []);

  const anyModalOpen =
    isGlbModalOpen ||
    isCharacterOpen ||
    isInventoryOpen ||
    isQuestsOpen ||
    isSkillsOpen ||
    isMapOpen ||
    isShopOpen ||
    isLobbySettingsOpen ||
    Boolean(activeNpc);

  const showMobileControls =
    phase === 'playing' &&
    !anyModalOpen &&
    (settings.controlMode === 'touch' ||
      (settings.controlMode === 'auto' && isTouchCapable));

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b101b]">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full touch-none-zone"
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Contexto WebGL Interrompido
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              A GPU suspendeu temporariamente a renderização. Aguarde a restauração ou
              recarregue a página.
            </p>
          </div>
        </div>
      )}

      {/* LOBBY PRINCIPAL MMORPG */}
      {phase === 'menu' && !anyModalOpen && (
        <LobbyOverlay
          customization={customization}
          rpgProfile={rpgProfile}
          stats={stats}
          isTouchDevice={isTouchCapable}
          onRotatePreview={(dx) => engineRef.current?.rotateLobbyPreview(dx)}
          onEnterWorld={() => handleEnterWorld(true)}
          onOpenCharacter={() => setIsCharacterOpen(true)}
          onOpenInventory={() => setIsInventoryOpen(true)}
          onOpenQuests={() => setIsQuestsOpen(true)}
          onOpenSkills={() => setIsSkillsOpen(true)}
          onOpenMap={() => setIsMapOpen(true)}
          onOpenShop={() => {
            setActiveMerchantId('geral');
            setIsShopOpen(true);
          }}
          onOpenSettings={() => setIsLobbySettingsOpen(true)}
          onEnterPhotoMode={handleEnterPhotoMode}
          onOpenGLBModal={handleOpenGLBModal}
        />
      )}

      {/* IN-WORLD MMORPG HUD */}
      {phase === 'playing' && (
        <GameHUD
          stats={stats}
          customization={customization}
          settings={settings}
          isTouchVisible={showMobileControls}
          toasts={toasts}
          onPause={handlePause}
          onEnterPhotoMode={handleEnterPhotoMode}
          onToggleAudio={handleToggleAudio}
          onOpenGLBModal={handleOpenGLBModal}
          onOpenInventory={() => {
            engineRef.current?.input.exitPointerLock();
            setIsInventoryOpen(true);
          }}
          onOpenQuests={() => {
            engineRef.current?.input.exitPointerLock();
            setIsQuestsOpen(true);
          }}
          onOpenSkills={() => {
            engineRef.current?.input.exitPointerLock();
            setIsSkillsOpen(true);
          }}
          onOpenMap={() => {
            engineRef.current?.input.exitPointerLock();
            setIsMapOpen(true);
          }}
          onUseHpPotion={handleUseHpPotion}
          onUseManaPotion={handleUseManaPotion}
          onTriggerSkillSlot={(skillId) =>
            engineRef.current?.input.triggerSkillSlot(skillId)
          }
          onInteract={() => engineRef.current?.interactWithNearestNpc()}
          onLockPointer={() => engineRef.current?.input.requestPointerLock()}
        />
      )}

      {phase === 'photo' && (
        <PhotoModeOverlay
          settings={photoSettings}
          onUpdateSettings={(next) => engineRef.current?.updatePhotoSettings(next)}
          onFocusHero={() => engineRef.current?.focusPhotoOnHero()}
          onCapture={() => engineRef.current?.captureScreenshot() ?? ''}
          onExit={handleExitPhotoMode}
        />
      )}

      {showMobileControls && (
        <MobileControls
          input={engineRef.current?.input ?? null}
          buttonScale={settings.mobileButtonScale}
          activeSkills={stats.activeSkills}
          nearShrinePrompt={stats.nearShrinePrompt}
          nearbyNpc={stats.nearbyNpc}
          nearbyGatherNode={stats.nearbyGatherNode}
          hpPotionsCount={stats.hpPotionsCount}
          manaPotionsCount={stats.manaPotionsCount}
          onUseHpPotion={handleUseHpPotion}
          onUseManaPotion={handleUseManaPotion}
          onInteractWorld={() => engineRef.current?.interactWithNearestNpc()}
        />
      )}

      <TitleOverlay
        phase={phase}
        stats={stats}
        customization={customization}
        onRespawn={handleRespawn}
        onRestart={() => handleEnterWorld(false)}
        onReturnToLobby={handleReturnToLobby}
      />

      {/* PAUSE OR LOBBY SETTINGS MODAL */}
      {(phase === 'paused' || (phase === 'menu' && isLobbySettingsOpen)) &&
        !isGlbModalOpen && (
          <PauseModal
            isLobbySettings={phase === 'menu'}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResume={
              phase === 'menu' ? () => setIsLobbySettingsOpen(false) : handleResume
            }
            onRestart={() => handleEnterWorld(false)}
            onReturnToLobby={handleReturnToLobby}
            onEnterPhotoMode={handleEnterPhotoMode}
            onOpenGLBModal={handleOpenGLBModal}
            onResetSave={() => {
              engineRef.current?.resetAllSave().then(() => {
                if (engineRef.current) {
                  setCustomization(engineRef.current.getCustomization());
                  setSettings(engineRef.current.getSettings());
                }
              });
            }}
          />
        )}

      {/* CHARACTER CREATOR MODAL */}
      <CharacterCreatorModal
        isOpen={isCharacterOpen}
        customization={customization}
        hasCustomGLB={hasCustomGLB}
        onUpdate={handleUpdateCustomization}
        onRotatePreview={(dx) => engineRef.current?.rotateLobbyPreview(dx)}
        onOpenGLBModal={() => {
          setIsCharacterOpen(false);
          handleOpenGLBModal();
        }}
        onClose={() => setIsCharacterOpen(false)}
      />

      {/* 24-SLOT GRID INVENTORY & EQUIPMENT MODAL */}
      <InventoryModal
        isOpen={isInventoryOpen}
        profile={rpgProfile}
        attributes={attributes}
        onEquipItem={(itemId) =>
          engineRef.current?.equipItem(itemId) ?? {
            ok: false,
            reason: 'Motor não pronto.',
          }
        }
        onUnequipSlot={(slot) => engineRef.current?.unequipSlot(slot)}
        onUseItem={(itemId) => engineRef.current?.useItem(itemId)}
        onSellItem={(instanceId) => engineRef.current?.sellItem(instanceId, 'geral')}
        onSplitStack={(instanceId) => engineRef.current?.splitInventoryStack(instanceId)}
        onMoveSlot={(fromSlot, toSlot) =>
          engineRef.current?.moveInventorySlot(fromSlot, toSlot)
        }
        onDiscardItem={(instanceId) =>
          engineRef.current?.discardInventoryItem(instanceId)
        }
        onClose={() => setIsInventoryOpen(false)}
      />

      {/* SKILLS, ATTRIBUTES & CLASS SPECIALIZATION MODAL */}
      <SkillsModal
        isOpen={isSkillsOpen}
        avatarId={customization.avatarId}
        profile={rpgProfile}
        attributes={attributes}
        onAllocateAttribute={(key) => engineRef.current?.allocateAttribute(key)}
        onUpgradeSkill={(skillId) => engineRef.current?.upgradeSkill(skillId)}
        onSelectSpecialization={(specId) =>
          engineRef.current?.selectSpecialization(specId)
        }
        onClose={() => setIsSkillsOpen(false)}
      />

      {/* INTERACTIVE OPEN-WORLD MAP MODAL */}
      <WorldMapModal
        isOpen={isMapOpen}
        playerPos={stats.playerPos}
        chunkCoord={stats.chunkCoord}
        currentZoneId={stats.currentZone.id}
        profile={rpgProfile}
        onClose={() => setIsMapOpen(false)}
      />

      {/* QUEST JOURNAL MODAL */}
      <QuestModal
        isOpen={isQuestsOpen}
        profile={rpgProfile}
        onAcceptQuest={(qId) => engineRef.current?.acceptQuest(qId)}
        onClaimReward={(qId) => engineRef.current?.claimQuestReward(qId)}
        onClose={() => setIsQuestsOpen(false)}
      />

      {/* 6 SPECIALIZED MERCHANTS SHOP MODAL */}
      <ShopModal
        isOpen={isShopOpen}
        merchantId={activeMerchantId}
        profile={rpgProfile}
        onSelectMerchant={(id) => setActiveMerchantId(id)}
        onBuyItem={(itemId, mId) =>
          engineRef.current?.buyItem(itemId, mId) ?? {
            ok: false,
            reason: 'Motor não pronto.',
          }
        }
        onSellItem={(instanceId, mId) =>
          engineRef.current?.sellItem(instanceId, mId)
        }
        onClose={() => setIsShopOpen(false)}
      />

      {/* NPC DIALOGUE MODAL */}
      <NpcDialogueModal
        npc={activeNpc}
        profile={rpgProfile}
        onAcceptQuest={(qId) => engineRef.current?.acceptQuest(qId)}
        onClaimReward={(qId) => engineRef.current?.claimQuestReward(qId)}
        onOpenShop={(mId) => {
          setActiveMerchantId(mId);
          setIsShopOpen(true);
        }}
        onClose={() => setActiveNpc(null)}
      />

      <GLBImporterModal
        isOpen={isGlbModalOpen}
        playerModelLabel={stats.playerModelLabel}
        monsterOverrideLabel={stats.monsterOverrideLabel}
        importedPropsCount={stats.importedPropsCount}
        onClose={() => setIsGlbModalOpen(false)}
        onImportFile={handleImportGLB}
        onRestorePlayer={handleRestorePlayer}
        onRestoreMonsters={() => engineRef.current?.restoreProceduralMonsters()}
      />
    </div>
  );
}
