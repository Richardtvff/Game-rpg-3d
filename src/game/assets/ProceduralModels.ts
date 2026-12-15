import * as THREE from 'three';
import {
  AvatarId,
  EnemyArchetype,
  ProceduralCharacterRig,
  ProceduralMonsterRig,
  SkinId,
} from '../types';
import { getSkinConfig } from './CustomizationCatalog';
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
 * Articulated multi-part Hero Avatar builder with 3 distinct silhouettes & 6 PBR Skins.
 * Bottom-center pivot (y = 0).
 */
export function createHeroCharacter(
  textures: TextureBundle,
  avatarId: AvatarId = 'guardian',
  skinId: SkinId = 'aether_steel',
): ProceduralCharacterRig {
  const skin = getSkinConfig(skinId);
  const resolvedAvatar = avatarId === 'custom_glb' ? 'guardian' : avatarId;

  const group = new THREE.Group();
  group.name = `ProceduralHero_${resolvedAvatar}_${skinId}`;

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: skin.armorHex,
    map: textures.armorAlbedo,
    metalness: skin.metalness,
    roughness: skin.roughness,
    clearcoat: 0.35,
  });

  const darkLeatherMat = new THREE.MeshStandardMaterial({
    color: skin.leatherHex,
    roughness: 0.78,
    metalness: 0.08,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: skin.trimHex,
    metalness: 0.9,
    roughness: 0.22,
  });

  const tunicMat = new THREE.MeshStandardMaterial({
    color: skin.tunicHex,
    roughness: 0.85,
    metalness: 0.05,
  });

  const capeMat = new THREE.MeshStandardMaterial({
    color: skin.capeHex,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: skin.glowHex,
    emissive: skin.glowHex,
    emissiveIntensity: 1.9,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Contact grounding shadow
  group.add(makeContactShadowMesh(textures, 0.7));

  // Legs (pivoted at hip y = 0.86)
  const makeLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.86, 0);

    const thighRadius = resolvedAvatar === 'shadow_blade' ? 0.095 : 0.11;
    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(thighRadius, 0.26, 6, 10),
      darkLeatherMat,
    );
    thigh.position.y = -0.22;
    leg.add(thigh);

    const greave = new THREE.Mesh(
      new THREE.CylinderGeometry(
        resolvedAvatar === 'runic_arcanist' ? 0.095 : 0.105,
        0.085,
        0.36,
        10,
      ),
      resolvedAvatar === 'runic_arcanist' ? tunicMat : steelMat,
    );
    greave.position.y = -0.56;
    leg.add(greave);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.13, 0.27),
      darkLeatherMat,
    );
    boot.position.set(0, -0.79, 0.04);
    leg.add(boot);

    return leg;
  };

  const legSpacing = resolvedAvatar === 'shadow_blade' ? 0.145 : 0.16;
  const leftLeg = makeLeg(-legSpacing);
  const rightLeg = makeLeg(legSpacing);
  group.add(leftLeg, rightLeg);

  // Torso group (pivoted at waist y = 0.88)
  const torso = new THREE.Group();
  torso.position.set(0, 0.88, 0);
  group.add(torso);

  const waistBelt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.25, 0.14, 12),
    darkLeatherMat,
  );
  waistBelt.position.y = 0.05;
  torso.add(waistBelt);

  const beltBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.1, 0.05),
    goldTrimMat,
  );
  beltBuckle.position.set(0, 0.05, 0.24);
  torso.add(beltBuckle);

  // Sculpted torso silhouette per Avatar
  if (resolvedAvatar === 'guardian') {
    const chestShape = new THREE.Shape();
    chestShape.moveTo(-0.26, 0);
    chestShape.lineTo(0.26, 0);
    chestShape.lineTo(0.32, 0.44);
    chestShape.lineTo(0.18, 0.56);
    chestShape.lineTo(-0.18, 0.56);
    chestShape.lineTo(-0.32, 0.44);
    chestShape.closePath();

    const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    });
    chestGeo.center();
    const chestPlate = new THREE.Mesh(chestGeo, steelMat);
    chestPlate.position.set(0, 0.34, 0);
    torso.add(chestPlate);
  } else if (resolvedAvatar === 'shadow_blade') {
    const vest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.2, 0.54, 8),
      darkLeatherMat,
    );
    vest.position.set(0, 0.33, 0);
    vest.scale.set(1.05, 1, 0.78);
    torso.add(vest);

    const chestStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.34),
      steelMat,
    );
    chestStrap.position.set(0, 0.36, 0.02);
    chestStrap.rotation.z = 0.45;
    torso.add(chestStrap);
  } else {
    // runic_arcanist
    const robeChest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.56, 10),
      tunicMat,
    );
    robeChest.position.set(0, 0.33, 0);
    torso.add(robeChest);

    const runeCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      visorGlowMat,
    );
    runeCore.position.set(0, 0.38, 0.24);
    torso.add(runeCore);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.04, 6, 14, Math.PI * 1.3),
      goldTrimMat,
    );
    collar.rotation.x = Math.PI / 2.2;
    collar.rotation.z = -Math.PI * 0.65;
    collar.position.set(0, 0.56, -0.02);
    torso.add(collar);
  }

  // Lower skirt / coat tail
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.23,
      resolvedAvatar === 'runic_arcanist' ? 0.42 : 0.31,
      resolvedAvatar === 'runic_arcanist' ? 0.52 : 0.26,
      10,
      1,
      true,
    ),
    tunicMat,
  );
  skirt.position.set(0, resolvedAvatar === 'runic_arcanist' ? -0.22 : -0.09, 0);
  torso.add(skirt);

  // Cape / Split Scarf
  const capeGeo =
    resolvedAvatar === 'shadow_blade'
      ? new THREE.PlaneGeometry(0.36, 0.98, 3, 6)
      : new THREE.PlaneGeometry(0.58, 0.92, 4, 6);
  capeGeo.translate(0, -0.46, 0);
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 0.56, -0.18);
  cape.rotation.x = 0.14;
  torso.add(cape);

  // Head per Avatar
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  torso.add(head);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.12, 10),
    darkLeatherMat,
  );
  neck.position.y = 0.04;
  head.add(neck);

  if (resolvedAvatar === 'guardian') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), steelMat);
    helm.position.y = 0.22;
    helm.scale.set(0.95, 1.08, 1.04);
    head.add(helm);

    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.14, 0.32),
      goldTrimMat,
    );
    crest.position.set(0, 0.41, -0.02);
    head.add(crest);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.055, 0.08),
      visorGlowMat,
    );
    visor.position.set(0, 0.22, 0.19);
    head.add(visor);
  } else if (resolvedAvatar === 'shadow_blade') {
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.44, 7),
      capeMat,
    );
    hood.position.set(0, 0.26, -0.02);
    hood.rotation.x = -0.18;
    head.add(hood);

    const mask = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 10, 10),
      darkLeatherMat,
    );
    mask.position.set(0, 0.2, 0.03);
    head.add(mask);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.03, 0.06),
        visorGlowMat,
      );
      eye.position.set(side * 0.07, 0.22, 0.17);
      eye.rotation.z = side * 0.22;
      head.add(eye);
    }
  } else {
    // runic_arcanist
    const cowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 10),
      tunicMat,
    );
    cowl.position.y = 0.22;
    head.add(cowl);

    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.025, 6, 16),
      goldTrimMat,
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.32;
    head.add(crown);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.04, 0.22, 5),
        goldTrimMat,
      );
      horn.position.set(side * 0.16, 0.42, 0);
      horn.rotation.z = -side * 0.25;
      head.add(horn);
    }

    const gemVisor = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.06, 0),
      visorGlowMat,
    );
    gemVisor.position.set(0, 0.28, 0.18);
    head.add(gemVisor);
  }

  // Arms & Pauldrons
  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, 0.54, 0);

    if (resolvedAvatar === 'guardian') {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
        steelMat,
      );
      pauldron.rotation.z = -side * 0.32;
      pauldron.position.y = 0.03;
      arm.add(pauldron);

      const pauldronTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.02, 6, 14),
        goldTrimMat,
      );
      pauldronTrim.rotation.x = Math.PI / 2;
      pauldronTrim.rotation.y = side * 0.32;
      pauldronTrim.position.y = -0.01;
      arm.add(pauldronTrim);
    } else if (resolvedAvatar === 'shadow_blade') {
      const bladeFin = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.28, 4),
        steelMat,
      );
      bladeFin.rotation.z = -side * 0.7;
      bladeFin.position.set(side * 0.06, 0.05, 0);
      arm.add(bladeFin);
    } else {
      const floatCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.095, 0),
        visorGlowMat,
      );
      floatCrystal.scale.set(0.7, 1.4, 0.7);
      floatCrystal.position.set(side * 0.09, 0.14, 0);
      arm.add(floatCrystal);
    }

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085, 0.22, 6, 8),
      tunicMat,
    );
    upperArm.position.y = -0.18;
    arm.add(upperArm);

    const gauntlet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.072, 0.26, 8),
      steelMat,
    );
    gauntlet.position.y = -0.42;
    arm.add(gauntlet);

    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Offhand Shield / Buckler / Arcane Ward attached to Left Arm
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.1, -0.42, 0.06);
  shieldGroup.rotation.y = -Math.PI / 2;
  leftArm.add(shieldGroup);

  if (resolvedAvatar === 'guardian') {
    const shieldBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.24, 0.05, 6),
      steelMat,
    );
    shieldBase.rotation.x = Math.PI / 2;
    shieldGroup.add(shieldBase);

    const shieldBoss = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      goldTrimMat,
    );
    shieldBoss.position.z = 0.03;
    shieldGroup.add(shieldBoss);
  } else if (resolvedAvatar === 'shadow_blade') {
    const buckler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.16, 0.04, 8),
      steelMat,
    );
    buckler.rotation.x = Math.PI / 2;
    shieldGroup.add(buckler);
  } else {
    const wardRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.025, 6, 18),
      visorGlowMat,
    );
    shieldGroup.add(wardRing);
  }

  // Primary Weapon attached to Right Arm
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.54, 0.08);
  swordGroup.rotation.x = Math.PI / 2.2;
  rightArm.add(swordGroup);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.03, resolvedAvatar === 'runic_arcanist' ? 0.52 : 0.22, 8),
    darkLeatherMat,
  );
  swordGroup.add(grip);

  const crossguard = new THREE.Mesh(
    new THREE.BoxGeometry(resolvedAvatar === 'shadow_blade' ? 0.2 : 0.28, 0.045, 0.06),
    goldTrimMat,
  );
  crossguard.position.y = resolvedAvatar === 'runic_arcanist' ? 0.24 : 0.12;
  swordGroup.add(crossguard);

  const bladeShape = new THREE.Shape();
  if (resolvedAvatar === 'shadow_blade') {
    bladeShape.moveTo(-0.028, 0);
    bladeShape.lineTo(0.032, 0);
    bladeShape.lineTo(0.05, 0.72);
    bladeShape.lineTo(0, 1.02);
    bladeShape.lineTo(-0.02, 0.72);
  } else if (resolvedAvatar === 'runic_arcanist') {
    bladeShape.moveTo(-0.06, 0);
    bladeShape.lineTo(0.06, 0);
    bladeShape.lineTo(0.09, 0.55);
    bladeShape.lineTo(0, 0.92);
    bladeShape.lineTo(-0.09, 0.55);
  } else {
    bladeShape.moveTo(-0.042, 0);
    bladeShape.lineTo(0.042, 0);
    bladeShape.lineTo(0.034, 0.85);
    bladeShape.lineTo(0, 1.05);
    bladeShape.lineTo(-0.034, 0.85);
  }
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  bladeGeo.translate(0, resolvedAvatar === 'runic_arcanist' ? 0.26 : 0.14, -0.009);

  const swordBlade = new THREE.Mesh(
    bladeGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: skin.glowHex,
      emissiveIntensity: 0.9,
      metalness: 0.65,
      roughness: 0.18,
    }),
  );
  swordGroup.add(swordBlade);

  setShadows(group, true, true);

  return {
    group,
    torso,
    head,
    cape,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    swordGroup,
    swordBlade,
    shieldGroup,
    weaponMount: swordGroup,
    helmetMount: head,
  };
}

