import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Flame,
  FlaskConical,
  MessageCircle,
  Pickaxe,
  Shield,
  Sparkles,
  Sword,
} from 'lucide-react';
import { InputManager } from '../game/core/InputManager';
import {
  ActiveSkillHudInfo,
  ActiveSkillId,
  GatherNodeSummary,
  NpcSummary,
} from '../game/types';

interface MobileControlsProps {
  input: InputManager | null;
  buttonScale: number;
  activeSkills: ActiveSkillHudInfo[];
  nearShrinePrompt: boolean;
  nearbyNpc: NpcSummary | null;
  nearbyGatherNode: GatherNodeSummary | null;
  hpPotionsCount: number;
  manaPotionsCount: number;
  onUseHpPotion: () => void;
  onUseManaPotion: () => void;
  onInteractWorld: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  input,
  buttonScale,
  activeSkills,
  nearShrinePrompt,
  nearbyNpc,
  nearbyGatherNode,
  hpPotionsCount,
  manaPotionsCount,
  onUseHpPotion,
  onUseManaPotion,
  onInteractWorld,
}) => {
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const joyPointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const maxRadius = 42;
  const clampedScale = Math.max(0.8, Math.min(1.3, buttonScale || 1.0));

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el || !input) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    input.setVirtualMove(dx / maxRadius, -dy / maxRadius);
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoyActive(true);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    input?.setVirtualMove(0, 0);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current || !input) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    input.addTouchLook(dx, dy);
  };

  const handleLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerId.current) return;
    lookPointerId.current = null;
  };

  const unlockedSkills = activeSkills.filter((s) => s.unlocked);
  const primarySkill =
    unlockedSkills[0] ?? activeSkills[0] ?? { id: 'rune_shockwave' as ActiveSkillId, cooldown: 0, name: 'Runa', unlocked: true };
  const extraSkills = unlockedSkills.slice(1);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-between safe-area-hud sm:p-6">
      {/* Right-half camera touch drag surface */}
      <div
        className="pointer-events-auto fixed top-16 right-0 bottom-0 left-[42%] touch-none-zone"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
        aria-label="Área de rotação da câmera"
      />

      {/* Left Side: Quick Potions + Virtual Joystick */}
      <div
        className="pointer-events-none relative z-10 flex flex-col items-start gap-3"
        style={{
          transform: `scale(${clampedScale})`,
          transformOrigin: 'bottom left',
        }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={hpPotionsCount <= 0}
            onPointerDown={(e) => {
              e.stopPropagation();
              onUseHpPotion();
            }}
            className="pointer-events-auto flex h-10 items-center gap-1 rounded-full border border-emerald-400/60 bg-slate-900/80 px-3 text-xs font-bold text-emerald-300 active:scale-95 disabled:opacity-40 touch-none-zone"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span className="font-mono-num">HP x{hpPotionsCount}</span>
          </button>

          <button
            type="button"
            disabled={manaPotionsCount <= 0}
            onPointerDown={(e) => {
              e.stopPropagation();
              onUseManaPotion();
            }}
            className="pointer-events-auto flex h-10 items-center gap-1 rounded-full border border-sky-400/60 bg-slate-900/80 px-3 text-xs font-bold text-sky-300 active:scale-95 disabled:opacity-40 touch-none-zone"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span className="font-mono-num">MP x{manaPotionsCount}</span>
          </button>
        </div>

        <div
          ref={joyBaseRef}
          onPointerDown={handleJoyPointerDown}
          onPointerMove={handleJoyPointerMove}
          onPointerUp={handleJoyPointerEnd}
          onPointerCancel={handleJoyPointerEnd}
          className={`pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border touch-none-zone transition-colors ${
            joyActive
              ? 'border-sky-400/70 bg-slate-900/65'
              : 'border-white/20 bg-slate-900/45'
          }`}
          aria-label="Direcional analógico virtual"
        >
          <div className="h-14 w-14 rounded-full border border-white/10 bg-white/5" />
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`absolute h-12 w-12 rounded-full border shadow-lg transition-transform duration-75 ${
              joyActive
                ? 'border-sky-300 bg-sky-500/80'
                : 'border-white/30 bg-slate-200/40'
            }`}
          />
        </div>
      </div>

      {/* Right Thumb Action Buttons */}
      <div
        className="pointer-events-none relative z-10 flex flex-col items-end gap-2.5"
        style={{
          transform: `scale(${clampedScale})`,
          transformOrigin: 'bottom right',
        }}
      >
        {nearbyNpc && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteractWorld();
            }}
            className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl border border-sky-400/80 bg-sky-500/95 px-3.5 text-xs sm:text-sm font-bold text-slate-950 shadow-lg active:scale-95 touch-none-zone"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Falar: {nearbyNpc.name}</span>
          </button>
        )}

        {!nearbyNpc && nearbyGatherNode && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteractWorld();
            }}
            className={`pointer-events-auto flex h-11 items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold text-slate-950 shadow-lg active:scale-95 touch-none-zone ${
              nearbyGatherNode.isChest
                ? 'border-amber-300 bg-amber-400/95'
                : 'border-emerald-400/80 bg-emerald-500/95'
            }`}
          >
            <Pickaxe className="h-4 w-4" />
            <span>
              {nearbyGatherNode.isChest ? 'Abrir' : 'Coletar'}: {nearbyGatherNode.label}
            </span>
          </button>
        )}

        {!nearbyNpc && !nearbyGatherNode && nearShrinePrompt && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteractWorld();
            }}
            className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl border border-amber-400/70 bg-amber-500/90 px-3.5 text-xs sm:text-sm font-semibold text-slate-950 shadow-lg active:scale-95 touch-none-zone"
          >
            <Flame className="h-4 w-4" />
            <span>Purificar Santuário</span>
          </button>
        )}

        {/* Secondary Unlocked Skills Strip */}
        {extraSkills.length > 0 && (
          <div className="flex items-center gap-1.5">
            {extraSkills.map((sk) => {
              const ready = sk.cooldown <= 0;
              return (
                <button
                  key={sk.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    input?.triggerSkillSlot(sk.id);
                  }}
                  className={`pointer-events-auto flex h-10 px-2.5 items-center justify-center rounded-full border text-[10px] font-bold shadow active:scale-95 touch-none-zone ${
                    ready
                      ? 'border-sky-400/70 bg-slate-900/85 text-sky-300'
                      : 'border-white/15 bg-slate-900/70 text-slate-500'
                  }`}
                >
                  {ready ? sk.name.split(' ')[0] : `${sk.cooldown.toFixed(0)}s`}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              input?.triggerSkillSlot(primarySkill.id);
            }}
            className={`pointer-events-auto flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border text-xs font-semibold shadow-md active:scale-95 touch-none-zone ${
              primarySkill.cooldown <= 0
                ? 'border-sky-400/70 bg-sky-500/80 text-white'
                : 'border-white/15 bg-slate-900/75 text-slate-400'
            }`}
            aria-label="Habilidade Rúnica"
          >
            <Sparkles className="h-5 w-5" />
            <span className="font-mono-num text-[10px] leading-none mt-0.5">
              {primarySkill.cooldown <= 0
                ? 'Runa'
                : `${primarySkill.cooldown.toFixed(0)}s`}
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              input?.triggerJump();
            }}
            className="pointer-events-auto flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border border-white/25 bg-slate-900/70 text-slate-100 shadow-md active:scale-95 touch-none-zone"
            aria-label="Pular"
          >
            <ArrowUp className="h-5 w-5" />
            <span className="text-[10px] leading-none mt-0.5">Pular</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              input?.triggerDodge();
            }}
            className="pointer-events-auto flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border border-emerald-400/50 bg-slate-900/75 text-emerald-300 shadow-md active:scale-95 touch-none-zone"
            aria-label="Esquivar"
          >
            <Shield className="h-5 w-5" />
            <span className="text-[10px] leading-none mt-0.5">Esquiva</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              input?.triggerAttack();
            }}
            className="pointer-events-auto flex h-16 w-16 sm:h-18 sm:w-18 flex-col items-center justify-center rounded-full border-2 border-amber-300/80 bg-amber-500/85 text-slate-950 font-bold shadow-lg active:scale-95 touch-none-zone"
            aria-label="Atacar"
          >
            <Sword className="h-6 w-6" />
            <span className="text-[11px] leading-none mt-0.5">Atacar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
