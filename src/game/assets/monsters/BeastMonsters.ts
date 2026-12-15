import * as THREE from 'three';
import { MonsterSpeciesId, ProceduralMonsterRig } from '../../types';
import { TextureBundle } from '../ProceduralTextures';
import {
  makeContactShadowMesh,
  makeQuadrupedLeg,
  makeWingArm,
  setMonsterShadows,
} from './monsterHelpers';

export function createWolfFamilyModel(
  textures: TextureBundle,
  isShadow = false,
): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = isShadow ? 'Monster_lobo_sombrio' : 'Monster_lobo_selvagem';
  group.add(makeContactShadowMesh(textures, 0.95));

  const furMat = new THREE.MeshStandardMaterial({
    color: isShadow ? 0x262638 : 0x64748b,
    roughness: 0.86,
    metalness: 0.06,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: isShadow ? 0x4c1d95 : 0xcbd5e1,
    roughness: 0.88,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: isShadow ? 0xf43f5e : 0xfbbf24,
    emissive: isShadow ? 0xe11d48 : 0xf59e0b,
    emissiveIntensity: 1.9,
  });

  const body = new THREE.Group();
  body.position.set(0, 0.72, 0);
  group.add(body);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.44, 6, 10), furMat);
  chest.rotation.x = Math.PI / 2;
  chest.position.set(0, 0.06, 0.14);
  const flanks = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.42, 6, 10), furMat);
  flanks.rotation.x = Math.PI / 2;
  flanks.position.set(0, 0.02, -0.28);
  const ruff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), bellyMat);
  ruff.scale.set(1.0, 0.95, 0.75);
  ruff.position.set(0, 0.12, 0.36);
  body.add(chest, flanks, ruff);

  if (isShadow) {
    for (let s = 0; s < 3; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), bellyMat);
      spike.position.set(0, 0.32 - s * 0.04, 0.15 - s * 0.24);
      spike.rotation.x = -0.35;
      body.add(spike);
    }
  }

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);
  coreMesh.position.set(0, 0.12, 0.48);
  coreMesh.visible = false;
  body.add(coreMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.26, 0.56);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), furMat);
  cranium.scale.set(0.95, 0.9, 1.1);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), bellyMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.28);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }),
  );
  nose.position.set(0, -0.03, 0.45);
  head.add(cranium, snout, nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 5), furMat);
    ear.position.set(side * 0.13, 0.21, -0.04);
    ear.rotation.z = -side * 0.24;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), eyeMat);
    eye.position.set(side * 0.095, 0.05, 0.18);
    head.add(ear, eye);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.58);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 7), furMat);
  tailMesh.rotation.x = -Math.PI * 0.65;
  tailMesh.position.set(0, -0.08, -0.24);
  tail.add(tailMesh);
  body.add(tail);

  const leftLeg = makeQuadrupedLeg(-0.18, 0.34, -0.04, 0.075, 0.64, furMat, bellyMat);
  const rightLeg = makeQuadrupedLeg(0.18, 0.34, -0.04, 0.075, 0.64, furMat, bellyMat);
  const backLeftLeg = makeQuadrupedLeg(-0.17, -0.4, -0.04, 0.075, 0.64, furMat, bellyMat);
  const backRightLeg = makeQuadrupedLeg(0.17, -0.4, -0.04, 0.075, 0.64, furMat, bellyMat);
  body.add(leftLeg, rightLeg, backLeftLeg, backRightLeg);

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
    leftLeg,
    rightLeg,
    backLeftLeg,
    backRightLeg,
    tail,
    coreMesh,
    archetype: isShadow ? 'lobo_sombrio' : 'lobo_selvagem',
  };
}

