import * as THREE from 'three';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover' | 'victory';

export type EnemyArchetype = 'golem' | 'stalker' | 'sentinel';

export type GLBCategory = 'player' | 'monster' | 'prop';

export type ControlMode = 'auto' | 'desktop' | 'touch';

export type RenderQuality = 'high' | 'balanced';

export interface GameSettings {
  controlMode: ControlMode;
  audioEnabled: boolean;
  quality: RenderQuality;
  cameraSensitivity: number;
}

export interface PlayerHudStats {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  skillCooldown: number;
  skillMaxCooldown: number;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number;
  wave: number;
  enemiesRemaining: number;
  shrinesPurified: number;
  totalShrines: number;
  kills: number;
  nearShrinePrompt: boolean;
  nearPortalPrompt: boolean;
  nearNpcPrompt: boolean;
  missionText: string;
  isPointerLocked: boolean;
  playerModelLabel: string;
  monsterOverrideLabel: string | null;
  importedPropsCount: number;
  fps: number;
}

export interface InputState {
  moveX: number; // -1 left, +1 right
  moveY: number; // -1 backward, +1 forward
  lookDeltaX: number;
  lookDeltaY: number;
  zoomDelta: number;
  sprint: boolean;
  jumpPressed: boolean;
  attackPressed: boolean;
  dodgePressed: boolean;
  skillPressed: boolean;
  interactPressed: boolean;
}

export interface CollisionObstacle {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind: 'pillar' | 'tree' | 'rock' | 'shrine' | 'prop';
}

export interface ProceduralCharacterRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  cape: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  swordGroup: THREE.Group;
  swordBlade: THREE.Mesh;
  shieldGroup: THREE.Group;
}

export interface ProceduralMonsterRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  orbiters?: THREE.Group;
  coreMesh: THREE.Mesh;
  archetype: EnemyArchetype;
}

export interface NormalizedGLBModel {
  id: string;
  name: string;
  category: GLBCategory;
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  boundsSize: THREE.Vector3;
}

export interface ImportedAssetSummary {
  id: string;
  name: string;
  category: GLBCategory;
  animationNames: string[];
  targetArchetype?: EnemyArchetype;
}
