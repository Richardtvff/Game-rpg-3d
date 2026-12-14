import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GLBImporterModal } from './components/GLBImporterModal';
import { MobileControls } from './components/MobileControls';
import { PauseModal } from './components/PauseModal';
import { TitleOverlay } from './components/TitleOverlay';
import { GameEngine } from './game/GameEngine';
import {
  EnemyArchetype,
  GamePhase,
  GameSettings,
  GLBCategory,
  PlayerHudStats,
} from './game/types';

const INITIAL_STATS: PlayerHudStats = {
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  skillCooldown: 0,
  skillMaxCooldown: 5.5,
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
  nearPortalPrompt: false,
  nearNpcPrompt: false,
  missionText: 'Torre · Derrote o Guardião',
  isPointerLocked: false,
  playerModelLabel: 'Guardião Procedural',
  monsterOverrideLabel: null,
  importedPropsCount: 0,
  fps: 60,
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
  const [isGlbModalOpen, setIsGlbModalOpen] = useState(false);
  const [isTouchCapable, setIsTouchCapable] = useState(detectTouchCapability);
  const [profileName, setProfileName] = useState(() => localStorage.getItem('aetheria_player_nick') || 'Aventureiro');

  const [settings, setSettings] = useState<GameSettings>(() => ({
    controlMode: 'auto',
    audioEnabled: true,
    quality: detectTouchCapability() ? 'balanced' : 'high',
    cameraSensitivity: 1.0,
  }));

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
      onContextLost: (lost) => setContextLost(lost),
    });

    engineRef.current = engine;
    engine.updateSettings(settings);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Initialize WebGL scene exactly once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleProfileNameChange = useCallback((value: string) => {
    const clean = value.slice(0, 18);
    setProfileName(clean);
    localStorage.setItem('aetheria_player_nick', clean);
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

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
    async (file: File, category: GLBCategory, archetype?: EnemyArchetype) => {
      if (!engineRef.current) {
        throw new Error('Motor 3D ainda não inicializado.');
      }
      return engineRef.current.importGLBFile(file, category, archetype);
    },
    [],
  );

  const showMobileControls =
    phase === 'playing' &&
    !isGlbModalOpen &&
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

      {phase === 'playing' && (
        <GameHUD
          stats={stats}
          audioEnabled={settings.audioEnabled}
          isTouchVisible={showMobileControls}
          onPause={handlePause}
          onToggleAudio={handleToggleAudio}
          onOpenGLBModal={handleOpenGLBModal}
          onLockPointer={() => engineRef.current?.input.requestPointerLock()}
        />
      )}

      {showMobileControls && (
        <MobileControls
          input={engineRef.current?.input ?? null}
          skillCooldown={stats.skillCooldown}
          nearShrinePrompt={stats.nearShrinePrompt || stats.nearPortalPrompt || stats.nearNpcPrompt}
          interactLabel={stats.nearPortalPrompt ? 'Entrar na cidade' : stats.nearNpcPrompt ? 'Conversar' : 'Purificar Santuário'}
        />
      )}

      <TitleOverlay
        phase={phase}
        stats={stats}
        isTouchDevice={isTouchCapable}
        onStart={handleStart}
        onOpenGLBModal={handleOpenGLBModal}
        profileName={profileName}
        onProfileNameChange={handleProfileNameChange}
      />

      {phase === 'paused' && !isGlbModalOpen && (
        <PauseModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResume={handleResume}
          onRestart={handleStart}
          onOpenGLBModal={handleOpenGLBModal}
        />
      )}

      <GLBImporterModal
        isOpen={isGlbModalOpen}
        playerModelLabel={stats.playerModelLabel}
        monsterOverrideLabel={stats.monsterOverrideLabel}
        importedPropsCount={stats.importedPropsCount}
        onClose={() => setIsGlbModalOpen(false)}
        onImportFile={handleImportGLB}
        onRestorePlayer={() => engineRef.current?.restoreProceduralPlayer()}
        onRestoreMonsters={() => engineRef.current?.restoreProceduralMonsters()}
      />
    </div>
  );
}
