import * as THREE from 'three';
import { getMonsterDefinition, resolveMonsterSpeciesId } from '../rpg/MonsterCatalog';
import { MonsterSpeciesId, ProceduralMonsterRig } from '../types';
import { createMonsterModel as createLegacyMonsterModel } from './ProceduralModels';
import { TextureBundle } from './ProceduralTextures';

function setShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function makeContactShadowMesh(textures: TextureBundle, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Monster #1 Showcase: Translucent Gelatinous Slime (and elemental Slime variants).
 * Features flat base at y=0, outer glossy translucent jelly shell, glowing inner core nucleus,
 * internal floating air bubbles, expressive anime eyes with specular catchlights & cheeks!
 */
export function createSlimeModel(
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
        ? { jelly: 0xa855f7, core: 0xd9f99d, emissive: 0x7e22ce, cheek: 0x9333ea }
        : variant === 'slime_eletrico'
          ? { jelly: 0xfacc15, core: 0xe0f2fe, emissive: 0xeab308, cheek: 0xf59e0b }
          : { jelly: 0x38d8f5, core: 0x0ea5e9, emissive: 0x0284c7, cheek: 0xf472b6 };

  const body = new THREE.Group();
  body.position.set(0, 0, 0);
  group.add(body);

  // Sculpted bulbous slime dome (flat grounded underside, slightly tapered crown)
  const domeGeo = new THREE.SphereGeometry(0.66, 22, 16);
  const posAttr = domeGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    if (vy < 0) {
      // Flatten underside gracefully onto ground y = 0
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
    emissiveIntensity: 0.25,
    roughness: 0.1,
    metalness: 0.04,
    transparent: true,
    opacity: 0.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const jellyMesh = new THREE.Mesh(domeGeo, jellyMat);
  body.add(jellyMesh);

  // Inner Glowing Nucleus Core
  const coreMat = new THREE.MeshStandardMaterial({
    color: palette.core,
    emissive: palette.emissive,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), coreMat);
  coreMesh.position.set(0, 0.36, -0.02);
  body.add(coreMesh);

  // Suspended Gel Bubbles
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.55,
    roughness: 0.1,
  });
  const bubbleOffsets: Array<[number, number, number, number]> = [
    [-0.28, 0.44, 0.18, 0.06],
    [0.24, 0.52, -0.14, 0.05],
    [0.14, 0.28, 0.26, 0.045],
    [-0.18, 0.62, -0.1, 0.04],
  ];
  for (const [bx, by, bz, br] of bubbleOffsets) {
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(br, 8, 8), bubbleMat);
    bubble.position.set(bx, by, bz);
    body.add(bubble);
  }

  // Expressive Eyes + Catchlights + Cheeks
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.54);
  body.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.15,
    metalness: 0.2,
  });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshBasicMaterial({
    color: palette.cheek,
    transparent: true,
    opacity: 0.55,
  });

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
    cheek.position.set(side * 0.31, -0.05, 0.0);
    head.add(cheek);
  }

  // Fire crest crystals for Slime de Fogo
  if (variant === 'slime_fogo') {
    for (let k = 0; k < 3; k++) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 5), coreMat);
      flame.position.set((k - 1) * 0.16, 0.88 - Math.abs(k - 1) * 0.08, -0.06);
      flame.rotation.z = -(k - 1) * 0.28;
      body.add(flame);
    }
  }

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  body.add(leftArm, rightArm);

  setShadows(group, true, true);
  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    coreMesh,
    jellyMesh,
    archetype: variant,
  };
}

/**
 * Monster #5: Quadruped Lobo Selvagem (Wild Wolf) with articulated 4 legs, bushy tail, snout & ears.
 */
export function createWolfModel(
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
    color: isShadow ? 0x3b3355 : 0xcbd5e1,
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
  body.add(chest);

  const flanks = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.42, 6, 10), furMat);
  flanks.rotation.x = Math.PI / 2;
  flanks.position.set(0, 0.02, -0.28);
  body.add(flanks);

  const ruff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), bellyMat);
  ruff.scale.set(1.0, 0.95, 0.75);
  ruff.position.set(0, 0.12, 0.36);
  body.add(ruff);

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), eyeMat);
  coreMesh.position.set(0, 0.12, 0.48);
  coreMesh.visible = false;
  body.add(coreMesh);

  // Articulated Head + Snout + Ears
  const head = new THREE.Group();
  head.position.set(0, 0.26, 0.56);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), furMat);
  cranium.scale.set(0.95, 0.9, 1.1);
  head.add(cranium);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), bellyMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.28);
  head.add(snout);

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }),
  );
  nose.position.set(0, -0.03, 0.45);
  head.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 5), furMat);
    ear.position.set(side * 0.13, 0.21, -0.04);
    ear.rotation.z = -side * 0.24;
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), eyeMat);
    eye.position.set(side * 0.095, 0.05, 0.18);
    head.add(eye);
  }

  // Tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.58);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 7), furMat);
  tailMesh.rotation.x = -Math.PI * 0.65;
  tailMesh.position.set(0, -0.08, -0.24);
  tail.add(tailMesh);
  body.add(tail);

  const makePawLeg = (x: number, z: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(x, -0.04, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.64, 7), furMat);
    upper.position.y = -0.32;
    leg.add(upper);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 7), bellyMat);
    paw.scale.set(0.95, 0.65, 1.35);
    paw.position.set(0, -0.64, 0.04);
    leg.add(paw);
    return leg;
  };

  const leftLeg = makePawLeg(-0.18, 0.34);
  const rightLeg = makePawLeg(0.18, 0.34);
  const backLeftLeg = makePawLeg(-0.17, -0.4);
  const backRightLeg = makePawLeg(0.17, -0.4);
  body.add(leftLeg, rightLeg, backLeftLeg, backRightLeg);

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  body.add(leftArm, rightArm);

  setShadows(group, true, true);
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

