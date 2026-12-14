import * as THREE from 'three';

export const MERCENARIO_ANDARILHO_STATS = {
  className: 'Mercenário Andarilho',
  hp: 80,
  defense: 0,
  speed: 9.5,
  criticalChance: 35,
  luck: 50,
  dodgeCooldown: 0.8,
} as const;

export type MercenarioAnimation = 'idle' | 'run' | 'attack' | 'dodge';

export interface MercenarioAndarilhoRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftBlade: THREE.Group;
  rightBlade: THREE.Group;
  setAnimation: (state: MercenarioAnimation) => void;
  update: (dt: number) => void;
}

/**
 * Original stylized bird-mask dual-blade character.
 * Bottom-center pivot; faces +Z. No external model or texture required.
 */
export function createMercenarioAndarilho(): MercenarioAndarilhoRig {
  const group = new THREE.Group();
  group.name = 'MercenarioAndarilho';
  const blue = new THREE.MeshStandardMaterial({ color: 0x527f9b, roughness: 0.72 });
  const blueLight = new THREE.MeshStandardMaterial({ color: 0x8eafc2, roughness: 0.58 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x9a654b, roughness: 0.82 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x202936, roughness: 0.86 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x684832, roughness: 0.9 });
  const rune = new THREE.MeshStandardMaterial({
    color: 0x153e52, emissive: 0x087da5, emissiveIntensity: 0.9,
    roughness: 0.35,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xbdefff, emissive: 0x159bd0, emissiveIntensity: 1.25,
    metalness: 0.72, roughness: 0.2,
  });

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D,
    pos: [number, number, number], scale?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Legs and simple dark shorts.
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.88, 0);
    group.add(pivot);
    mesh(new THREE.CapsuleGeometry(0.105, 0.34, 5, 8), skin, pivot, [0, -0.27, 0]);
    mesh(new THREE.CapsuleGeometry(0.115, 0.16, 4, 8), leather, pivot, [0, -0.58, 0.025]);
    mesh(new THREE.BoxGeometry(0.19, 0.12, 0.3), dark, pivot, [0, -0.79, 0.07]);
    // Ankle wraps.
    mesh(new THREE.TorusGeometry(0.105, 0.018, 6, 12), leather, pivot, [0, -0.58, 0]);
    return pivot;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  mesh(new THREE.BoxGeometry(0.43, 0.25, 0.31), dark, group, [0, 0.86, 0]);

  const torso = new THREE.Group();
  torso.position.y = 0.98;
  group.add(torso);
  mesh(new THREE.CapsuleGeometry(0.255, 0.52, 7, 12), skin, torso, [0, 0.29, 0], [1, 1.05, 0.78]);
  // Shoulder/chest rune markings as raised, emissive thin curves.
  for (const side of [-1, 1]) {
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 5, 18, Math.PI * 1.15), rune);
    mark.position.set(side * 0.14, 0.48, 0.19);
    mark.rotation.z = side * 0.65;
    torso.add(mark);
    mesh(new THREE.SphereGeometry(0.055, 8, 8), rune, torso, [side * 0.27, 0.55, 0.02]);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.91, 0.015);
  torso.add(head);
  // Rounded shoebill-inspired bird mask and broad beak.
  mesh(new THREE.SphereGeometry(0.235, 16, 14), blue, head, [0, 0.16, 0], [0.94, 1.08, 0.9]);
  mesh(new THREE.BoxGeometry(0.31, 0.23, 0.37), blueLight, head, [0, 0.02, 0.235], [1, 0.82, 1]);
  mesh(new THREE.ConeGeometry(0.16, 0.34, 5), blue, head, [0, -0.13, 0.38], [1.25, 1, 1.45]).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({
      color: 0xffd34e, emissive: 0x8b5c00, emissiveIntensity: 0.55,
    }), head, [side * 0.115, 0.19, 0.205]);
    const feather = mesh(new THREE.ConeGeometry(0.055, 0.23, 5), blue, head,
      [side * 0.075, 0.42, -0.02]);
    feather.rotation.z = -side * 0.24;
  }
  for (let i = -1; i <= 1; i++) {
    const crest = mesh(new THREE.ConeGeometry(0.045, 0.2, 5), blueLight, head,
      [i * 0.075, 0.43, -0.015]);
    crest.rotation.z = i * -0.35;
  }

  const makeBlade = (arm: THREE.Group) => {
    const blade = new THREE.Group();
    blade.position.set(0, -0.62, 0.02);
    arm.add(blade);
    mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.19, 7), leather, blade, [0, 0, 0]);
    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.027, 6, 16, Math.PI * 0.72), bladeMat);
    curve.position.y = 0.34;
    curve.rotation.z = Math.PI * 0.88;
    blade.add(curve);
    const tip = mesh(new THREE.ConeGeometry(0.045, 0.22, 5), bladeMat, blade, [0.08, 0.49, 0]);
    tip.rotation.z = -0.5;
    return blade;
  };

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 0.62, 0);
    torso.add(arm);
    mesh(new THREE.SphereGeometry(0.14, 10, 8), blue, arm, [0, 0, 0]);
    mesh(new THREE.CapsuleGeometry(0.075, 0.36, 5, 8), skin, arm, [side * 0.025, -0.25, 0]);
    mesh(new THREE.SphereGeometry(0.075, 8, 8), skin, arm, [side * 0.04, -0.5, 0.03]);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftBlade = makeBlade(leftArm);
  const rightBlade = makeBlade(rightArm);

  // Soft contact shadow.
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24),
    new THREE.MeshBasicMaterial({ color: 0x07111b, transparent: true, opacity: 0.28, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  let state: MercenarioAnimation = 'idle';
  let elapsed = 0;
  const setAnimation = (next: MercenarioAnimation) => { state = next; elapsed = 0; };
  const update = (dt: number) => {
    elapsed += Math.max(0, Math.min(dt, 0.05));
    const t = elapsed;
    torso.rotation.x = state === 'run' ? 0.18 : state === 'dodge' ? -0.35 : 0.025 * Math.sin(t * 2.2);
    head.rotation.x = state === 'run' ? -0.08 : 0.025 * Math.sin(t * 1.8);
    if (state === 'run') {
      leftLeg.rotation.x = Math.sin(t * 12) * 0.62;
      rightLeg.rotation.x = -Math.sin(t * 12) * 0.62;
      leftArm.rotation.x = -Math.sin(t * 12) * 0.48;
      rightArm.rotation.x = Math.sin(t * 12) * 0.48;
    } else if (state === 'attack') {
      leftArm.rotation.x = -Math.sin(Math.min(t * 10, Math.PI)) * 1.15;
      rightArm.rotation.x = Math.sin(Math.min(t * 10, Math.PI)) * 1.15;
      leftBlade.rotation.z = 0.3;
      rightBlade.rotation.z = -0.3;
    } else if (state === 'dodge') {
      group.rotation.z = Math.sin(Math.min(t * 9, Math.PI)) * 0.42;
    } else {
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, 0, 8, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, 0, 8, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, 0, 8, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, 0, 8, dt);
      leftBlade.rotation.z = 0;
      rightBlade.rotation.z = 0;
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0, 8, dt);
    }
  };

  return { group, torso, head, leftArm, rightArm, leftLeg, rightLeg, leftBlade, rightBlade, setAnimation, update };
}