/**
 * Composite 6-10 part procedural Monster models (no single-primitive enemies).
 */
export function createMonsterModel(
  archetype: EnemyArchetype,
  textures: TextureBundle,
): ProceduralMonsterRig {
  const group = new THREE.Group();
  group.name = `Monster_${archetype}`;

  if (archetype === 'golem') {
    group.add(makeContactShadowMesh(textures, 1.05));

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x525a66,
      map: textures.stoneAlbedo,
      roughnessMap: textures.stoneRoughness,
      roughness: 0.88,
      metalness: 0.12,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.1,
    });

    const makePillarLeg = (x: number): THREE.Group => {
      const leg = new THREE.Group();
      leg.position.set(x, 0.9, 0);
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.3, 0.9, 7),
        stoneMat,
      );
      col.position.y = -0.45;
      leg.add(col);
      return leg;
    };

    const leftLeg = makePillarLeg(-0.38);
    const rightLeg = makePillarLeg(0.38);
    group.add(leftLeg, rightLeg);

    const body = new THREE.Group();
    body.position.set(0, 1.0, 0);
    group.add(body);

    const chest = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.68, 1),
      stoneMat,
    );
    chest.position.y = 0.55;
    chest.scale.set(1.25, 0.95, 0.92);
    body.add(chest);

    const coreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      coreMat,
    );
    coreMesh.position.set(0, 0.56, 0.5);
    body.add(coreMesh);

    const head = new THREE.Group();
    head.position.set(0, 1.15, 0.08);
    body.add(head);

    const skull = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.32, 0.38, 6),
      stoneMat,
    );
    skull.position.y = 0.16;
    head.add(skull);

    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.08), coreMat);
    eye.position.set(0, 0.18, 0.28);
    head.add(eye);

    const makeGolemArm = (side: -1 | 1): THREE.Group => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.92, 0.78, 0);

      const shoulder = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.32, 0),
        stoneMat,
      );
      arm.add(shoulder);

      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.32, 0.95, 6),
        stoneMat,
      );
      forearm.position.y = -0.62;
      arm.add(forearm);

      const fist = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.38, 0.42),
        stoneMat,
      );
      fist.position.y = -1.16;
      arm.add(fist);

      return arm;
    };

    const leftArm = makeGolemArm(-1);
    const rightArm = makeGolemArm(1);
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
      archetype,
    };
  }

  if (archetype === 'stalker') {
    group.add(makeContactShadowMesh(textures, 0.75));

    const chitinMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e1b2e,
      metalness: 0.55,
      roughness: 0.32,
      clearcoat: 0.5,
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x311b47,
      roughness: 0.85,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const clawMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });

    const body = new THREE.Group();
    body.position.set(0, 1.05, 0);
    group.add(body);

    const spine = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 1.15, 6),
      cloakMat,
    );
    spine.rotation.x = Math.PI;
    spine.position.y = 0.05;
    body.add(spine);

    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.16, 0.55, 6),
      chitinMat,
    );
    chest.position.y = 0.45;
    body.add(chest);

    const coreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      clawMat,
    );
    coreMesh.position.set(0, 0.45, 0.24);
    body.add(coreMesh);

    const head = new THREE.Group();
    head.position.set(0, 0.82, 0.08);
    body.add(head);

    const mask = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.42, 5),
      chitinMat,
    );
    mask.rotation.x = Math.PI * 0.45;
    mask.position.set(0, 0.05, 0.08);
    head.add(mask);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.36, 5),
        chitinMat,
      );
      horn.position.set(side * 0.16, 0.22, -0.04);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = -0.3;
      head.add(horn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), clawMat);
      eye.position.set(side * 0.09, 0.07, 0.22);
      head.add(eye);
    }

    const makeStalkerArm = (side: -1 | 1): THREE.Group => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.34, 0.62, 0);

      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.05, 0.55, 6),
        chitinMat,
      );
      limb.position.y = -0.26;
      arm.add(limb);

      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.65, 4),
        clawMat,
      );
      blade.rotation.x = Math.PI * 0.85;
      blade.position.set(0, -0.58, 0.22);
      arm.add(blade);

      return arm;
    };

    const leftArm = makeStalkerArm(-1);
    const rightArm = makeStalkerArm(1);
    body.add(leftArm, rightArm);

    setShadows(group, true, true);
    return {
      group,
      body,
      head,
      leftArm,
      rightArm,
      coreMesh,
      archetype,
    };
  }

  // 'sentinel': Levitating Crystal Construct
  group.add(makeContactShadowMesh(textures, 0.8));

  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.82,
    roughness: 0.2,
  });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 1.4,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
  });

  const body = new THREE.Group();
  body.position.set(0, 1.45, 0);
  group.add(body);

  const coreMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    crystalMat,
  );
  coreMesh.scale.set(0.85, 1.35, 0.85);
  body.add(coreMesh);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.055, 8, 24),
    obsidianMat,
  );
  ring.rotation.x = Math.PI / 2.4;
  body.add(ring);

  const head = new THREE.Group();
  head.position.set(0, 0.65, 0);
  body.add(head);

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.35, 6),
    obsidianMat,
  );
  crown.rotation.x = Math.PI;
  head.add(crown);

  const orbiters = new THREE.Group();
  body.add(orbiters);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const shard = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.42, 4),
      crystalMat,
    );
    shard.position.set(Math.cos(angle) * 0.78, 0, Math.sin(angle) * 0.78);
    shard.rotation.z = Math.PI;
    orbiters.add(shard);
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
    orbiters,
    coreMesh,
    archetype,
  };
}