export function createBoarModel(textures: TextureBundle): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = 'Monster_javali_selvagem';
  group.add(makeContactShadowMesh(textures, 0.92));

  const hideMat = new THREE.MeshStandardMaterial({ color: 0x5b3b29, roughness: 0.9 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.92 });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.6 });

  const body = new THREE.Group();
  body.position.set(0, 0.56, 0);
  group.add(body);

  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.58, 6, 10), hideMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.scale.set(1.05, 1.0, 1.0);
  body.add(barrel);

  for (let i = 0; i < 4; i++) {
    const bristle = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 5), maneMat);
    bristle.position.set(0, 0.4, 0.32 - i * 0.22);
    bristle.rotation.x = -0.3;
    body.add(bristle);
  }

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), eyeMat);
  coreMesh.visible = false;
  body.add(coreMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.08, 0.56);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), hideMat);
  skull.scale.set(0.98, 0.92, 1.15);
  const snoutDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 8), maneMat);
  snoutDisc.rotation.x = Math.PI / 2;
  snoutDisc.position.set(0, -0.05, 0.29);
  head.add(skull, snoutDisc);

  for (const sx of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 6), tuskMat);
    tusk.position.set(sx * 0.15, -0.04, 0.3);
    tusk.rotation.set(0.45, 0, -sx * 0.4);
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.1), hideMat);
    ear.position.set(sx * 0.22, 0.2, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eye.position.set(sx * 0.16, 0.07, 0.2);
    head.add(tusk, ear, eye);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.52);
  const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 5), maneMat);
  tMesh.rotation.x = -0.9;
  tail.add(tMesh);
  body.add(tail);

  const leftLeg = makeQuadrupedLeg(-0.22, 0.32, -0.1, 0.08, 0.45, hideMat, maneMat);
  const rightLeg = makeQuadrupedLeg(0.22, 0.32, -0.1, 0.08, 0.45, hideMat, maneMat);
  const backLeftLeg = makeQuadrupedLeg(-0.22, -0.36, -0.1, 0.08, 0.45, hideMat, maneMat);
  const backRightLeg = makeQuadrupedLeg(0.22, -0.36, -0.1, 0.08, 0.45, hideMat, maneMat);
  body.add(leftLeg, rightLeg, backLeftLeg, backRightLeg);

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
    leftLeg,
    rightLeg,
    backLeftLeg,
    backRightLeg,
    tail,
    coreMesh,
    archetype: 'javali_selvagem',
  };
}

