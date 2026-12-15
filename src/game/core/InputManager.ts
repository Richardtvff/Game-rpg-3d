import { ActiveSkillId, InputState } from '../types';

export class InputManager {
  private keys = new Set<string>();
  private canvas: HTMLCanvasElement | null = null;

  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private zoomDelta = 0;

  private jumpQueued = false;
  private attackQueued = false;
  private dodgeQueued = false;
  private skillQueued = false;
  private skillSlotQueued: ActiveSkillId | null = null;
  private interactQueued = false;

  // Virtual joystick state (from mobile touch HUD)
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualSprint = false;

  // Pointer drag tracking (fallback when Pointer Lock isn't active)
  private isDraggingMouse = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragDistance = 0;
  private pointerDownTime = 0;

  // Multi-touch camera drag tracking (right side of screen)
  private activeCameraTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;

  public isPointerLocked = false;
  public sensitivity = 1.0;
  public invertY = false;

  private onPauseCallback: (() => void) | null = null;
  private onPointerLockChangeCallback: ((locked: boolean) => void) | null = null;
  private isPlayingCheck: (() => boolean) | null = null;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    this.handleWheel = this.handleWheel.bind(this);
    this.handleContextMenu = this.handleContextMenu.bind(this);
    this.handlePointerLockChange = this.handlePointerLockChange.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchMove = this.handleTouchMove.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
  }

  public attach(
    canvas: HTMLCanvasElement,
    options: {
      onPause: () => void;
      onPointerLockChange: (locked: boolean) => void;
      isPlaying: () => boolean;
    },
  ) {
    this.canvas = canvas;
    this.onPauseCallback = options.onPause;
    this.onPointerLockChangeCallback = options.onPointerLockChange;
    this.isPlayingCheck = options.isPlaying;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.handleContextMenu);

    canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.handleTouchEnd);
    canvas.addEventListener('touchcancel', this.handleTouchEnd);
  }

  public requestPointerLock() {
    if (!this.canvas) return;
    try {
      if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
        const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Pointer lock may be blocked in some embeds; drag-to-look remains active
          });
        }
      }
    } catch {
      // Ignore gracefully
    }
  }

  public exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerPointerLock?.();
      document.exitPointerLock?.();
    }
  }

  private handlePointerLockChange() {
    this.isPointerLocked = document.pointerLockElement === this.canvas;
    this.onPointerLockChangeCallback?.(this.isPointerLocked);
  }

  private handleBlur() {
    this.keys.clear();
    this.isDraggingMouse = false;
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
  }

  private handleKeyDown(e: KeyboardEvent) {
    // Ignore typing inside modal inputs
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.isPlayingCheck?.()) {
        this.onPauseCallback?.();
      }
      return;
    }

    if (!this.isPlayingCheck?.()) return;

    if (!this.keys.has(e.code)) {
      if (e.code === 'Space') {
        e.preventDefault();
        this.jumpQueued = true;
      }
      if (e.code === 'KeyJ' || e.code === 'KeyF') {
        this.attackQueued = true;
      }
      if (e.code === 'KeyQ' || e.code === 'ControlLeft') {
        this.dodgeQueued = true;
      }
      if (e.code === 'Digit3') {
        this.skillQueued = true;
        this.skillSlotQueued = 'rune_shockwave';
      }
      if (e.code === 'Digit4') {
        this.skillSlotQueued = 'meteor_slash';
      }
      if (e.code === 'KeyR') {
        this.skillSlotQueued = 'solar_aegis';
      }
      if (e.code === 'KeyT') {
        this.skillSlotQueued = 'arcane_blink';
      }
      if (e.code === 'KeyE') {
        this.interactQueued = true;
      }
    }

    this.keys.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent) {
    if (!this.isPlayingCheck?.()) return;

    if (this.isPointerLocked) {
      if (e.button === 0) this.attackQueued = true;
      if (e.button === 2) this.dodgeQueued = true;
      return;
    }

    this.isDraggingMouse = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragDistance = 0;
    this.pointerDownTime = performance.now();

    if (e.button === 2) {
      this.dodgeQueued = true;
    }
  }

  private handleMouseMove(e: MouseEvent) {
    if (!this.isPlayingCheck?.()) return;

    const sens = 0.0028 * this.sensitivity;
    const ySign = this.invertY ? -1 : 1;

    if (this.isPointerLocked) {
      this.lookDeltaX += e.movementX * sens;
      this.lookDeltaY += e.movementY * sens * ySign;
      return;
    }

    if (this.isDraggingMouse) {
      this.dragDistance += Math.hypot(e.movementX, e.movementY);
      this.lookDeltaX += e.movementX * sens * 1.25;
      this.lookDeltaY += e.movementY * sens * 1.25 * ySign;
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (!this.isDraggingMouse) return;
    this.isDraggingMouse = false;

    if (!this.isPlayingCheck?.()) return;

    const elapsed = performance.now() - this.pointerDownTime;
    if (e.button === 0 && this.dragDistance < 8 && elapsed < 260) {
      this.attackQueued = true;
    }
  }

  private handleWheel(e: WheelEvent) {
    if (!this.isPlayingCheck?.()) return;
    e.preventDefault();
    this.zoomDelta += e.deltaY * 0.004;
  }

  private handleContextMenu(e: MouseEvent) {
    e.preventDefault();
  }

  private handleTouchStart(e: TouchEvent) {
    if (!this.isPlayingCheck?.()) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (this.activeCameraTouchId === null) {
        this.activeCameraTouchId = t.identifier;
        this.lastTouchX = t.clientX;
        this.lastTouchY = t.clientY;
      }
    }
  }

  private handleTouchMove(e: TouchEvent) {
    if (!this.isPlayingCheck?.()) return;
    if (this.activeCameraTouchId === null) return;

    const ySign = this.invertY ? -1 : 1;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.activeCameraTouchId) {
        e.preventDefault();
        const dx = t.clientX - this.lastTouchX;
        const dy = t.clientY - this.lastTouchY;
        this.lastTouchX = t.clientX;
        this.lastTouchY = t.clientY;
        const touchSens = 0.0052 * this.sensitivity;
        this.lookDeltaX += dx * touchSens;
        this.lookDeltaY += dy * touchSens * ySign;
      }
    }
  }

  private handleTouchEnd(e: TouchEvent) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.activeCameraTouchId) {
        this.activeCameraTouchId = null;
      }
    }
  }

  // Virtual Mobile Control API
  public setVirtualMove(x: number, y: number) {
    this.virtualMoveX = Math.max(-1, Math.min(1, x));
    this.virtualMoveY = Math.max(-1, Math.min(1, y));
    this.virtualSprint = Math.hypot(x, y) > 0.88;
  }

  public triggerAttack() {
    this.attackQueued = true;
  }

  public triggerJump() {
    this.jumpQueued = true;
  }

  public triggerDodge() {
    this.dodgeQueued = true;
  }

  public triggerSkill() {
    this.skillQueued = true;
    this.skillSlotQueued = 'rune_shockwave';
  }

  public triggerSkillSlot(skillId: ActiveSkillId) {
    this.skillSlotQueued = skillId;
  }

  public triggerInteract() {
    this.interactQueued = true;
  }

  public addTouchLook(dx: number, dy: number) {
    const touchSens = 0.0052 * this.sensitivity;
    const ySign = this.invertY ? -1 : 1;
    this.lookDeltaX += dx * touchSens;
    this.lookDeltaY += dy * touchSens * ySign;
  }

  public consumeState(): InputState {
    let kbX = 0;
    let kbY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY -= 1;

    let moveX = kbX + this.virtualMoveX;
    let moveY = kbY + this.virtualMoveY;
    const len = Math.hypot(moveX, moveY);
    if (len > 1) {
      moveX /= len;
      moveY /= len;
    }

    const state: InputState = {
      moveX,
      moveY,
      lookDeltaX: this.lookDeltaX,
      lookDeltaY: this.lookDeltaY,
      zoomDelta: this.zoomDelta,
      sprint:
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.virtualSprint,
      jumpPressed: this.jumpQueued,
      attackPressed: this.attackQueued,
      dodgePressed: this.dodgeQueued,
      skillPressed: this.skillQueued,
      skillSlotPressed: this.skillSlotQueued,
      interactPressed: this.interactQueued,
    };

    // Reset per-frame deltas & edge triggers
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;
    this.jumpQueued = false;
    this.attackQueued = false;
    this.dodgeQueued = false;
    this.skillQueued = false;
    this.skillSlotQueued = null;
    this.interactQueued = false;

    return state;
  }

  public dispose() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);

    if (this.canvas) {
      this.canvas.removeEventListener('mousedown', this.handleMouseDown);
      this.canvas.removeEventListener('wheel', this.handleWheel);
      this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
      this.canvas.removeEventListener('touchstart', this.handleTouchStart);
      this.canvas.removeEventListener('touchmove', this.handleTouchMove);
      this.canvas.removeEventListener('touchend', this.handleTouchEnd);
      this.canvas.removeEventListener('touchcancel', this.handleTouchEnd);
    }
    this.exitPointerLock();
  }
}

declare global {
  interface Document {
    exitPointerPointerLock?: () => void;
  }
}