/**
 * Monster #10: Goblin Saqueador with pointy ears, goblin nose, armor scraps & spiked club.
 */
export function createGoblinModel(textures: TextureBundle): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = 'Monster_goblin';
  group.add(makeContactShadowMesh(textures, 0.65));

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.72 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.86 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xeab308,
    emissiveIntensity: 1.4,
  });

  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.56, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.52, 7), skinMat);
    shin.position.y = -0.26;
    leg.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.2), leatherMat);
    foot.position.set(0, -0.52, 0.04);
    leg.add(foot);
    return leg;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  group.add(leftLeg, rightLeg);

  const body = new THREE.Group();
  body.position.set(0, 0.56, 0);
  group.add(body);

  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.52, 8), leatherMat);
  torsoMesh.position.y = 0.26;
  body.add(torsoMesh);

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), eyeMat);
  coreMesh.position.set(0, 0.28, 0.2);
  body.add(coreMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.58, 0.04);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), skinMat);
  cranium.position.y = 0.16;
  head.add(cranium);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), skinMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.13, 0.22);
  head.add(snout);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 5), skinMat);
    ear.position.set(side * 0.22, 0.18, -0.02);
    ear.rotation.z = -side * 1.15;
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eye.position.set(side * 0.08, 0.18, 0.17);
    head.add(eye);
  }

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 0.44, 0);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.42, 7), skinMat);
    limb.position.y = -0.2;
    arm.add(limb);

    if (side === 1) {
      const club = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.03, 0.62, 7),
        new THREE.MeshStandardMaterial({
          color: 0x6b4a30,
          map: textures.woodPlankAlbedo,
          roughness: 0.9,
        }),
      );
      club.rotation.x = Math.PI / 2.2;
      club.position.set(0, -0.4, 0.22);
      arm.add(club);
    }
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  setShadows(group, true, true);
  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    coreMesh,
    archetype: 'goblin',
  };
}

/**
 * Monster #15: Esqueleto Guerreiro with skull, ribcage, sword & rusted shield.
 */
export function createSkeletonWarriorModel(textures: TextureBundle): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = 'Monster_esqueleto_guerreiro';
  group.add(makeContactShadowMesh(textures, 0.72));

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe5e1d8, roughness: 0.7 });
  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.armorAlbedo,
    metalness: 0.72,
    roughness: 0.42,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.0,
  });

  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.85, 0);
    const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.78, 6), boneMat);
    femur.position.y = -0.39;
    leg.add(femur);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.22), rustMat);
    boot.position.set(0, -0.8, 0.04);
    leg.add(boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  group.add(leftLeg, rightLeg);

  const body = new THREE.Group();
  body.position.set(0, 0.86, 0);
  group.add(body);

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

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), eyeMat);
  coreMesh.position.set(0, 0.36, 0.12);
  body.add(coreMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.64, 0);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), boneMat);
  skull.position.y = 0.18;
  head.add(skull);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.16), boneMat);
  jaw.position.set(0, 0.05, 0.04);
  head.add(jaw);

  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    socket.position.set(side * 0.06, 0.18, 0.15);
    head.add(socket);
  }

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.26, 0.52, 0);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), rustMat);
    arm.add(pauldron);
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.035, 0.5, 6), boneMat);
    bone.position.y = -0.25;
    arm.add(bone);

    if (side === 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.025), rustMat);
      blade.rotation.x = Math.PI / 2.1;
      blade.position.set(0, -0.48, 0.42);
      arm.add(blade);
    } else {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.04, 8), rustMat);
      shield.rotation.z = Math.PI / 2;
      shield.position.set(-0.08, -0.35, 0.08);
      arm.add(shield);
    }
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  setShadows(group, true, true);
  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    coreMesh,
    archetype: 'esqueleto_guerreiro',
  };
}

/**
 * Dispatcher creating procedural monster models for any of the 50 species.
 */
export function createMonsterBySpecies(
  speciesId: MonsterSpeciesId,
  textures: TextureBundle,
): ProceduralMonsterRig {
  const resolved = resolveMonsterSpeciesId(speciesId);
  const def = getMonsterDefinition(resolved);

  let rig: ProceduralMonsterRig;
  if (
    resolved === 'slime' ||
    resolved === 'slime_fogo' ||
    resolved === 'slime_venenoso' ||
    resolved === 'slime_eletrico'
  ) {
    rig = createSlimeModel(textures, resolved);
  } else if (resolved === 'lobo_selvagem' || resolved === 'lobo_sombrio') {
    rig = createWolfModel(textures, resolved === 'lobo_sombrio');
  } else if (resolved === 'goblin' || resolved === 'goblin_arqueiro' || resolved === 'goblin_xama') {
    rig = createGoblinModel(textures);
  } else if (resolved === 'esqueleto_guerreiro' || resolved === 'esqueleto_arqueiro') {
    rig = createSkeletonWarriorModel(textures);
  } else if (def.aiBehavior === 'ranged_caster') {
    rig = createLegacyMonsterModel('sentinel', textures);
  } else if (def.aiBehavior === 'heavy_melee') {
    rig = createLegacyMonsterModel('golem', textures);
  } else {
    rig = createLegacyMonsterModel('stalker', textures);
  }

  rig.archetype = resolved;
  if (Math.abs(def.sizeScale - 1) > 0.01) {
    rig.group.scale.setScalar(def.sizeScale);
  }
  return rig;
}
