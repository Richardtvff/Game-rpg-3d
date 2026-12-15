import * as THREE from 'three';
import { getMonsterDefinition } from '../rpg/MonsterCatalog';
import { GatherNodeType, MonsterSpeciesId } from '../types';

export type SurfaceType = 'stone' | 'grass';
export type RoarKind = 'spawn' | 'telegraph' | 'death';

const _forward = new THREE.Vector3();
const _up = new THREE.Vector3();

/**
 * Zero-404 Web Audio API Procedural & 3D Spatial Sound Engine.
 * Synthesizes surface-aware footsteps, sword combos/impacts, archetype monster roars,
 * and layered arcane magic effects routed through HRTF 3D panners, master compression,
 * and a procedural stone-valley convolution reverb bus.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbBus: GainNode | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;

  public enabled = true;
  private _masterVolume = 0.85;

  public get masterVolume(): number {
    return this._masterVolume;
  }

  public set masterVolume(value: number) {
    this._masterVolume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      const target = this.enabled ? this._masterVolume : 0;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.025);
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      const target = enabled ? this._masterVolume : 0;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.025);
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.buildMasterGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildMasterGraph(ctx: AudioContext) {
    // Master Gain -> Dynamics Compressor -> Destination
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    this.compressor.knee.setValueAtTime(18, ctx.currentTime);
    this.compressor.ratio.setValueAtTime(4.5, ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.004, ctx.currentTime);
    this.compressor.release.setValueAtTime(0.18, ctx.currentTime);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(
      this.enabled ? this._masterVolume : 0,
      ctx.currentTime,
    );
    this.masterGain.connect(this.compressor);
    this.compressor.connect(ctx.destination);

    // Precompute reusable 2-second White & Brown noise buffers
    const length = Math.floor(ctx.sampleRate * 2.0);
    this.whiteNoiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    this.brownNoiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const whiteData = this.whiteNoiseBuffer.getChannelData(0);
    const brownData = this.brownNoiseBuffer.getChannelData(0);
    let lastBrown = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      whiteData[i] = w;
      lastBrown = (lastBrown + 0.03 * w) / 1.03;
      brownData[i] = Math.max(-1, Math.min(1, lastBrown * 3.4));
    }

    // Procedural Highland Valley Impulse Response for subtle spatial tail
    const irSeconds = 1.15;
    const irLen = Math.floor(ctx.sampleRate * irSeconds);
    const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const chData = irBuf.getChannelData(ch);
      for (let i = 0; i < irLen; i++) {
        const t = i / irLen;
        const decay = Math.pow(1 - t, 2.8);
        chData[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = irBuf;

    this.reverbBus = ctx.createGain();
    this.reverbBus.gain.setValueAtTime(0.28, ctx.currentTime);
    this.reverbNode.connect(this.reverbBus);
    this.reverbBus.connect(this.masterGain);
  }

  public unlock() {
    this.ensureContext();
  }

  /**
   * Synchronizes the Web Audio 3D AudioListener with the active Three.js camera.
   */
  public updateListener(camera: THREE.Camera) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const listener = this.ctx.listener;
    const now = this.ctx.currentTime;

    camera.getWorldPosition(_up); // temp use _up for world pos
    const pos = _up;
    camera.getWorldDirection(_forward);
    const camUp = camera.up;

    if ('positionX' in listener && listener.positionX) {
      listener.positionX.setTargetAtTime(pos.x, now, 0.015);
      listener.positionY.setTargetAtTime(pos.y, now, 0.015);
      listener.positionZ.setTargetAtTime(pos.z, now, 0.015);

      listener.forwardX.setTargetAtTime(_forward.x, now, 0.015);
      listener.forwardY.setTargetAtTime(_forward.y, now, 0.015);
      listener.forwardZ.setTargetAtTime(_forward.z, now, 0.015);

      listener.upX.setTargetAtTime(camUp.x, now, 0.015);
      listener.upY.setTargetAtTime(camUp.y, now, 0.015);
      listener.upZ.setTargetAtTime(camUp.z, now, 0.015);
    } else if (typeof (listener as unknown as { setPosition?: (...args: number[]) => void }).setPosition === 'function') {
      const legacy = listener as unknown as {
        setPosition: (x: number, y: number, z: number) => void;
        setOrientation: (fx: number, fy: number, fz: number, ux: number, uy: number, uz: number) => void;
      };
      legacy.setPosition(pos.x, pos.y, pos.z);
      legacy.setOrientation(_forward.x, _forward.y, _forward.z, camUp.x, camUp.y, camUp.z);
    }
  }

  /**
   * Creates an audio destination bus optionally routed through a 3D HRTF PannerNode
   * plus a configurable send into the valley reverb bus.
   */
  private createOutputBus(
    worldPos?: THREE.Vector3,
    options?: {
      reverbSend?: number;
      refDistance?: number;
      maxDistance?: number;
      rolloff?: number;
    },
  ): GainNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;

    const bus = ctx.createGain();
    const reverbAmount = options?.reverbSend ?? 0.14;

    if (worldPos) {
      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = options?.refDistance ?? 4.5;
      panner.maxDistance = options?.maxDistance ?? 62;
      panner.rolloffFactor = options?.rolloff ?? 1.15;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 360;

      if ('positionX' in panner && panner.positionX) {
        panner.positionX.setValueAtTime(worldPos.x, ctx.currentTime);
        panner.positionY.setValueAtTime(worldPos.y, ctx.currentTime);
        panner.positionZ.setValueAtTime(worldPos.z, ctx.currentTime);
      } else {
        panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
      }

      bus.connect(panner);
      panner.connect(this.masterGain);
      if (this.reverbNode && reverbAmount > 0) {
        const send = ctx.createGain();
        send.gain.setValueAtTime(reverbAmount, ctx.currentTime);
        panner.connect(send);
        send.connect(this.reverbNode);
      }
    } else {
      bus.connect(this.masterGain);
      if (this.reverbNode && reverbAmount > 0) {
        const send = ctx.createGain();
        send.gain.setValueAtTime(reverbAmount, ctx.currentTime);
        bus.connect(send);
        send.connect(this.reverbNode);
      }
    }

    return bus;
  }

  private createNoiseSource(
    ctx: AudioContext,
    type: 'white' | 'brown',
    duration: number,
    offset = Math.random() * 0.8,
  ): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = type === 'brown' ? this.brownNoiseBuffer : this.whiteNoiseBuffer;
    src.loop = true;
    src.start(ctx.currentTime, offset);
    src.stop(ctx.currentTime + duration);
    return src;
  }

  // =========================================================================
  // 1. PROCEDURAL FOOTSTEPS (SURFACE-AWARE + SPATIAL MONSTER STOMPS)
  // =========================================================================

  public playFootstep(
    surface: SurfaceType,
    isSprintOrLand = false,
    worldPos?: THREE.Vector3,
    isLanding = false,
  ) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: surface === 'stone' ? 0.2 : 0.06,
      refDistance: 3.5,
      maxDistance: 35,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const pitchJitter = 0.88 + Math.random() * 0.24;
    const volBoost = isLanding ? 1.55 : isSprintOrLand ? 1.2 : 0.9;

    // Low foot thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = surface === 'stone' ? 'triangle' : 'sine';
    const startF = (surface === 'stone' ? 145 : 95) * pitchJitter;
    thud.frequency.setValueAtTime(startF, now);
    thud.frequency.exponentialRampToValueAtTime(34, now + (isLanding ? 0.11 : 0.065));

    thudGain.gain.setValueAtTime(0.085 * volBoost, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + (isLanding ? 0.12 : 0.075));
    thud.connect(thudGain);
    thudGain.connect(bus);
    thud.start(now);
    thud.stop(now + 0.13);

    // Surface texture crunch / stone tap
    const dur = isLanding ? 0.12 : surface === 'stone' ? 0.055 : 0.085;
    const noise = this.createNoiseSource(ctx, surface === 'stone' ? 'white' : 'brown', dur + 0.02);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      (surface === 'stone' ? 1250 : 480) * pitchJitter,
      now,
    );
    filter.Q.setValueAtTime(surface === 'stone' ? 2.4 : 1.1, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(
      (surface === 'stone' ? 0.09 : 0.11) * volBoost,
      now,
    );
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(bus);
  }

  public playMonsterStep(species: MonsterSpeciesId, worldPos: THREE.Vector3) {
    const profile = getMonsterDefinition(species).soundProfile;
    if (profile === 'sentinel') return;

    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: profile === 'golem' ? 0.22 : 0.08,
      refDistance: 5.5,
      maxDistance: 52,
      rolloff: 1.25,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const jitter = 0.9 + Math.random() * 0.2;

    if (profile === 'slime') {
      // Squishy wet gelatinous hop/splat
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(340 * jitter, now + 0.055);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    const isGolem = profile === 'golem' || profile === 'dragon';
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((isGolem ? 68 : 115) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(isGolem ? 24 : 42, now + (isGolem ? 0.2 : 0.08));

    gain.gain.setValueAtTime(isGolem ? 0.22 : 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGolem ? 0.22 : 0.09));
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.24);

    const crunchDur = isGolem ? 0.16 : 0.07;
    const noise = this.createNoiseSource(ctx, 'brown', crunchDur + 0.02);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime((isGolem ? 360 : 720) * jitter, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(isGolem ? 0.14 : 0.06, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + crunchDur);

    noise.connect(lpf);
    lpf.connect(nGain);
    nGain.connect(bus);
  }

  // =========================================================================
  // 2. SWORD SLASHES, COMBOS & METALLIC/ROCK IMPACTS
  // =========================================================================

  public playSlash(comboStep = 0, worldPos?: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: 0.18,
      refDistance: 4.5,
      maxDistance: 40,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const isFinisher = comboStep === 2;
    const jitter = 0.94 + Math.random() * 0.12;
    const dur = isFinisher ? 0.22 : 0.16;

    // Layer 1: Blade air-cutting noise sweep
    const noise = this.createNoiseSource(ctx, 'white', dur + 0.03);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(isFinisher ? 2.6 : 1.9, now);
    const startHz = (520 + comboStep * 140) * jitter;
    bp.frequency.setValueAtTime(startHz, now);
    bp.frequency.exponentialRampToValueAtTime(startHz * 2.4, now + dur * 0.35);
    bp.frequency.exponentialRampToValueAtTime(240, now + dur);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(isFinisher ? 0.26 : 0.19, now + 0.025);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(bus);

    // Layer 2: Keen steel blade shimmer
    const steel = ctx.createOscillator();
    const steelGain = ctx.createGain();
    steel.type = 'triangle';
    const f0 = (420 + comboStep * 95) * jitter;
    steel.frequency.setValueAtTime(f0, now);
    steel.frequency.exponentialRampToValueAtTime(f0 * 0.32, now + dur);

    steelGain.gain.setValueAtTime(isFinisher ? 0.14 : 0.1, now);
    steelGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    steel.connect(steelGain);
    steelGain.connect(bus);
    steel.start(now);
    steel.stop(now + dur + 0.02);

    // Layer 3: Subtle high harmonic edge on combo finisher
    if (isFinisher) {
      const glint = ctx.createOscillator();
      const glintGain = ctx.createGain();
      glint.type = 'sine';
      glint.frequency.setValueAtTime(1680 * jitter, now + 0.01);
      glint.frequency.exponentialRampToValueAtTime(920, now + 0.18);
      glintGain.gain.setValueAtTime(0.06, now + 0.01);
      glintGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      glint.connect(glintGain);
      glintGain.connect(bus);
      glint.start(now + 0.01);
      glint.stop(now + 0.2);
    }
  }

  public playHit(
    heavy = false,
    worldPos?: THREE.Vector3,
    species?: MonsterSpeciesId,
  ) {
    const profile = species ? getMonsterDefinition(species).soundProfile : 'beast';
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: heavy ? 0.26 : 0.16,
      refDistance: 5,
      maxDistance: 50,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const jitter = 0.9 + Math.random() * 0.2;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = profile === 'slime' ? 'sine' : 'sawtooth';
    sub.frequency.setValueAtTime((heavy ? 155 : 210) * jitter, now);
    sub.frequency.exponentialRampToValueAtTime(
      profile === 'slime' ? 95 : 38,
      now + (heavy ? 0.2 : 0.14),
    );

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(profile === 'slime' ? 980 : 620, now);

    subGain.gain.setValueAtTime(heavy ? 0.24 : 0.17, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.22 : 0.15));
    sub.connect(lpf);
    lpf.connect(subGain);
    subGain.connect(bus);
    sub.start(now);
    sub.stop(now + 0.24);

    const noise = this.createNoiseSource(ctx, 'white', 0.14);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    const crunchFreq =
      profile === 'golem'
        ? 520
        : profile === 'sentinel' || profile === 'undead'
          ? 1950
          : profile === 'slime'
            ? 840
            : 1250;
    bp.frequency.setValueAtTime(crunchFreq * jitter, now);
    bp.Q.setValueAtTime(profile === 'sentinel' ? 4.2 : 1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.2 : 0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(bus);

    if (heavy || profile === 'sentinel' || profile === 'undead') {
      const clang = ctx.createOscillator();
      const clangGain = ctx.createGain();
      clang.type = 'triangle';
      clang.frequency.setValueAtTime((profile === 'sentinel' ? 1180 : 880) * jitter, now);
      clang.frequency.exponentialRampToValueAtTime(420, now + 0.19);
      clangGain.gain.setValueAtTime(0.09, now);
      clangGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      clang.connect(clangGain);
      clangGain.connect(bus);
      clang.start(now);
      clang.stop(now + 0.21);
    }
  }

  public playDodge(worldPos?: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, { reverbSend: 0.1 });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const noise = this.createNoiseSource(ctx, 'white', 0.18);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(980, now + 0.14);
    bp.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(bp);
    bp.connect(gain);
    gain.connect(bus);
  }

  public playPlayerHurt() {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(undefined, { reverbSend: 0.18 });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.24);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(840, now);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  // =========================================================================
  // 3. MONSTER ROARS, TELEGRAPHS & DEATHS (3D SPATIAL BY ARCHETYPE)
  // =========================================================================

  public playMonsterRoar(
    species: MonsterSpeciesId,
    worldPos: THREE.Vector3,
    kind: RoarKind = 'telegraph',
  ) {
    const profile = getMonsterDefinition(species).soundProfile;
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: kind === 'spawn' ? 0.34 : 0.25,
      refDistance: 6,
      maxDistance: 64,
      rolloff: 1.05,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    if (profile === 'slime') {
      const dur = kind === 'death' ? 0.32 : 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime((kind === 'death' ? 320 : 210) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'death' ? 90 : 480, now + dur * 0.65);
      osc.frequency.exponentialRampToValueAtTime(120, now + dur);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + dur + 0.02);
      return;
    }

    if (profile === 'golem' || profile === 'dragon') {
      const dur = kind === 'spawn' ? 0.85 : kind === 'death' ? 0.72 : 0.45;
      const baseF = (kind === 'death' ? 58 : 72) * jitter;

      // Dual detuned tectonic sawtooths
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'sawtooth';
      oscA.frequency.setValueAtTime(baseF, now);
      oscB.frequency.setValueAtTime(baseF * 1.045, now);
      oscA.frequency.exponentialRampToValueAtTime(baseF * 0.56, now + dur);
      oscB.frequency.exponentialRampToValueAtTime(baseF * 0.52, now + dur);

      // Growl rasp LFO modulating filter & pitch
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(19, now);
      lfoGain.gain.setValueAtTime(110, now);

      const formant = ctx.createBiquadFilter();
      formant.type = 'lowpass';
      formant.Q.setValueAtTime(4.2, now);
      formant.frequency.setValueAtTime(260, now);
      formant.frequency.linearRampToValueAtTime(520, now + dur * 0.28);
      formant.frequency.exponentialRampToValueAtTime(140, now + dur);
      lfo.connect(lfoGain);
      lfoGain.connect(formant.frequency);

      const roarGain = ctx.createGain();
      roarGain.gain.setValueAtTime(0.001, now);
      roarGain.gain.linearRampToValueAtTime(kind === 'telegraph' ? 0.24 : 0.28, now + 0.06);
      roarGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      oscA.connect(formant);
      oscB.connect(formant);
      formant.connect(roarGain);
      roarGain.connect(bus);

      // Breath rumble noise layer
      const breath = this.createNoiseSource(ctx, 'brown', dur + 0.05);
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.18, now + 0.05);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      breath.connect(bGain);
      bGain.connect(bus);

      oscA.start(now);
      oscB.start(now);
      lfo.start(now);
      oscA.stop(now + dur + 0.03);
      oscB.stop(now + dur + 0.03);
      lfo.stop(now + dur + 0.03);
      return;
    }

    if (profile === 'beast' || profile === 'goblin' || profile === 'undead') {
      const dur = kind === 'spawn' ? 0.52 : kind === 'death' ? 0.45 : 0.3;
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();

      carrier.type = 'sawtooth';
      const startF = (kind === 'death' ? 280 : 215) * jitter;
      carrier.frequency.setValueAtTime(startF, now);
      carrier.frequency.exponentialRampToValueAtTime(
        kind === 'death' ? 92 : 340,
        now + dur * 0.35,
      );
      carrier.frequency.exponentialRampToValueAtTime(115, now + dur);

      // FM vocal snarl modulation
      mod.type = 'triangle';
      mod.frequency.setValueAtTime(46, now);
      modGain.gain.setValueAtTime(75, now);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(3.0, now);
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(460, now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      carrier.connect(bp);
      bp.connect(gain);
      gain.connect(bus);

      // Hiss burst
      const hiss = this.createNoiseSource(ctx, 'white', dur);
      const hFilter = ctx.createBiquadFilter();
      hFilter.type = 'highpass';
      hFilter.frequency.setValueAtTime(1400, now);
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.09, now);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      hiss.connect(hFilter);
      hFilter.connect(hGain);
      hGain.connect(bus);

      carrier.start(now);
      mod.start(now);
      carrier.stop(now + dur + 0.02);
      mod.stop(now + dur + 0.02);
      return;
    }

    // Sentinel: Resonant arcane crystalline shriek / hum
    const dur = kind === 'death' ? 0.58 : 0.42;
    const partials = kind === 'death' ? [520, 390, 260] : [330, 495, 690];
    partials.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(
        (kind === 'death' ? f * 0.42 : f * 1.25) * jitter,
        now + dur,
      );
      gain.gain.setValueAtTime(0.08 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  // =========================================================================
  // 4. MAGIC, RUNE SHOCKWAVES, ARCANE BOLTS & SHRINE CHORDS
  // =========================================================================

  public playSkillWave(worldPos?: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: 0.36,
      refDistance: 6,
      maxDistance: 58,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;

    // Arcane sub boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.45);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subGain);
    subGain.connect(bus);
    sub.start(now);
    sub.stop(now + 0.5);

    // Expanding magical energy noise sweep
    const sweep = this.createNoiseSource(ctx, 'white', 0.42);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(3.2, now);
    bp.frequency.setValueAtTime(400, now);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 0.22);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.42);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sweep.connect(bp);
    bp.connect(sGain);
    sGain.connect(bus);

    // Runic crystal harmonic arpeggio
    [293.66, 440, 587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const t0 = now + idx * 0.028;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.48, t0 + 0.42);
      gain.gain.setValueAtTime(0.09, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + 0.48);
    });
  }

  public playSentinelCast(worldPos: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: 0.28,
      refDistance: 5.5,
      maxDistance: 56,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.24);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.28);

    // Sparkle burst
    const spark = this.createNoiseSource(ctx, 'white', 0.14);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2400, now);
    hp.Q.setValueAtTime(3.5, now);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.09, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    spark.connect(hp);
    hp.connect(sGain);
    sGain.connect(bus);
  }

  public playMagicImpact(worldPos: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: 0.24,
      refDistance: 4.5,
      maxDistance: 45,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.15);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPickup(isHealth: boolean, worldPos?: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, { reverbSend: 0.25 });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const notes = isHealth ? [523.25, 659.25] : [659.25, 987.77];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playShrinePurify(worldPos?: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: 0.45,
      refDistance: 8,
      maxDistance: 75,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.065;
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playShutter() {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(undefined, { reverbSend: 0.05 });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    [0, 0.045].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 1400 : 980, now + offset);
      osc.frequency.exponentialRampToValueAtTime(180, now + offset + 0.035);
      gain.gain.setValueAtTime(0.16, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.04);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now + offset);
      osc.stop(now + offset + 0.045);
    });
  }

  public playLevelUp() {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(undefined, { reverbSend: 0.42 });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.065;
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.16 : 0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (idx === notes.length - 1 ? 0.95 : 0.45));
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playGatherSound(nodeType: GatherNodeType, worldPos?: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, { reverbSend: 0.25 });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    if (nodeType.startsWith('chest') || nodeType === 'hidden_relic') {
      const notes = nodeType === 'chest_mythic' || nodeType === 'hidden_relic'
        ? [523.25, 659.25, 783.99, 1046.5]
        : [440, 554.37, 659.25];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    } else if (nodeType.startsWith('ore') || nodeType.startsWith('crystal')) {
      const ring = ctx.createOscillator();
      const gain = ctx.createGain();
      ring.type = 'triangle';
      ring.frequency.setValueAtTime(nodeType.startsWith('crystal') ? 1320 : 880, now);
      ring.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      ring.connect(gain);
      gain.connect(bus);
      ring.start(now);
      ring.stop(now + 0.2);
    } else if (nodeType === 'wood') {
      const thud = ctx.createOscillator();
      const gain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(160, now);
      thud.frequency.exponentialRampToValueAtTime(55, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      thud.connect(gain);
      gain.connect(bus);
      thud.start(now);
      thud.stop(now + 0.15);
    } else {
      const rustle = this.createNoiseSource(ctx, 'white', 0.14);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      rustle.connect(bp);
      bp.connect(gain);
      gain.connect(bus);
    }
  }

  public playBossPhase(worldPos?: THREE.Vector3) {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(worldPos, {
      reverbSend: 0.4,
      refDistance: 10,
      maxDistance: 80,
    });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.55);
    sGain.gain.setValueAtTime(0.24, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(sGain);
    sGain.connect(bus);
    sub.start(now);
    sub.stop(now + 0.62);
  }

  public playQuestComplete() {
    const ctx = this.ensureContext();
    const bus = this.createOutputBus(undefined, { reverbSend: 0.36 });
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.07;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.reverbNode = null;
      this.reverbBus = null;
    }
  }
}