export function createBatOrSpiderOrScorpionModel(
  textures: TextureBundle,
  species: 'morcego_gigante' | 'aranha_gigante' | 'escorpiao_gigante' | 'serpente_gigante' | 'verme_subterraneo' | 'hidra' | 'wyvern' | 'grifo' | 'behemoth',
): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = `Monster_${species}`;
  group.add(makeContactShadowMesh(textures, species === 'behemoth' || species === 'hidra' ? 1.45 : 1.0));

  const body = new THREE.Group();
  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  let leftLeg: THREE.Group | undefined;
  let rightLeg: THREE.Group | undefined;
  let backLeftLeg: THREE.Group | undefined;
  let backRightLeg: THREE.Group | undefined;
  let tail: THREE.Group | undefined;

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.7,
  });
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), coreMat);
  coreMesh.visible = false;

  if (species === 'morcego_gigante') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0x3b2d4a, roughness: 0.85 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x1f162a, roughness: 0.78, side: THREE.DoubleSide });
    body.position.set(0, 1.35, 0);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 8), furMat);
    body.add(torso, coreMesh);

    head.position.set(0, 0.34, 0.12);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), furMat);
    head.add(skull);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), furMat);
      ear.position.set(sx * 0.13, 0.24, 0);
      ear.rotation.z = -sx * 0.25;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), coreMat);
      eye.position.set(sx * 0.08, 0.04, 0.17);
      head.add(ear, eye);
    }
    body.add(head);

    const wLeft = makeWingArm(-1, 0.18, 0.18, 1.15, 0.65, wingMat, furMat);
    const wRight = makeWingArm(1, 0.18, 0.18, 1.15, 0.65, wingMat, furMat);
    leftArm.add(wLeft);
    rightArm.add(wRight);
    body.add(leftArm, rightArm);
  } else if (species === 'aranha_gigante') {
    const carapaceMat = new THREE.MeshStandardMaterial({ color: 0x1e2029, roughness: 0.55, metalness: 0.15 });
    const venomMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x7e22ce, emissiveIntensity: 0.9 });
    body.position.set(0, 0.55, 0);

    const cephalo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), carapaceMat);
    cephalo.scale.set(1.1, 0.75, 1.1);
    cephalo.position.set(0, 0, 0.25);
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), carapaceMat);
    abdomen.scale.set(1.0, 0.85, 1.3);
    abdomen.position.set(0, 0.15, -0.48);
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), venomMat);
    stripe.position.set(0, 0.42, -0.5);
    body.add(cephalo, abdomen, stripe, coreMesh);

    head.position.set(0, 0.04, 0.56);
    for (let e = -1; e <= 1; e++) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), coreMat);
      eye.position.set(e * 0.09, 0.06, 0.04);
      head.add(eye);
    }
    body.add(head);

    // 8 jointed spider legs
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const leg = new THREE.Group();
        leg.position.set(sx * 0.26, 0, 0.28 - i * 0.2);
        const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.65, 6), carapaceMat);
        femur.rotation.z = -sx * 1.1;
        femur.position.set(sx * 0.28, 0.14, 0);
        const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.72, 6), carapaceMat);
        tibia.rotation.z = sx * 0.35;
        tibia.position.set(sx * 0.62, -0.22, 0);
        leg.add(femur, tibia);
        if (i === 0 && sx === -1) leftLeg = leg;
        else if (i === 0 && sx === 1) rightLeg = leg;
        else if (i === 2 && sx === -1) backLeftLeg = leg;
        else if (i === 2 && sx === 1) backRightLeg = leg;
        body.add(leg);
      }
    }
    body.add(leftArm, rightArm);
  } else if (species === 'escorpiao_gigante') {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45, metalness: 0.3 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 1.2 });
    body.position.set(0, 0.48, 0);

    const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.95), shellMat);
    body.add(thorax, coreMesh);

    head.position.set(0, 0.08, 0.52);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), tipMat);
      eye.position.set(sx * 0.12, 0.06, 0.04);
      head.add(eye);
    }
    body.add(head);

    // Pincer Arms
    for (const sx of [-1, 1]) {
      const arm = sx === -1 ? leftArm : rightArm;
      arm.position.set(sx * 0.38, 0.05, 0.42);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.55, 6), shellMat);
      forearm.rotation.x = Math.PI / 2;
      forearm.position.set(sx * 0.08, 0, 0.25);
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), shellMat);
      claw.scale.set(0.85, 0.65, 1.45);
      claw.position.set(sx * 0.1, 0, 0.58);
      arm.add(forearm, claw);
      body.add(arm);
    }

    // Curved Articulated Stinger Tail
    tail = new THREE.Group();
    tail.position.set(0, 0.12, -0.45);
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.14 - s * 0.015, 7, 7), shellMat);
      const ang = s * 0.52;
      seg.position.set(0, Math.sin(ang) * 0.55 + s * 0.14, -Math.cos(ang) * 0.35 + s * 0.12);
      tail.add(seg);
    }
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), tipMat);
    stinger.rotation.x = Math.PI * 0.65;
    stinger.position.set(0, 1.05, 0.18);
    tail.add(stinger);
    body.add(tail);

    leftLeg = makeQuadrupedLeg(-0.34, 0.2, -0.05, 0.06, 0.42, shellMat, shellMat);
    rightLeg = makeQuadrupedLeg(0.34, 0.2, -0.05, 0.06, 0.42, shellMat, shellMat);
    backLeftLeg = makeQuadrupedLeg(-0.34, -0.25, -0.05, 0.06, 0.42, shellMat, shellMat);
    backRightLeg = makeQuadrupedLeg(0.34, -0.25, -0.05, 0.06, 0.42, shellMat, shellMat);
    body.add(leftLeg, rightLeg, backLeftLeg, backRightLeg);
  } else if (species === 'serpente_gigante' || species === 'verme_subterraneo') {
    const isWorm = species === 'verme_subterraneo';
    const scaleMat = new THREE.MeshStandardMaterial({
      color: isWorm ? 0x7c2d12 : 0x15803d,
      roughness: 0.62,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: isWorm ? 0xfb923c : 0xa3e635,
      emissive: isWorm ? 0xea580c : 0x000000,
      emissiveIntensity: isWorm ? 0.6 : 0,
      roughness: 0.7,
    });
    body.position.set(0, 0.3, 0);

    for (let s = 0; s < 6; s++) {
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(0.36 - s * 0.035, 10, 10),
        s % 2 === 0 ? scaleMat : bellyMat,
      );
      seg.position.set(Math.sin(s * 0.9) * 0.28, s === 0 ? 0.45 : 0.05, 0.35 - s * 0.36);
      body.add(seg);
    }
    body.add(coreMesh, leftArm, rightArm);

    head.position.set(0, 0.85, 0.48);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), scaleMat);
    skull.scale.set(1.1, 0.8, 1.35);
    head.add(skull);
    if (!isWorm) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.62, 0.12), bellyMat);
      hood.position.set(0, -0.1, -0.08);
      head.add(hood);
    } else {
      for (let t = 0; t < 4; t++) {
        const a = (t / 4) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), bellyMat);
        tooth.rotation.x = Math.PI / 2;
        tooth.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.34);
        head.add(tooth);
      }
    }
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), coreMat);
      eye.position.set(sx * 0.15, 0.06, 0.22);
      head.add(eye);
    }
    body.add(head);
  } else if (species === 'hidra') {
    // 3-Headed Swamp Hydra
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.55 });
    const crestMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x4d7c0f, emissiveIntensity: 0.65 });
    body.position.set(0, 0.78, 0);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), scaleMat);
    torso.scale.set(1.1, 0.88, 1.45);
    body.add(torso, coreMesh);

    head.position.set(0, 0.7, 0.65);
    for (const offset of [-0.55, 0, 0.55]) {
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 8), scaleMat);
      neck.position.set(offset, -0.18, -0.12);
      neck.rotation.z = -offset * 0.35;
      neck.rotation.x = 0.28;
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.48), scaleMat);
      skull.position.set(offset * 1.18, 0.35 + (offset === 0 ? 0.15 : 0), 0.15);
      const frill = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 4), crestMat);
      frill.rotation.x = -Math.PI / 2;
      frill.position.set(offset * 1.18, 0.45 + (offset === 0 ? 0.15 : 0), -0.05);
      head.add(neck, skull, frill);
    }
    body.add(head);

    tail = new THREE.Group();
    tail.position.set(0, -0.05, -0.82);
    const tCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.15, 7), scaleMat);
    tCone.rotation.x = -Math.PI * 0.55;
    tCone.position.set(0, 0, -0.5);
    tail.add(tCone);
    body.add(tail);

    leftLeg = makeQuadrupedLeg(-0.42, 0.38, -0.12, 0.14, 0.66, scaleMat, scaleMat);
    rightLeg = makeQuadrupedLeg(0.42, 0.38, -0.12, 0.14, 0.66, scaleMat, scaleMat);
    backLeftLeg = makeQuadrupedLeg(-0.42, -0.45, -0.12, 0.14, 0.66, scaleMat, scaleMat);
    backRightLeg = makeQuadrupedLeg(0.42, -0.45, -0.12, 0.14, 0.66, scaleMat, scaleMat);
    body.add(leftLeg, rightLeg, backLeftLeg, backRightLeg, leftArm, rightArm);
  } else if (species === 'wyvern' || species === 'grifo') {
    const isGriffin = species === 'grifo';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isGriffin ? 0xd97706 : 0x334155,
      roughness: 0.72,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: isGriffin ? 0xfef3c7 : 0x475569,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 });

    body.position.set(0, 0.95, 0);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 6, 10), bodyMat);
    chest.rotation.x = Math.PI * 0.38;
    body.add(chest, coreMesh);

    head.position.set(0, 0.58, 0.48);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), isGriffin ? wingMat : bodyMat);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), isGriffin ? beakMat : bodyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.02, 0.28);
    head.add(skull, snout);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 5), bodyMat);
      horn.position.set(sx * 0.14, 0.2, -0.08);
      horn.rotation.z = -sx * 0.35;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), coreMat);
      eye.position.set(sx * 0.11, 0.05, 0.19);
      head.add(horn, eye);
    }
    body.add(head);

    const wL = makeWingArm(-1, 0.26, 0.24, 1.35, 0.78, wingMat, bodyMat);
    const wR = makeWingArm(1, 0.26, 0.24, 1.35, 0.78, wingMat, bodyMat);
    leftArm.add(wL);
    rightArm.add(wR);
    body.add(leftArm, rightArm);

    tail = new THREE.Group();
    tail.position.set(0, -0.15, -0.46);
    const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 6), bodyMat);
    tMesh.rotation.x = -Math.PI * 0.6;
    tMesh.position.set(0, -0.08, -0.4);
    tail.add(tMesh);
    body.add(tail);

    leftLeg = makeQuadrupedLeg(-0.22, 0.05, -0.22, 0.1, 0.72, bodyMat, beakMat);
    rightLeg = makeQuadrupedLeg(0.22, 0.05, -0.22, 0.1, 0.72, bodyMat, beakMat);
    body.add(leftLeg, rightLeg);
  } else {
    // Behemoth Colossal
    const hideMat = new THREE.MeshStandardMaterial({ color: 0x3b2628, roughness: 0.85 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 });
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.8,
    });
    body.position.set(0, 1.05, 0);

    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), hideMat);
    torso.scale.set(1.12, 0.92, 1.45);
    body.add(torso, coreMesh);

    for (let s = 0; s < 4; s++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 5), plateMat);
      crest.position.set(0, 0.65 - s * 0.05, 0.45 - s * 0.35);
      crest.rotation.x = -0.35;
      body.add(crest);
    }

    head.position.set(0, 0.25, 0.95);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.62), plateMat);
    head.add(skull);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.68, 6), magmaMat);
      horn.position.set(sx * 0.3, 0.28, 0.18);
      horn.rotation.set(0.65, 0, -sx * 0.45);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), magmaMat);
      eye.position.set(sx * 0.18, 0.06, 0.32);
      head.add(horn, eye);
    }
    body.add(head);

    leftLeg = makeQuadrupedLeg(-0.46, 0.45, -0.25, 0.2, 0.82, hideMat, plateMat);
    rightLeg = makeQuadrupedLeg(0.46, 0.45, -0.25, 0.2, 0.82, hideMat, plateMat);
    backLeftLeg = makeQuadrupedLeg(-0.46, -0.5, -0.25, 0.2, 0.82, hideMat, plateMat);
    backRightLeg = makeQuadrupedLeg(0.46, -0.5, -0.25, 0.2, 0.82, hideMat, plateMat);
    body.add(leftLeg, rightLeg, backLeftLeg, backRightLeg, leftArm, rightArm);
  }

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
    coreMesh,
    archetype: species as MonsterSpeciesId,
  };
}
