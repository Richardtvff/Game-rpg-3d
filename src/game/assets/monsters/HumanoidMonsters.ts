import * as THREE from 'three';
import { MonsterSpeciesId, ProceduralMonsterRig } from '../../types';
import { TextureBundle } from '../ProceduralTextures';
import {
  makeBipedLeg,
  makeContactShadowMesh,
  makeWingArm,
  setMonsterShadows,
} from './monsterHelpers';

export type HumanoidMonsterSpecies =
  | 'goblin'
  | 'goblin_arqueiro'
  | 'goblin_xama'
  | 'orc_guerreiro'
  | 'orc_bruto'
  | 'bandido'
  | 'assassino'
  | 'lagarto_guerreiro'
  | 'homen_lagarto_xama'
  | 'harpia'
  | 'minotauro'
  | 'demonio_menor'
  | 'demonio_fogo'
  | 'succubus';

export function createHumanoidMonsterModel(
  textures: TextureBundle,
  species: HumanoidMonsterSpecies,
): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = `Monster_${species}`;
  const isHeavy = species === 'orc_bruto' || species === 'minotauro' || species === 'demonio_fogo';
  group.add(makeContactShadowMesh(textures, isHeavy ? 1.0 : 0.72));

  const isGoblin = species.startsWith('goblin');
  const isOrc = species.startsWith('orc');
  const isLizard = species.startsWith('lagarto') || species === 'homen_lagarto_xama';
  const isDemon = species.startsWith('demonio') || species === 'succubus';
  const isOutlaw = species === 'bandido' || species === 'assassino';

  const skinHex = isGoblin
    ? species === 'goblin_xama'
      ? 0x3b6e4c
      : 0x4d7c3f
    : isOrc
      ? species === 'orc_bruto'
        ? 0x4a5d2e
        : 0x3f6236
      : isLizard
        ? species === 'homen_lagarto_xama'
          ? 0x0f766e
          : 0x2f7a4d
        : species === 'minotauro'
          ? 0x5c3422
          : species === 'harpia'
            ? 0xe2dcd0
            : species === 'demonio_fogo'
              ? 0x7f1d1d
              : isDemon
                ? 0x9f1239
                : isOutlaw
                  ? 0xe2c7a8
                  : 0x64748b;

  const armorHex =
    species === 'goblin_arqueiro'
      ? 0x2f5a38
      : species === 'goblin_xama'
        ? 0x581c87
        : species === 'orc_bruto'
          ? 0x292524
          : species === 'assassino'
            ? 0x1e1b2e
            : species === 'bandido'
              ? 0x6b3a24
              : species === 'harpia'
                ? 0x475569
                : species === 'demonio_fogo'
                  ? 0x1c1917
                  : species === 'succubus'
                    ? 0x3b0764
                    : 0x5c3a21;

  const eyeHex = isDemon || species === 'orc_bruto' || species === 'minotauro'
    ? 0xf43f5e
    : species === 'assassino' || species === 'goblin_xama'
      ? 0xa855f7
      : 0xfef08a;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.72 });
  const armorMat = new THREE.MeshStandardMaterial({
    color: armorHex,
    map: textures.armorAlbedo,
    roughness: 0.68,
    metalness: isOrc || isDemon ? 0.35 : 0.12,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4a30,
    map: textures.woodPlankAlbedo,
    roughness: 0.85,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.28 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: eyeHex, emissive: eyeHex, emissiveIntensity: 1.75 });

  const hipY = isGoblin ? 0.56 : isHeavy ? 0.96 : 0.78;
  const torsoH = isGoblin ? 0.52 : isHeavy ? 0.92 : 0.72;
  const torsoR = isGoblin ? 0.2 : isHeavy ? 0.38 : 0.25;

  const leftLeg = makeBipedLeg(-torsoR * 0.65, hipY, torsoR * 0.32, torsoR * 0.24, hipY - 0.04, skinMat, armorMat);
  const rightLeg = makeBipedLeg(torsoR * 0.65, hipY, torsoR * 0.32, torsoR * 0.24, hipY - 0.04, skinMat, armorMat);
  group.add(leftLeg, rightLeg);

  const body = new THREE.Group();
  body.position.set(0, hipY, 0);
  group.add(body);

  const torsoMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoR * 1.15, torsoR * 0.88, torsoH, 8),
    armorMat,
  );
  torsoMesh.position.y = torsoH * 0.5;
  body.add(torsoMesh);

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);
  coreMesh.position.set(0, torsoH * 0.55, torsoR * 0.95);
  coreMesh.visible = species === 'demonio_fogo' || species === 'goblin_xama';
  body.add(coreMesh);

  // Back Quiver for Archers
  if (species === 'goblin_arqueiro') {
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.45, 7), woodMat);
    quiver.position.set(-0.08, torsoH * 0.62, -torsoR * 1.05);
    quiver.rotation.z = 0.25;
    body.add(quiver);
  }

  // Reptilian or Demon Tail
  let tail: THREE.Group | undefined;
  if (isLizard || isDemon) {
    tail = new THREE.Group();
    tail.position.set(0, 0.14, -torsoR * 0.8);
    const tailCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.85, 6),
      skinMat,
    );
    tailCone.rotation.x = -Math.PI * 0.62;
    tailCone.position.set(0, -0.05, -0.35);
    tail.add(tailCone);
    body.add(tail);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, torsoH + 0.08, 0.04);
  body.add(head);

  const headR = isGoblin ? 0.2 : isHeavy ? 0.27 : 0.21;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(headR, 12, 10), skinMat);
  cranium.position.y = headR * 0.85;
  head.add(cranium);

  if (isGoblin || isLizard) {
    const snout = new THREE.Mesh(
      new THREE.ConeGeometry(headR * 0.35, headR * 1.15, 5),
      skinMat,
    );
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, headR * 0.7, headR * 1.15);
    head.add(snout);
  }

  if (isGoblin) {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 5), skinMat);
      ear.position.set(side * 0.22, 0.18, -0.02);
      ear.rotation.z = -side * 1.15;
      head.add(ear);
    }
  }

  if (isOrc || species === 'minotauro') {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(species === 'minotauro' ? 0.085 : 0.04, species === 'minotauro' ? 0.48 : 0.16, 6),
        hornMat,
      );
      if (species === 'minotauro') {
        horn.position.set(side * 0.26, headR * 1.35, 0.02);
        horn.rotation.z = -side * 0.95;
      } else {
        horn.position.set(side * 0.1, headR * 0.45, headR * 0.9);
        horn.rotation.x = 0.2;
      }
      head.add(horn);
    }
  }

  if (isDemon) {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.4 });
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, species === 'demonio_fogo' ? 0.44 : 0.3, 6),
        hornMat,
      );
      horn.position.set(side * 0.15, headR * 1.55, -0.02);
      horn.rotation.z = -side * 0.4;
      horn.rotation.x = -0.25;
      head.add(horn);
    }
  }

  if (isOutlaw || species === 'goblin_arqueiro') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(headR * 1.25, headR * 1.8, 7), armorMat);
    hood.position.set(0, headR * 1.25, -0.04);
    hood.rotation.x = -0.22;
    head.add(hood);
  }

  if (species === 'goblin_xama' || species === 'homen_lagarto_xama') {
    for (let f = -1; f <= 1; f++) {
      const feather = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.32, 0.02),
        new THREE.MeshStandardMaterial({ color: f === 0 ? 0xfbbf24 : 0xef4444 }),
      );
      feather.position.set(f * 0.1, headR * 1.9, -0.05);
      feather.rotation.z = -f * 0.35;
      head.add(feather);
    }
  }

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eye.position.set(side * (headR * 0.42), headR * 0.9, headR * 0.88);
    head.add(eye);
  }

  // Arms & Weapons / Wings
  const armLen = isGoblin ? 0.42 : isHeavy ? 0.72 : 0.56;
  const shoulderY = torsoH * 0.86;
  const shoulderX = torsoR * 1.22;

  const leftArm = new THREE.Group();
  leftArm.position.set(-shoulderX, shoulderY, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(shoulderX, shoulderY, 0);

  if (species === 'harpia') {
    const featherMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75, side: THREE.DoubleSide });
    leftArm.add(makeWingArm(-1, 0, 0, 1.05, 0.62, featherMat, skinMat));
    rightArm.add(makeWingArm(1, 0, 0, 1.05, 0.62, featherMat, skinMat));
  } else {
    for (const [side, arm] of [[-1, leftArm], [1, rightArm]] as Array<[-1 | 1, THREE.Group]>) {
      if (isHeavy || isOrc) {
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 7), armorMat);
        arm.add(pauldron);
      }
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoR * 0.26, torsoR * 0.22, armLen, 7),
        skinMat,
      );
      limb.position.y = -armLen * 0.5;
      arm.add(limb);

      if (species === 'goblin_arqueiro' && side === -1) {
        // Real Curved Bow in left hand
        const bow = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.032, 6, 14, Math.PI * 1.05),
          woodMat,
        );
        bow.rotation.z = -Math.PI * 0.52;
        bow.rotation.y = Math.PI * 0.5;
        bow.position.set(0, -armLen * 0.9, 0.22);
        arm.add(bow);
      } else if (species === 'goblin_xama' || species === 'homen_lagarto_xama') {
        if (side === 1) {
          const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.35, 6), woodMat);
          staff.position.set(0, -armLen * 0.5, 0.24);
          staff.rotation.x = 0.25;
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), eyeMat);
          orb.position.set(0, -armLen * 0.5 + 0.72, 0.42);
          arm.add(staff, orb);
        }
      } else if (species === 'succubus' && side === 1) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), eyeMat);
        orb.position.set(0, -armLen, 0.22);
        arm.add(orb);
      } else if (species === 'assassino') {
        const dagger = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.52, 4), steelMat);
        dagger.rotation.x = Math.PI * 0.5;
        dagger.position.set(0, -armLen * 0.95, 0.25);
        arm.add(dagger);
      } else if (side === 1) {
        if (isOrc || species === 'minotauro') {
          const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1.05, 6), woodMat);
          haft.rotation.x = Math.PI * 0.45;
          haft.position.set(0, -armLen * 0.85, 0.36);
          const headBlade = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.42, 0.36),
            species === 'orc_bruto' ? armorMat : steelMat,
          );
          headBlade.position.set(0, -armLen * 0.78, 0.78);
          arm.add(haft, headBlade);
        } else if (species === 'demonio_fogo') {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.04), eyeMat);
          blade.rotation.x = Math.PI * 0.45;
          blade.position.set(0, -armLen * 0.9, 0.52);
          arm.add(blade);
        } else if (species === 'goblin') {
          const club = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.03, 0.65, 7), woodMat);
          club.rotation.x = Math.PI / 2.2;
          club.position.set(0, -armLen * 0.92, 0.25);
          arm.add(club);
        } else {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.82, 0.025), steelMat);
          blade.rotation.x = Math.PI * 0.48;
          blade.position.set(0, -armLen * 0.92, 0.38);
          arm.add(blade);
        }
      }
    }
  }

  // Demon Wings on back
  if (isDemon) {
    const wingMat = new THREE.MeshStandardMaterial({
      color: species === 'demonio_fogo' ? 0x991b1b : 0x3b0764,
      emissive: species === 'demonio_fogo' ? 0x7f1d1d : 0x000000,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    });
    body.add(
      makeWingArm(-1, 0.14, torsoH * 0.78, 0.95, 0.65, wingMat, armorMat),
      makeWingArm(1, 0.14, torsoH * 0.78, 0.95, 0.65, wingMat, armorMat),
    );
  }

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
    tail,
    coreMesh,
    archetype: species as MonsterSpeciesId,
  };
}
