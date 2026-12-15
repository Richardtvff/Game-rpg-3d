import * as THREE from 'three';
import { MonsterSpeciesId, ProceduralMonsterRig } from '../../types';
import { TextureBundle } from '../ProceduralTextures';
import {
  makeBipedLeg,
  makeContactShadowMesh,
  makeQuadrupedLeg,
  makeWingArm,
  setMonsterShadows,
} from './monsterHelpers';

export type ElementalDragonBossSpecies =
  | 'elemental_fogo'
  | 'elemental_agua'
  | 'elemental_terra'
  | 'elemental_ar'
  | 'golem_cristal'
  | 'golem_pedra'
  | 'treant'
  | 'planta_carnivora'
  | 'gargula'
  | 'tita_pedra'
  | 'dragao_anciao'
  | 'serafim_divino'
  | 'entidade_transcendental'
  | 'senhor_demonio';

export function createElementalDragonBossModel(
  textures: TextureBundle,
  species: ElementalDragonBossSpecies,
): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = `Monster_${species}`;
  const isBoss =
    species === 'dragao_anciao' ||
    species === 'serafim_divino' ||
    species === 'entidade_transcendental' ||
    species === 'senhor_demonio';
  group.add(makeContactShadowMesh(textures, isBoss ? 1.55 : 0.95));

  const body = new THREE.Group();
  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  let leftLeg: THREE.Group | undefined;
  let rightLeg: THREE.Group | undefined;
  let backLeftLeg: THREE.Group | undefined;
  let backRightLeg: THREE.Group | undefined;
  let tail: THREE.Group | undefined;
  let orbiters: THREE.Group | undefined;
  let coreMesh: THREE.Mesh;

  if (species === 'dragao_anciao') {
    // Monster #50: Ancient Elder Dragon of Ignis
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45, metalness: 0.25 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0x7f1d1d, emissiveIntensity: 0.4, side: THREE.DoubleSide });
    const fireMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf97316, emissiveIntensity: 2.0 });

    body.position.set(0, 1.25, 0);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.9, 8, 12), scaleMat);
    chest.rotation.x = Math.PI * 0.4;
    body.add(chest);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), fireMat);
    coreMesh.position.set(0, 0.08, 0.54);
    body.add(coreMesh);

    head.position.set(0, 0.88, 0.85);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.85, 8), scaleMat);
    neck.position.set(0, -0.32, -0.22);
    neck.rotation.x = 0.45;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.72), scaleMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.42), bellyMat);
    snout.position.set(0, -0.05, 0.48);
    head.add(neck, skull, snout);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.65, 6), bellyMat);
      horn.position.set(sx * 0.22, 0.32, -0.2);
      horn.rotation.set(-0.45, 0, -sx * 0.32);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), fireMat);
      eye.position.set(sx * 0.18, 0.08, 0.36);
      head.add(horn, eye);
    }
    body.add(head);

    leftArm.add(makeWingArm(-1, 0.4, 0.35, 1.9, 1.15, wingMat, scaleMat));
    rightArm.add(makeWingArm(1, 0.4, 0.35, 1.9, 1.15, wingMat, scaleMat));
    body.add(leftArm, rightArm);

    tail = new THREE.Group();
    tail.position.set(0, -0.25, -0.72);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.65, 8), scaleMat);
    tailMesh.rotation.x = -Math.PI * 0.58;
    tailMesh.position.set(0, -0.1, -0.75);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), fireMat);
    tip.position.set(0, -0.28, -1.55);
    tail.add(tailMesh, tip);
    body.add(tail);

    leftLeg = makeQuadrupedLeg(-0.4, 0.3, -0.25, 0.16, 0.96, scaleMat, bellyMat);
    rightLeg = makeQuadrupedLeg(0.4, 0.3, -0.25, 0.16, 0.96, scaleMat, bellyMat);
    backLeftLeg = makeQuadrupedLeg(-0.4, -0.45, -0.25, 0.16, 0.96, scaleMat, bellyMat);
    backRightLeg = makeQuadrupedLeg(0.4, -0.45, -0.25, 0.16, 0.96, scaleMat, bellyMat);
    body.add(leftLeg, rightLeg, backLeftLeg, backRightLeg);
  } else if (species === 'serafim_divino') {
    // Divine Boss: Serafim Guardião
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const solarMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.75,
      side: THREE.DoubleSide,
    });

    body.position.set(0, 1.35, 0);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 1.1, 8), marbleMat);
    const breastplate = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.3, 0.65, 8), goldMat);
    breastplate.position.y = 0.2;
    body.add(chest, breastplate);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), solarMat);
    coreMesh.position.set(0, 0.25, 0.38);
    body.add(coreMesh);

    head.position.set(0, 0.76, 0);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), goldMat);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 8, 22), solarMat);
    halo.rotation.x = Math.PI * 0.45;
    halo.position.set(0, 0.34, -0.08);
    head.add(helm, halo);
    body.add(head);

    // 3 pairs of radiant wings
    for (let w = 0; w < 3; w++) {
      const yOff = 0.48 - w * 0.28;
      const span = 1.45 - w * 0.22;
      body.add(
        makeWingArm(-1, 0.25, yOff, span, 0.55, wingMat, goldMat),
        makeWingArm(1, 0.25, yOff, span, 0.55, wingMat, goldMat),
      );
    }

    leftArm.position.set(-0.52, 0.48, 0);
    rightArm.position.set(0.52, 0.48, 0);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.04), solarMat);
    sword.rotation.x = Math.PI * 0.42;
    sword.position.set(0, -0.45, 0.62);
    rightArm.add(sword);
    body.add(leftArm, rightArm);

    orbiters = new THREE.Group();
    orbiters.position.y = 0.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 28), solarMat);
    ring.rotation.x = Math.PI / 2;
    orbiters.add(ring);
    body.add(orbiters);
  } else if (species === 'entidade_transcendental') {
    // Cosmic End-Game Boss: Entidade Transcendental
    const voidMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.65, roughness: 0.2 });
    const cosmicMat = new THREE.MeshStandardMaterial({
      color: 0xf0abfc,
      emissive: 0xa855f7,
      emissiveIntensity: 2.1,
      roughness: 0.15,
    });
    body.position.set(0, 1.55, 0);
    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), cosmicMat);
    coreMesh.scale.set(0.85, 1.45, 0.85);
    body.add(coreMesh);

    head.position.set(0, 0.95, 0);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), voidMat);
    head.add(crown);
    body.add(head);

    leftArm.position.set(-0.78, 0.25, 0);
    rightArm.position.set(0.78, 0.25, 0);
    for (const arm of [leftArm, rightArm]) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 5), voidMat);
      shard.rotation.x = Math.PI;
      arm.add(shard);
    }
    body.add(leftArm, rightArm);

    orbiters = new THREE.Group();
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 8, 32), cosmicMat);
    ringA.rotation.x = 0.8;
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.05, 8, 32), cosmicMat);
    ringB.rotation.y = 0.9;
    orbiters.add(ringA, ringB);
    body.add(orbiters);
  } else if (species === 'senhor_demonio') {
    // Abyssal Overlord Boss
    const darkArmor = new THREE.MeshStandardMaterial({ color: 0x1c1418, metalness: 0.72, roughness: 0.35 });
    const hellMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 2.0,
    });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x4c0519, side: THREE.DoubleSide });

    leftLeg = makeBipedLeg(-0.34, 1.05, 0.16, 0.12, 1.0, darkArmor, darkArmor);
    rightLeg = makeBipedLeg(0.34, 1.05, 0.16, 0.12, 1.0, darkArmor, darkArmor);
    group.add(leftLeg, rightLeg);

    body.position.set(0, 1.05, 0);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.38, 1.15, 8), darkArmor);
    torso.position.y = 0.58;
    body.add(torso);
    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), hellMat);
    coreMesh.position.set(0, 0.68, 0.45);
    body.add(coreMesh);

    head.position.set(0, 1.25, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), darkArmor);
    head.add(skull);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 6), hellMat);
      horn.position.set(sx * 0.24, 0.34, -0.05);
      horn.rotation.z = -sx * 0.5;
      head.add(horn);
    }
    body.add(head);

    body.add(
      makeWingArm(-1, 0.3, 0.9, 1.5, 0.9, wingMat, darkArmor),
      makeWingArm(1, 0.3, 0.9, 1.5, 0.9, wingMat, darkArmor),
    );
    leftArm.position.set(-0.62, 0.98, 0);
    rightArm.position.set(0.62, 0.98, 0);
    const hellBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.05), hellMat);
    hellBlade.rotation.x = Math.PI * 0.42;
    hellBlade.position.set(0, -0.5, 0.65);
    rightArm.add(hellBlade);
    body.add(leftArm, rightArm);
  } else if (species.startsWith('elemental')) {
    // #22-25 Elementals (Fogo, Agua, Terra, Ar)
    const hex =
      species === 'elemental_fogo'
        ? 0xf97316
        : species === 'elemental_agua'
          ? 0x0ea5e9
          : species === 'elemental_terra'
            ? 0x78716c
            : 0xa5f3fc;
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: species === 'elemental_terra' ? 0.25 : 1.1,
      roughness: species === 'elemental_terra' ? 0.85 : 0.2,
    });
    body.position.set(0, 1.15, 0);
    coreMesh = new THREE.Mesh(
      species === 'elemental_terra' ? new THREE.DodecahedronGeometry(0.48, 0) : new THREE.OctahedronGeometry(0.45, 0),
      mat,
    );
    body.add(coreMesh);

    head.position.set(0, 0.56, 0);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 5), mat);
    head.add(crown);
    body.add(head);

    leftArm.position.set(-0.62, 0.1, 0);
    rightArm.position.set(0.62, 0.1, 0);
    for (const arm of [leftArm, rightArm]) {
      const shard = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), mat);
      arm.add(shard);
    }
    body.add(leftArm, rightArm);

    orbiters = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
      orb.position.set(Math.cos(a) * 0.72, Math.sin(k) * 0.18, Math.sin(a) * 0.72);
      orbiters.add(orb);
    }
    body.add(orbiters);
  } else if (species === 'treant' || species === 'planta_carnivora') {
    const isPlant = species === 'planta_carnivora';
    const barkMat = new THREE.MeshStandardMaterial({
      color: isPlant ? 0x15803d : 0x4f3622,
      map: isPlant ? undefined : textures.barkAlbedo,
      roughness: 0.9,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: isPlant ? 0xa855f7 : 0x22c55e,
      emissive: isPlant ? 0x7e22ce : 0x000000,
      emissiveIntensity: isPlant ? 0.5 : 0,
      roughness: 0.75,
    });
    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), leafMat);
    coreMesh.visible = false;

    if (isPlant) {
      body.position.set(0, 0.55, 0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.85, 7), barkMat);
      body.add(stem, coreMesh);
      head.position.set(0, 0.52, 0.1);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), leafMat);
      bulb.scale.set(1.15, 0.9, 1.25);
      head.add(bulb);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), barkMat);
        petal.position.set(Math.cos(a) * 0.34, 0.22, Math.sin(a) * 0.34);
        petal.rotation.z = -Math.cos(a) * 0.65;
        petal.rotation.x = Math.sin(a) * 0.65;
        head.add(petal);
      }
      body.add(head, leftArm, rightArm);
    } else {
      leftLeg = makeBipedLeg(-0.28, 0.9, 0.16, 0.2, 0.86, barkMat, barkMat);
      rightLeg = makeBipedLeg(0.28, 0.9, 0.16, 0.2, 0.86, barkMat, barkMat);
      group.add(leftLeg, rightLeg);

      body.position.set(0, 0.9, 0);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.1, 8), barkMat);
      trunk.position.y = 0.55;
      body.add(trunk, coreMesh);

      head.position.set(0, 1.15, 0);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), leafMat);
      canopy.position.y = 0.28;
      head.add(canopy);
      body.add(head);

      leftArm.position.set(-0.46, 0.92, 0);
      rightArm.position.set(0.46, 0.92, 0);
      for (const arm of [leftArm, rightArm]) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.88, 6), barkMat);
        branch.position.y = -0.36;
        arm.add(branch);
      }
      body.add(leftArm, rightArm);
    }
  } else {
    // Golem Pedra, Golem Cristal, Titã de Pedra, Gárgula
    const isCrystal = species === 'golem_cristal';
    const isTitan = species === 'tita_pedra';
    const isGargoyle = species === 'gargula';
    const stoneMat = new THREE.MeshStandardMaterial({
      color: isCrystal ? 0x3b82f6 : isTitan ? 0x475569 : isGargoyle ? 0x262936 : 0x64748b,
      map: isCrystal ? undefined : textures.stoneAlbedo,
      roughness: isCrystal ? 0.25 : 0.88,
      metalness: isCrystal ? 0.35 : 0.12,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: isCrystal ? 0x67e8f9 : isTitan ? 0xfbbf24 : isGargoyle ? 0xf97316 : 0x38bdf8,
      emissive: isCrystal ? 0x06b6d4 : isTitan ? 0xd97706 : isGargoyle ? 0xea580c : 0x0284c7,
      emissiveIntensity: 1.7,
    });

    leftLeg = makeBipedLeg(-0.3, 0.9, 0.18, 0.15, 0.86, stoneMat, stoneMat);
    rightLeg = makeBipedLeg(0.3, 0.9, 0.18, 0.15, 0.86, stoneMat, stoneMat);
    group.add(leftLeg, rightLeg);

    body.position.set(0, 0.9, 0);
    const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(isTitan ? 0.65 : 0.52, 0), stoneMat);
    chest.scale.set(1.18, 1.0, 0.92);
    chest.position.y = 0.55;
    body.add(chest);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), glowMat);
    coreMesh.position.set(0, 0.55, 0.44);
    body.add(coreMesh);

    head.position.set(0, 1.08, 0.08);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.38), stoneMat);
    head.add(helm);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), glowMat);
      eye.position.set(sx * 0.1, 0.02, 0.19);
      head.add(eye);
      if (isGargoyle) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 5), stoneMat);
        horn.position.set(sx * 0.16, 0.24, 0);
        horn.rotation.z = -sx * 0.35;
        head.add(horn);
      }
    }
    body.add(head);

    if (isGargoyle) {
      body.add(
        makeWingArm(-1, 0.25, 0.72, 1.15, 0.72, stoneMat, stoneMat),
        makeWingArm(1, 0.25, 0.72, 1.15, 0.72, stoneMat, stoneMat),
      );
    }

    leftArm.position.set(-0.62, 0.76, 0);
    rightArm.position.set(0.62, 0.76, 0);
    for (const arm of [leftArm, rightArm]) {
      const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.24), stoneMat);
      forearm.position.y = -0.34;
      arm.add(shoulder, forearm);
    }
    body.add(leftArm, rightArm);

    if (isCrystal) {
      orbiters = new THREE.Group();
      orbiters.position.y = 0.6;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 5), glowMat);
        shard.position.set(Math.cos(a) * 0.85, 0.15 * Math.sin(k), Math.sin(a) * 0.85);
        orbiters.add(shard);
      }
      body.add(orbiters);
    }
  }

  group.add(body);
  setMonsterShadows(group, true, true);
  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backLeftLeg,
    backRightLeg,
    tail,
    orbiters,
    coreMesh,
    archetype: species as MonsterSpeciesId,
  };
}