/**
 * Interactive Ancient Rune Shrine (5-part composite with rotating floating crystal).
 */
export function createRuneShrine(textures: TextureBundle): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  light: THREE.PointLight;
  setPurified: (purified: boolean) => void;
} {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.stoneAlbedo,
    roughnessMap: textures.stoneRoughness,
    roughness: 0.86,
    metalness: 0.1,
  });

  const step1 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.95, 0.28, 8),
    stoneMat,
  );
  step1.position.y = 0.14;
  group.add(step1);

  const step2 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.38, 0.28, 8),
    stoneMat,
  );
  step2.position.y = 0.42;
  group.add(step2);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.62, 1.15, 6),
    stoneMat,
  );
  pedestal.position.y = 1.12;
  group.add(pedestal);

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.7,
    roughness: 0.14,
    metalness: 0.15,
    clearcoat: 1.0,
  });

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    crystalMat,
  );
  crystal.scale.set(0.85, 1.45, 0.85);
  crystal.position.y = 2.35;
  group.add(crystal);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    metalness: 0.75,
    roughness: 0.25,
  });

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.045, 8, 24),
    ringMat,
  );
  ring.position.y = 2.35;
  ring.rotation.x = Math.PI / 2.2;
  group.add(ring);

  const light = new THREE.PointLight(0xf59e0b, 3.2, 11, 1.8);
  light.position.y = 2.45;
  group.add(light);

  setShadows(group, true, true);

  const setPurified = (purified: boolean) => {
    if (purified) {
      crystalMat.color.setHex(0x38bdf8);
      crystalMat.emissive.setHex(0x0284c7);
      ringMat.color.setHex(0x38bdf8);
      ringMat.emissive.setHex(0x0284c7);
      light.color.setHex(0x38bdf8);
      light.intensity = 4.2;
    } else {
      crystalMat.color.setHex(0xf59e0b);
      crystalMat.emissive.setHex(0xd97706);
      ringMat.color.setHex(0xf59e0b);
      ringMat.emissive.setHex(0xd97706);
      light.color.setHex(0xf59e0b);
      light.intensity = 3.2;
    }
  };

  return { group, crystal, ring, light, setPurified };
}

