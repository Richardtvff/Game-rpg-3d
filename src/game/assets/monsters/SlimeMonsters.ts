import * as THREE from 'three';
import { ProceduralMonsterRig } from '../../types';
import { TextureBundle } from '../ProceduralTextures';
import { makeContactShadowMesh, setMonsterShadows } from './monsterHelpers';

/**
 * Monsters #1–#4: Translucent Gelatinous Slime Family
 * #1 Slime Gelatinoso, #2 Slime de Fogo, #3 Slime Venenoso, #4 Slime Elétrico
 */
export function createSlimeFamilyModel(
  textures: TextureBundle,
  variant: 'slime' | 'slime_fogo' | 'slime_venenoso' | 'slime_eletrico' = 'slime',
): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = `Monster_${variant}`;
  group.add(makeContactShadowMesh(textures, 0.85));

  const palette =
    variant === 'slime_fogo'
      ? { jelly: 0xf97316, core: 0xfef08a, emissive: 0xea580c, cheek: 0xdc2626 }
      : variant === 'slime_venenoso'
        ? { jelly: 0xa855f7, core: 0xd9f99d, emissive: 0x7e22ce, cheek: 0x4ade80 }
        : variant === 'slime_eletrico'
          ? { jelly: 0xfacc15, core: 0xe0f2fe, emissive: 0xeab308, cheek: 0x38bdf8 }
          : { jelly: 0x38d8f5, core: 0x0ea5e9, emissive: 0x0284c7, cheek: 0xf472b6 };

  const body = new THREE.Group();
  group.add(body);

  // Sculpted dome flat on ground y=0
  const domeGeo = new THREE.SphereGeometry(0.66, 22, 16);
  const posAttr = domeGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    if (vy < 0) {
      posAttr.setY(i, Math.max(-0.08, vy * 0.2));
      posAttr.setX(i, vx * 1.12);
      posAttr.setZ(i, vz * 1.12);
    } else {
      const t = vy / 0.66;
      posAttr.setY(i, vy * 1.24);
      posAttr.setX(i, vx * (1.06 - t * 0.14));
      posAttr.setZ(i, vz * (1.06 - t * 0.14));
    }
  }
  domeGeo.computeVertexNormals();
  domeGeo.translate(0, 0.08, 0);

  const jellyMat = new THREE.MeshPhysicalMaterial({
    color: palette.jelly,
    emissive: palette.emissive,
    emissiveIntensity: 0.28,
    roughness: 0.1,
    metalness: 0.04,
    transparent: true,
    opacity: 0.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const jellyMesh = new THREE.Mesh(domeGeo, jellyMat);
  body.add(jellyMesh);

  const coreMat = new THREE.MeshStandardMaterial({
    color: palette.core,
    emissive: palette.emissive,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), coreMat);
  coreMesh.position.set(0, 0.36, -0.02);
  body.add(coreMesh);

  const bubbleMat = new THREE.MeshStandardMaterial({
    color: variant === 'slime_venenoso' ? 0xbef264 : 0xffffff,
    transparent: true,
    opacity: 0.6,
    roughness: 0.12,
  });
  const bubbleOffsets: Array<[number, number, number, number]> = [
    [-0.28, 0.44, 0.18, 0.06],
    [0.24, 0.52, -0.14, 0.055],
    [0.14, 0.28, 0.26, 0.045],
    [-0.18, 0.62, -0.1, 0.045],
  ];
  for (const [bx, by, bz, br] of bubbleOffsets) {
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(br, 8, 8), bubbleMat);
    bubble.position.set(bx, by, bz);
    body.add(bubble);
  }

  // Expressive anime eyes + catchlights + cheeks
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.54);
  body.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.2 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshBasicMaterial({ color: palette.cheek, transparent: true, opacity: 0.6 });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), eyeMat);
    eye.scale.set(0.85, 1.2, 0.55);
    eye.position.set(side * 0.2, 0.04, 0.05);
    head.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), shineMat);
    shine.position.set(side * 0.2 - 0.02, 0.075, 0.095);
    head.add(shine);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.35);
    cheek.position.set(side * 0.31, -0.05, 0);
    head.add(cheek);
  }

  let orbiters: THREE.Group | undefined;

  if (variant === 'slime_fogo') {
    for (let k = 0; k < 3; k++) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 5), coreMat);
      flame.position.set((k - 1) * 0.18, 0.88 - Math.abs(k - 1) * 0.08, -0.04);
      flame.rotation.z = -(k - 1) * 0.28;
      body.add(flame);
    }
  } else if (variant === 'slime_venenoso') {
    // Toxic surface blisters + floating venom orbs
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const boil = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), coreMat);
      boil.position.set(Math.cos(a) * 0.48, 0.55 + (k % 2) * 0.14, Math.sin(a) * 0.42);
      body.add(boil);
    }
  } else if (variant === 'slime_eletrico') {
    // Crackling lightning fins + orbiting spark ring
    orbiters = new THREE.Group();
    orbiters.position.y = 0.46;
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.0,
    });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 4), sparkMat);
      bolt.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78);
      bolt.rotation.z = Math.PI / 2;
      bolt.rotation.y = -a;
      orbiters.add(bolt);
    }
    body.add(orbiters);
  }

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  body.add(leftArm, rightArm);

  setMonsterShadows(group, true, true);
  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    orbiters,
    coreMesh,
    jellyMesh,
    archetype: variant,
  };
}
