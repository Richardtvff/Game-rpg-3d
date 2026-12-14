import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EnemyArchetype, GLBCategory, NormalizedGLBModel } from '../types';

export type CanonicalAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'attack'
  | 'jump'
  | 'dodge'
  | 'hit'
  | 'die';

export interface GLBManifestEntry {
  id: string;
  name: string;
  category: GLBCategory;
  url: string;
  targetHeight: number;
  targetArchetype?: EnemyArchetype;
}

/**
 * Manifest ready for future hosted .glb expansions (e.g. /models/hero.glb).
 * Keeping entries empty by default ensures zero 404 requests until assets are added.
 */
export const DEFAULT_GLB_MANIFEST: GLBManifestEntry[] = [];

/**
 * Manages AnimationMixer & fuzzy clip matching for any imported GLB character/monster.
 */
export class GLBAnimationController {
  public readonly mixer: THREE.AnimationMixer;
  private actions = new Map<string, THREE.AnimationAction>();
  private stateMap = new Map<CanonicalAnimState, THREE.AnimationAction>();
  private currentAction: THREE.AnimationAction | null = null;
  private currentState: CanonicalAnimState | null = null;
  private oneShotTimer = 0;

  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(root);

    for (const clip of clips) {
      const action = this.mixer.clipAction(clip);
      this.actions.set(clip.name.toLowerCase(), action);
    }

    this.mapCanonicalStates(clips);
  }

  private findClipByKeywords(
    clips: THREE.AnimationClip[],
    keywords: string[],
  ): THREE.AnimationAction | null {
    for (const kw of keywords) {
      const exact = clips.find((c) => c.name.toLowerCase() === kw);
      if (exact) return this.actions.get(exact.name.toLowerCase()) ?? null;
    }
    for (const kw of keywords) {
      const partial = clips.find((c) => c.name.toLowerCase().includes(kw));
      if (partial) return this.actions.get(partial.name.toLowerCase()) ?? null;
    }
    return null;
  }

  private mapCanonicalStates(clips: THREE.AnimationClip[]) {
    if (clips.length === 0) return;

    const firstAction = this.actions.get(clips[0].name.toLowerCase()) ?? null;

    const idle =
      this.findClipByKeywords(clips, ['idle', 'stand', 'breath', 'wait']) ??
      firstAction;
    const walk =
      this.findClipByKeywords(clips, ['walk', 'move', 'patrol']) ?? idle;
    const run =
      this.findClipByKeywords(clips, ['run', 'sprint', 'jog', 'dash']) ?? walk;
    const attack =
      this.findClipByKeywords(clips, ['attack', 'slash', 'swing', 'strike', 'hit1', 'punch']) ??
      run;
    const jump =
      this.findClipByKeywords(clips, ['jump', 'leap', 'air']) ?? run;
    const dodge =
      this.findClipByKeywords(clips, ['roll', 'dodge', 'evade', 'dash']) ?? run;
    const hit =
      this.findClipByKeywords(clips, ['hit', 'damage', 'hurt', 'stagger']) ?? idle;
    const die =
      this.findClipByKeywords(clips, ['die', 'death', 'defeat', 'fall']) ?? idle;

    if (idle) this.stateMap.set('idle', idle);
    if (walk) this.stateMap.set('walk', walk);
    if (run) this.stateMap.set('run', run);
    if (attack) this.stateMap.set('attack', attack);
    if (jump) this.stateMap.set('jump', jump);
    if (dodge) this.stateMap.set('dodge', dodge);
    if (hit) this.stateMap.set('hit', hit);
    if (die) this.stateMap.set('die', die);

    if (idle) {
      idle.play();
      this.currentAction = idle;
      this.currentState = 'idle';
    }
  }

  public setState(state: CanonicalAnimState, forceOneShot = false) {
    if (this.oneShotTimer > 0 && !forceOneShot && state !== 'die') {
      return;
    }
    if (this.currentState === state && !forceOneShot) return;

    const next = this.stateMap.get(state);
    if (!next) return;

    const isOneShot =
      state === 'attack' || state === 'jump' || state === 'dodge' || state === 'hit' || state === 'die';

    if (isOneShot) {
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = state === 'die';
      next.reset();
      if (state !== 'die') {
        this.oneShotTimer = Math.min(next.getClip().duration * 0.88, 0.55);
      }
    } else {
      next.setLoop(THREE.LoopRepeat, Infinity);
      next.clampWhenFinished = false;
    }

    if (this.currentAction && this.currentAction !== next) {
      next.enabled = true;
      next.setEffectiveTimeScale(1);
      next.setEffectiveWeight(1);
      this.currentAction.crossFadeTo(next, 0.16, true);
      next.play();
    } else {
      next.reset().play();
    }

    this.currentAction = next;
    this.currentState = state;
  }

  public update(dt: number) {
    if (this.oneShotTimer > 0) {
      this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
    }
    this.mixer.update(dt);
  }

  public dispose() {
    this.mixer.stopAllAction();
  }
}

/**
 * Central GLB Asset Loader & Registry prepared for Characters, Monsters, and Props.
 */
export class GLBAssetSystem {
  private loader: GLTFLoader;
  private dracoLoader: DRACOLoader;
  private cache = new Map<string, NormalizedGLBModel>();