/**
 * Multi-part weathered stone ruin pillar/archway (bottom-center pivot).
 */
export function createRuinPillar(textures: TextureBundle, height = 4.6, broken = false): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b7480,
    map: textures.stoneAlbedo,
    roughnessMap: textures.stoneRoughness,
    roughness: 0.88,
    metalness: 0.06,
  });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.45, 1.45),
    stoneMat,
  );
  plinth.position.y = 0.225;
  group.add(plinth);

  const shaftH = broken ? height * 0.65 : height;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.54, shaftH, 8),
    stoneMat,
  );
  shaft.position.y = 0.45 + shaftH / 2;
  group.add(shaft);

  if (!broken) {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.38, 1.32),
      stoneMat,
    );
    cap.position.y = 0.45 + shaftH + 0.19;
    group.add(cap);

    const runeBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.51, 0.51, 0.18, 8),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      }),
    );
    runeBand.position.y = 0.45 + shaftH * 0.72;
    group.add(runeBand);
  }

  setShadows(group, true, true);
  return group;
}

/**
 * 5-part sculpted Pine Tree with trunk, roots, and 3-tier boughs (bottom-center pivot).
 */
export function createSculptedTree(textures: TextureBundle, scale = 1): THREE.Group {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x6e4e37,
    map: textures.barkAlbedo,
    roughness: 0.92,
    metalness: 0.02,
  });

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x264b33,
    roughness: 0.84,
    metalness: 0.02,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, 2.4, 7),
    barkMat,
  );
  trunk.position.y = 1.2;
  group.add(trunk);

  const tiers = [
    { y: 2.35, r: 1.55, h: 1.85 },
    { y: 3.45, r: 1.2, h: 1.65 },
    { y: 4.45, r: 0.82, h: 1.4 },
  ];

  for (const t of tiers) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(t.r, t.h, 8),
      foliageMat,
    );
    cone.position.y = t.y;
    group.add(cone);
  }

  group.scale.setScalar(scale);
  setShadows(group, true, true);
  return group;
}

