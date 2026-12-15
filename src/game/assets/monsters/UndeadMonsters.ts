import * as THREE from 'three';
import { MonsterSpeciesId, ProceduralMonsterRig } from '../../types';
import { TextureBundle } from '../ProceduralTextures';
import { makeBipedLeg, makeContactShadowMesh, setMonsterShadows } from './monsterHelpers';

export type UndeadMonsterSpecies =
  | 'esqueleto_guerreiro'
  | 'esqueleto_arqueiro'
  | 'zumbi_podre'
  | 'fantasma'
  | 'espectro'
  | 'cavaleiro_corrompido'
  | 'sombra_errante'
  | 'necromante'
  | 'lich';

export function createUndeadMonsterModel(
  textures: TextureBundle,
  species: UndeadMonsterSpecies,
): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = `Monster_${species}`;
  group.add(makeContactShadowMesh(textures, species === 'cavaleiro_corrompido' || species === 'lich' ? 0.92 : 0.74));

  const isEthereal = species === 'fantasma' || species === 'espectro' || species === 'sombra_errante';
  const isMage = species === 'necromante' || species === 'lich';
  const isKnight = species === 'cavaleiro_corrompido';
  const isZombie = species === 'zumbi_podre';

  const boneMat = new THREE.MeshStandardMaterial({
    color: isZombie ? 0x6b7f5e : 0xe5e1d8,
    roughness: 0.72,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: isKnight ? 0x1e1b29 : isMage ? 0x3b0764 : 0x475569,
    map: textures.armorAlbedo,
    metalness: isKnight ? 0.8 : 0.35,
    roughness: isKnight ? 0.35 : 0.6,
  });
  const ghostMat = new THREE.MeshPhysicalMaterial({
    color: species === 'fantasma' ? 0x67e8f9 : species === 'espectro' ? 0x7c3aed : 0x1e1b4b,
    emissive: species === 'fantasma' ? 0x0891b2 : species === 'espectro' ? 0x6d28d9 : 0x312e81,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: species === 'sombra_errante' ? 0.88 : 0.76,
    roughness: 0.25,
  });
  const eyeHex =
    species === 'fantasma'
      ? 0x67e8f9
      : species === 'lich'
        ? 0x38bdf8
        : species === 'espectro' || species === 'necromante'
          ? 0xc084fc
          : 0xef4444;
  const eyeMat = new THREE.MeshStandardMaterial({ color: eyeHex, emissive: eyeHex, emissiveIntensity: 2.1 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e28, map: textures.woodPlankAlbedo, roughness: 0.88 });

  const body = new THREE.Group();
  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  let leftLeg: THREE.Group | undefined;
  let rightLeg: THREE.Group | undefined;
  let orbiters: THREE.Group | undefined;

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);

  if (isEthereal) {
    // Floating Spectral Form (Ghost, Wraith, Shadow Stalker)
    body.position.set(0, 0.95, 0);
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.28, 9), ghostMat);
    cloak.position.y = -0.1;
    body.add(cloak);
    coreMesh.position.set(0, 0.1, 0.22);
    body.add(coreMesh);

    head.position.set(0, 0.62, 0.02);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), ghostMat);
    head.add(skull);
    if (species === 'espectro' || species === 'sombra_errante') {
      const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 7), armorMat);
      cowl.position.set(0, 0.12, -0.03);
      cowl.rotation.x = -0.25;
      head.add(cowl);
    }
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), eyeMat);
      eye.position.set(side * 0.08, 0.02, 0.18);
      head.add(eye);
    }
    body.add(head);

    for (const [side, arm] of [[-1, leftArm], [1, rightArm]] as Array<[-1 | 1, THREE.Group]>) {
      arm.position.set(side * 0.32, 0.42, 0);
      const sleeve = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 6), ghostMat);
      sleeve.position.y = -0.26;
      arm.add(sleeve);

      if (species === 'espectro' && side === 1) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 6), armorMat);
        shaft.rotation.x = Math.PI * 0.42;
        shaft.position.set(0, -0.45, 0.45);
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 4), eyeMat);
        blade.rotation.z = Math.PI * 0.5;
        blade.position.set(-0.22, -0.25, 0.98);
        arm.add(shaft, blade);
      } else if (species === 'sombra_errante') {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.48, 4), eyeMat);
        claw.rotation.x = Math.PI * 0.5;
        claw.position.set(0, -0.48, 0.24);
        arm.add(claw);
      }
    }
    body.add(leftArm, rightArm);

    orbiters = new THREE.Group();
    orbiters.position.y = 0.25;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), eyeMat);
      shard.position.set(Math.cos(a) * 0.72, (k % 2) * 0.18, Math.sin(a) * 0.72);
      orbiters.add(shard);
    }
    body.add(orbiters);
  } else {
    // Biped Skeletons, Zombies, Necromancer, Lich, Corrupted Knight
    const hipY = isKnight ? 0.92 : 0.85;
    leftLeg = makeBipedLeg(-0.15, hipY, isKnight ? 0.1 : 0.055, isKnight ? 0.08 : 0.045, hipY - 0.04, isKnight ? armorMat : boneMat, armorMat);
    rightLeg = makeBipedLeg(0.15, hipY, isKnight ? 0.1 : 0.055, isKnight ? 0.08 : 0.045, hipY - 0.04, isKnight ? armorMat : boneMat, armorMat);
    group.add(leftLeg, rightLeg);

    body.position.set(0, hipY, 0);
    if (isKnight || isMage) {
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.68, 8), armorMat);
      chest.position.y = 0.34;
      body.add(chest);
    } else {
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.58, 6), boneMat);
      spine.position.y = 0.29;
      body.add(spine);
      for (let r = 0; r < 3; r++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.16 - r * 0.015, 0.024, 5, 12), boneMat);
        rib.rotation.x = Math.PI / 2;
        rib.scale.set(1.25, 0.8, 1);
        rib.position.y = 0.28 + r * 0.1;
        body.add(rib);
      }
      if (isZombie) {
        const rag = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.28), armorMat);
        rag.position.y = 0.26;
        body.add(rag);
      }
    }

    coreMesh.position.set(0, 0.36, 0.16);
    body.add(coreMesh);

    if (species === 'esqueleto_arqueiro') {
      const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.46, 7), woodMat);
      quiver.position.set(-0.08, 0.42, -0.22);
      quiver.rotation.z = 0.22;
      body.add(quiver);
    }

    head.position.set(0, 0.64, isZombie ? 0.08 : 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), isKnight ? armorMat : boneMat);
    skull.position.y = 0.18;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.16), isKnight ? armorMat : boneMat);
    jaw.position.set(0, 0.05, 0.04);
    head.add(skull, jaw);

    if (species === 'lich') {
      const crownMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.14, 6), crownMat);
      crown.position.y = 0.36;
      head.add(crown);
    } else if (isKnight) {
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 5), eyeMat);
        horn.position.set(sx * 0.15, 0.34, 0);
        horn.rotation.z = -sx * 0.35;
        head.add(horn);
      }
    } else if (species === 'necromante') {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 7), armorMat);
      hood.position.set(0, 0.28, -0.02);
      hood.rotation.x = -0.22;
      head.add(hood);
    }

    for (const side of [-1, 1]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
      socket.position.set(side * 0.065, 0.18, 0.155);
      head.add(socket);
    }
    body.add(head);

    for (const [side, arm] of [[-1, leftArm], [1, rightArm]] as Array<[-1 | 1, THREE.Group]>) {
      arm.position.set(side * 0.28, 0.54, 0);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), armorMat);
      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(isKnight ? 0.07 : 0.04, isKnight ? 0.06 : 0.035, 0.52, 6),
        isKnight ? armorMat : boneMat,
      );
      bone.position.y = -0.26;
      arm.add(pauldron, bone);

      if (species === 'esqueleto_arqueiro' && side === -1) {
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 6, 14, Math.PI * 1.05), woodMat);
        bow.rotation.z = -Math.PI * 0.52;
        bow.rotation.y = Math.PI * 0.5;
        bow.position.set(0, -0.45, 0.22);
        arm.add(bow);
      } else if (isMage && side === 1) {
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 6), armorMat);
        staff.position.set(0, -0.3, 0.24);
        staff.rotation.x = 0.2;
        const skullGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), eyeMat);
        skullGem.position.set(0, 0.45, 0.36);
        arm.add(staff, skullGem);
      } else if (!isZombie && side === 1) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(isKnight ? 0.08 : 0.05, isKnight ? 1.15 : 0.85, 0.03),
          isKnight ? eyeMat : armorMat,
        );
        blade.rotation.x = Math.PI / 2.1;
        blade.position.set(0, -0.48, 0.44);
        arm.add(blade);
      } else if ((species === 'esqueleto_guerreiro' || isKnight) && side === -1) {
        const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.05, 8), armorMat);
        shield.rotation.z = Math.PI / 2;
        shield.position.set(-0.08, -0.35, 0.08);
        arm.add(shield);
      }
    }
    body.add(leftArm, rightArm);

    if (species === 'lich') {
      orbiters = new THREE.Group();
      orbiters.position.y = 0.4;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), eyeMat);
        shard.position.set(Math.cos(a) * 0.85, 0.1 * Math.sin(k), Math.sin(a) * 0.85);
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
    orbiters,
    coreMesh,
    archetype: species as MonsterSpeciesId,
  };
}