  private playerModel: NormalizedGLBModel | null = null;
  private monsterOverrides = new Map<EnemyArchetype, NormalizedGLBModel>();
  private importedProps: NormalizedGLBModel[] = [];

  constructor() {
    this.loader = new GLTFLoader();
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(
      'https://www.gstatic.com/draco/versioned/decoders/1.5.6/',
    );
    this.loader.setDRACOLoader(this.dracoLoader);
  }

  /**
   * Loads and normalizes a .glb from a hosted URL.
   */
  public async loadFromUrl(
    url: string,
    options: {
      id?: string;
      name?: string;
      category: GLBCategory;
      targetHeight?: number;
      targetArchetype?: EnemyArchetype;
    },
  ): Promise<NormalizedGLBModel> {
    if (this.cache.has(url)) {
      return this.cache.get(url)!;
    }

    const gltf = await new Promise<GLTF>((resolve, reject) => {
      this.loader.load(url, resolve, undefined, reject);
    });

    const normalized = this.normalizeGLTF(gltf, {
      id: options.id ?? url,
      name: options.name ?? url.split('/').pop() ?? 'Modelo GLB',
      category: options.category,
      targetHeight: options.targetHeight ?? this.defaultHeightFor(options.category),
    });

    this.cache.set(url, normalized);
    this.assignSlot(normalized, options.targetArchetype);
    return normalized;
  }

  /**
   * Loads and normalizes a local user-selected .glb / .gltf File in-browser.
   */
  public async loadFromFile(
    file: File,
    category: GLBCategory,
    targetArchetype?: EnemyArchetype,
    targetHeight?: number,
  ): Promise<NormalizedGLBModel> {
    const buffer = await file.arrayBuffer();
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      this.loader.parse(buffer, '', resolve, reject);
    });

    const cleanName = file.name.replace(/\.(glb|gltf)$/i, '');
    const normalized = this.normalizeGLTF(gltf, {
      id: `local_${Date.now()}_${cleanName}`,
      name: cleanName,
      category,
      targetHeight: targetHeight ?? this.defaultHeightFor(category),
    });

    this.assignSlot(normalized, targetArchetype);
    return normalized;
  }

  private defaultHeightFor(category: GLBCategory): number {
    switch (category) {
      case 'player':
        return 1.85;
      case 'monster':
        return 2.15;
      case 'prop':
        return 2.0;
    }
  }

  private assignSlot(model: NormalizedGLBModel, targetArchetype?: EnemyArchetype) {
    if (model.category === 'player') {
      this.playerModel = model;
    } else if (model.category === 'monster') {
      this.monsterOverrides.set(targetArchetype ?? 'golem', model);
    } else {
      this.importedProps.push(model);
    }
  }

  /**
   * Scales uniformly to targetHeight, centers X/Z, and places bottom at y = 0.
   */
  private normalizeGLTF(
    gltf: GLTF,
    meta: { id: string; name: string; category: GLBCategory; targetHeight: number },
  ): NormalizedGLBModel {
    const wrapper = new THREE.Group();
    wrapper.name = `GLB_${meta.name}`;

    const rawScene = gltf.scene;
    rawScene.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(rawScene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeHeight = Math.max(size.y, 0.001);
    const scaleFactor = meta.targetHeight / safeHeight;

    rawScene.scale.multiplyScalar(scaleFactor);
    rawScene.position.set(
      -center.x * scaleFactor,
      -box.min.y * scaleFactor,
      -center.z * scaleFactor,
    );

    rawScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m && 'envMapIntensity' in m) {
            (m as THREE.MeshStandardMaterial).envMapIntensity = 0.9;
          }
        }
      }
    });

    wrapper.add(rawScene);
    wrapper.updateMatrixWorld(true);

    const finalBox = new THREE.Box3().setFromObject(wrapper);
    const finalSize = new THREE.Vector3();
    finalBox.getSize(finalSize);

    return {
      id: meta.id,
      name: meta.name,
      category: meta.category,
      scene: wrapper,
      animations: gltf.animations ?? [],
      boundsSize: finalSize,
    };
  }

  public instantiate(model: NormalizedGLBModel): {
    group: THREE.Group;
    animator: GLBAnimationController | null;
  } {
    const cloned = SkeletonUtils.clone(model.scene) as THREE.Group;
    const animator =
      model.animations.length > 0
        ? new GLBAnimationController(cloned, model.animations)
        : null;
    return { group: cloned, animator };
  }

  public getPlayerOverride(): NormalizedGLBModel | null {
    return this.playerModel;
  }

  public clearPlayerOverride() {
    this.playerModel = null;
  }

  public getMonsterOverride(archetype: EnemyArchetype): NormalizedGLBModel | null {
    return this.monsterOverrides.get(archetype) ?? null;
  }

  public clearMonsterOverride(archetype?: EnemyArchetype) {
    if (archetype) {
      this.monsterOverrides.delete(archetype);
    } else {
      this.monsterOverrides.clear();
    }
  }

  public getImportedProps(): NormalizedGLBModel[] {
    return this.importedProps;
  }

  public dispose() {
    this.dracoLoader.dispose();
    this.cache.clear();
  }
}