/**
 * Faceted Rock Formation (3 clustered boulders).
 */
export function createRockCluster(textures: TextureBundle, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c646d,
    map: textures.stoneAlbedo,
    roughnessMap: textures.stoneRoughness,
    roughness: 0.9,
    metalness: 0.05,
  });

  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), rockMat);
  main.position.y = 0.65;
  main.scale.set(1.2, 0.82, 1.0);
  main.rotation.set(0.2, 0.6, 0.1);
  group.add(main);

  const side1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), rockMat);
  side1.position.set(0.82, 0.36, 0.42);
  side1.rotation.set(0.4, 1.1, 0.2);
  group.add(side1);

  const side2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rockMat);
  side2.position.set(-0.74, 0.3, -0.35);
  side2.rotation.set(0.1, 2.2, 0.3);
  group.add(side2);

  group.scale.setScalar(scale);
  setShadows(group, true, true);
  return group;
}

/**
 * Pickup Orb (Health or Aether Crystal).
 */
export function createPickupCrystal(kind: 'health' | 'aether'): THREE.Group {
  const group = new THREE.Group();
  const isHealth = kind === 'health';
  const colorHex = isHealth ? 0x22c55e : 0x38bdf8;
  const emissiveHex = isHealth ? 0x16a34a : 0x0284c7;

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: 1.5,
      roughness: 0.15,
      metalness: 0.2,
      clearcoat: 1.0,
    }),
  );
  gem.scale.set(0.85, 1.35, 0.85);
  gem.position.y = 0.55;
  group.add(gem);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.025, 6, 18),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.75,
    }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.55;
  group.add(halo);

  return group;
}
