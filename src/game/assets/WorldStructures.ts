import * as THREE from 'three';
import { TextureBundle } from './ProceduralTextures';

function setShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function makeHouseMaterials(textures: TextureBundle, roofHex: number, wallHex = 0xe9e1cf) {
  return {
    stoneMat: new THREE.MeshStandardMaterial({
      color: 0x6c7582,
      map: textures.stoneAlbedo,
      roughnessMap: textures.stoneRoughness,
      roughness: 0.88,
      metalness: 0.08,
    }),
    plasterMat: new THREE.MeshStandardMaterial({
      color: wallHex,
      map: textures.plasterAlbedo,
      roughness: 0.86,
      metalness: 0.02,
    }),
    timberMat: new THREE.MeshStandardMaterial({
      color: 0x4c3423,
      map: textures.woodPlankAlbedo,
      roughness: 0.86,
      metalness: 0.04,
    }),
    darkTimberMat: new THREE.MeshStandardMaterial({
      color: 0x332216,
      map: textures.barkAlbedo,
      roughness: 0.9,
    }),
    roofMat: new THREE.MeshStandardMaterial({
      color: roofHex,
      map: textures.roofTileAlbedo,
      roughness: 0.74,
      metalness: 0.08,
    }),
    brassMat: new THREE.MeshStandardMaterial({
      color: 0xd9a74a,
      metalness: 0.88,
      roughness: 0.25,
    }),
    ironMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.32,
    }),
    windowGlowMat: new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
  };
}

function addFramedWindow(
  parent: THREE.Group,
  mats: ReturnType<typeof makeHouseMaterials>,
  x: number,
  y: number,
  z: number,
  rotY = 0,
) {
  const win = new THREE.Group();
  win.position.set(x, y, z);
  win.rotation.y = rotY;

  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.9, 0.08), mats.windowGlowMat);
  win.add(glass);

  // Mullion crossbars
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.94, 0.11), mats.darkTimberMat);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.11), mats.darkTimberMat);
  win.add(vBar, hBar);

  // Outer timber frame & sill
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.1, 0.22), mats.timberMat);
  sill.position.y = -0.48;
  win.add(sill);

  for (const sx of [-1, 1]) {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.08), mats.timberMat);
    shutter.position.set(sx * 0.56, 0, 0.04);
    shutter.rotation.y = -sx * 0.18;
    win.add(shutter);
  }

  parent.add(win);
}

function addCrateAndBarrelCluster(
  parent: THREE.Group,
  mats: ReturnType<typeof makeHouseMaterials>,
  x: number,
  z: number,
) {
  const cluster = new THREE.Group();
  cluster.position.set(x, 0, z);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), mats.timberMat);
  crate.position.set(0, 0.36, 0);
  crate.rotation.y = 0.22;
  cluster.add(crate);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.82, 10), mats.timberMat);
  barrel.position.set(0.74, 0.41, 0.12);
  cluster.add(barrel);

  for (const h of [0.2, 0.62]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 12), mats.ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(0.74, h, 0.12);
    cluster.add(hoop);
  }

  parent.add(cluster);
}

/**
 * Rich Multi-Part Architectural Medieval House (bottom-center pivot).
 * Includes stone plinth, corner timber posts, cross-beams, overhanging gable roof,
 * stone steps, recessed framed door with brass handle, shuttered windows, chimney & porch props.
 */
export function createArchitecturalBuilding(
  textures: TextureBundle,
  options?: {
    scale?: number;
    roofHex?: number;
    wallHex?: number;
    width?: number;
    depth?: number;
    stories?: 1 | 2;
    addProps?: boolean;
  },
): THREE.Group {
  const group = new THREE.Group();
  const w = options?.width ?? 5.0;
  const d = options?.depth ?? 5.6;
  const stories = options?.stories ?? 1;
  const wallH = stories === 2 ? 4.3 : 2.55;
  const roofHex = options?.roofHex ?? 0x8a3426;
  const mats = makeHouseMaterials(textures, roofHex, options?.wallHex ?? 0xe9e1cf);

  // 1. Stepped Stone Foundation Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.85, d + 0.44), mats.stoneMat);
  plinth.position.y = 0.425;
  group.add(plinth);

  const sillTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.14, d + 0.52), mats.darkTimberMat);
  sillTrim.position.y = 0.88;
  group.add(sillTrim);

  // 2. Plastered Main Walls
  const wallY = 0.92 + wallH * 0.5;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), mats.plasterMat);
  walls.position.y = wallY;
  group.add(walls);

  // Timber Corner Posts & Horizontal Belt Beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH + 0.1, 0.24), mats.darkTimberMat);
      post.position.set(sx * (w * 0.5 - 0.02), wallY, sz * (d * 0.5 - 0.02));
      group.add(post);
    }
  }

  if (stories === 2) {
    const midBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.2, d + 0.18), mats.darkTimberMat);
    midBeam.position.y = 0.92 + wallH * 0.52;
    group.add(midBeam);
  }

  // Diagonal timber braces on front facade
  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.1), mats.darkTimberMat);
    brace.position.set(sx * (w * 0.38), 0.92 + wallH - 0.72, d * 0.5 + 0.03);
    brace.rotation.z = sx * 0.45;
    group.add(brace);
  }

  // 3. Overhanging Gable Pitched Roof (2 sloped planes + gable triangles + ridge beam)
  const roofBaseY = 0.92 + wallH;
  const roofPeak = 2.05;
  const halfSpan = w * 0.5 + 0.55;
  const slopeLen = Math.hypot(halfSpan, roofPeak);
  const slopeAngle = Math.atan2(roofPeak, halfSpan);
  const roofDepth = d + 0.9;

  for (const sx of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.18, roofDepth), mats.roofMat);
    slope.position.set(sx * (halfSpan * 0.5), roofBaseY + roofPeak * 0.5, 0);
    slope.rotation.z = -sx * slopeAngle;
    group.add(slope);
  }

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, roofDepth + 0.25), mats.darkTimberMat);
  ridgeBeam.position.set(0, roofBaseY + roofPeak + 0.04, 0);
  group.add(ridgeBeam);

  // Front & Back Gable Infill Triangles
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w * 0.5, 0);
  gableShape.lineTo(w * 0.5, 0);
  gableShape.lineTo(0, roofPeak - 0.05);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.18, bevelEnabled: false });
  gableGeo.translate(0, 0, -0.09);

  for (const sz of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeo, mats.plasterMat);
    gable.position.set(0, roofBaseY, sz * (d * 0.5 - 0.08));
    group.add(gable);
  }

  // 4. Stone Chimney with Flue Cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.76, wallH + 2.5, 0.76), mats.stoneMat);
  chimney.position.set(w * 0.28, (wallH + 2.5) * 0.5 + 0.6, -d * 0.24);
  group.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), mats.stoneMat);
  chimneyCap.position.set(w * 0.28, wallH + 3.1, -d * 0.24);
  group.add(chimneyCap);

  // 5. Recessed Front Door + Threshold Steps + Porch Canopy + Lantern
  const frontZ = d * 0.5;
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 0.95), mats.stoneMat);
  step1.position.set(0, 0.17, frontZ + 0.45);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.66, 0.55), mats.stoneMat);
  step2.position.set(0, 0.33, frontZ + 0.25);
  group.add(step1, step2);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.08, 0.18), mats.darkTimberMat);
  doorFrame.position.set(0, 1.72, frontZ + 0.05);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.94, 0.1), mats.timberMat);
  doorLeaf.position.set(0, 1.66, frontZ + 0.1);
  const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.brassMat);
  doorHandle.position.set(0.36, 1.62, frontZ + 0.18);
  group.add(doorFrame, doorLeaf, doorHandle);

  // Door Porch Overhang
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.95), mats.roofMat);
  awning.position.set(0, 2.9, frontZ + 0.45);
  awning.rotation.x = 0.22;
  group.add(awning);

  // Entrance Warm Lantern
  const lanternBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), mats.windowGlowMat);
  lanternBody.position.set(0.84, 2.55, frontZ + 0.28);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 4), mats.ironMat);
  lanternCap.rotation.y = Math.PI / 4;
  lanternCap.position.set(0.84, 2.75, frontZ + 0.28);
  group.add(lanternBody, lanternCap);

  // 6. Multi-pane Shuttered Windows
  addFramedWindow(group, mats, -w * 0.31, 2.05, frontZ + 0.05, 0);
  addFramedWindow(group, mats, w * 0.31, 2.05, frontZ + 0.05, 0);
  for (const sx of [-1, 1]) {
    addFramedWindow(group, mats, sx * (w * 0.5 + 0.05), 2.05, 0, sx * Math.PI * 0.5);
  }
  if (stories === 2) {
    addFramedWindow(group, mats, -w * 0.28, 3.95, frontZ + 0.05, 0);
    addFramedWindow(group, mats, 0, 3.95, frontZ + 0.05, 0);
    addFramedWindow(group, mats, w * 0.28, 3.95, frontZ + 0.05, 0);
  }

  // 7. Side Crates, Barrels & Wooden Bench
  if (options?.addProps !== false) {
    addCrateAndBarrelCluster(group, mats, w * 0.42, frontZ + 0.72);
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.42), mats.timberMat);
    benchSeat.position.set(-w * 0.31, 0.52, frontZ + 0.52);
    group.add(benchSeat);
    for (const bx of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.38), mats.darkTimberMat);
      leg.position.set(-w * 0.31 + bx, 0.26, frontZ + 0.52);
      group.add(leg);
    }
  }

  group.scale.setScalar(options?.scale ?? 1);
  setShadows(group, true, true);
  return group;
}

export function createMedievalHouse(
  textures: TextureBundle,
  options?: { scale?: number; roofHex?: number; width?: number; depth?: number },
): THREE.Group {
  return createArchitecturalBuilding(textures, options);
}

/**
 * Blacksmith Forge Building with open furnace hearth, glowing embers, anvil, quench barrel & weapon rack.
 */
export function createBlacksmithForge(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const baseBuilding = createArchitecturalBuilding(textures, {
    width: 5.2,
    depth: 5.2,
    roofHex: 0x475569,
    wallHex: 0xd6cfc2,
    addProps: false,
  });
  group.add(baseBuilding);

  const mats = makeHouseMaterials(textures, 0x475569);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });

  // Side Forge Awning Extension (+X side)
  const forgeFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 4.4), mats.stoneMat);
  forgeFloor.position.set(4.1, 0.15, 0);
  group.add(forgeFloor);

  for (const sz of [-1.9, 1.9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), mats.darkTimberMat);
    post.position.set(5.45, 1.45, sz);
    group.add(post);
  }

  const forgeRoof = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 4.7), mats.roofMat);
  forgeRoof.position.set(4.1, 2.95, 0);
  forgeRoof.rotation.z = -0.26;
  group.add(forgeRoof);

  // Stone Furnace Hearth + Glowing Coals
  const furnace = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.8, 1.55), mats.stoneMat);
  furnace.position.set(3.4, 1.05, -1.3);
  const furnaceFlue = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.3, 0.75), mats.stoneMat);
  furnaceFlue.position.set(3.4, 2.95, -1.3);
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), emberMat);
  coals.scale.set(1, 0.45, 1);
  coals.position.set(3.8, 0.95, -1.3);
  group.add(furnace, furnaceFlue, coals);

  // Anvil on Stump
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.58, 10), mats.darkTimberMat);
  stump.position.set(4.4, 0.48, 0.35);
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.3), mats.ironMat);
  anvilBase.position.set(4.4, 0.88, 0.35);
  const anvilHorn = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.32), mats.ironMat);
  anvilHorn.position.set(4.4, 1.06, 0.35);
  group.add(stump, anvilBase, anvilHorn);

  // Quench Barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.85, 12), mats.timberMat);
  barrel.position.set(4.65, 0.58, 1.45);
  group.add(barrel);

  setShadows(group, true, true);
  return group;
}

/**
 * Alchemy & Potion Shop with emerald roof, glowing cauldron, and exterior potion shelf.
 */
export function createPotionShop(textures: TextureBundle): THREE.Group {
  const group = createArchitecturalBuilding(textures, {
    width: 4.8,
    depth: 5.0,
    roofHex: 0x0f766e,
    wallHex: 0xe6ece8,
    addProps: false,
  });

  const mats = makeHouseMaterials(textures, 0x0f766e);
  const brewMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  // Front Alchemy Cauldron
  const cauldron = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), mats.ironMat);
  cauldron.scale.set(1, 0.85, 1);
  cauldron.position.set(-1.95, 0.44, 3.05);
  const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 12), brewMat);
  brew.position.set(-1.95, 0.72, 3.05);
  group.add(cauldron, brew);

  // Display Shelf with Glowing Bottles
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 0.42), mats.timberMat);
  shelf.position.set(1.7, 0.7, 2.85);
  group.add(shelf);

  const bottleColors = [0xef4444, 0x38bdf8, 0xa855f7, 0x22c55e];
  bottleColors.forEach((hex, idx) => {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.26, 8),
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
    );
    bottle.position.set(1.22 + idx * 0.32, 1.46, 2.85);
    group.add(bottle);
  });

  setShadows(group, true, true);
  return group;
}

/**
 * 2-Story Village Tavern with hanging crest sign, outdoor table & barrels.
 */
export function createTavernBuilding(textures: TextureBundle): THREE.Group {
  const group = createArchitecturalBuilding(textures, {
    width: 6.4,
    depth: 6.2,
    stories: 2,
    roofHex: 0x991b1b,
    wallHex: 0xede2cb,
    addProps: true,
  });

  const mats = makeHouseMaterials(textures, 0x991b1b);

  // Hanging Tavern Signboard
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.35), mats.ironMat);
  arm.position.set(1.3, 3.35, 3.75);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 0.95), mats.timberMat);
  sign.position.set(1.3, 2.85, 4.1);
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.brassMat);
  crest.position.set(1.3, 2.85, 4.1);
  group.add(arm, sign, crest);

  // Outdoor Wooden Table
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.95), mats.timberMat);
  tableTop.position.set(-2.1, 0.76, 3.95);
  group.add(tableTop);
  for (const sx of [-0.6, 0.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.82), mats.darkTimberMat);
    leg.position.set(-2.1 + sx, 0.38, 3.95);
    group.add(leg);
  }

  setShadows(group, true, true);
  return group;
}

/**
 * Weapons & Armor Guild Shop with cobalt roof & display rack.
 */
export function createArmorWeaponShop(textures: TextureBundle, variant: 'weapons' | 'armor'): THREE.Group {
  const roofHex = variant === 'weapons' ? 0x1d4ed8 : 0x6d28d9;
  const group = createArchitecturalBuilding(textures, {
    width: 4.9,
    depth: 5.0,
    roofHex,
    wallHex: 0xe2e4e8,
    addProps: true,
  });

  const mats = makeHouseMaterials(textures, roofHex);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.45, 0.14), mats.darkTimberMat);
  rack.position.set(-1.75, 0.75, 2.9);
  group.add(rack);

  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 1.45, 8), mats.ironMat);
  standPost.position.set(-1.75, 0.75, 3.0);
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.brassMat);
  crest.position.set(-1.75, 1.6, 3.0);
  group.add(standPost, crest);

  setShadows(group, true, true);
  return group;
}

/**
 * Village Market Stall with striped cloth canopy, timber posts, and crates/goods.
 */
export function createMarketStall(
  textures: TextureBundle,
  canopyHex = 0xd97706,
): THREE.Group {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, canopyHex);
  const clothMat = new THREE.MeshStandardMaterial({
    color: canopyHex,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  // Counter
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.96, 1.1), mats.timberMat);
  counter.position.set(0, 0.48, 0.15);
  group.add(counter);

  // Corner Posts
  for (const sx of [-1.35, 1.35]) {
    for (const sz of [-0.55, 0.65]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.45, 6), mats.darkTimberMat);
      post.position.set(sx, 1.225, sz);
      group.add(post);
    }
  }

  // Striped Canopy
  for (let i = 0; i < 5; i++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.08, 1.55),
      i % 2 === 0 ? clothMat : stripeMat,
    );
    strip.position.set(-1.16 + i * 0.58, 2.46, 0.06);
    strip.rotation.x = 0.2;
    group.add(strip);
  }

  // Crates & goods on counter
  const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.48), mats.darkTimberMat);
  box1.position.set(-0.7, 1.12, 0.15);
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), mats.plasterMat);
  sack.scale.set(1, 0.85, 0.9);
  sack.position.set(0.65, 1.14, 0.15);
  group.add(box1, sack);

  setShadows(group, true, true);
  return group;
}

export function createWarehouseBuilding(textures: TextureBundle): THREE.Group {
  return createArchitecturalBuilding(textures, {
    width: 6.2,
    depth: 7.0,
    roofHex: 0x3f4e4f,
    wallHex: 0xcabfa8,
    addProps: true,
  });
}

export function createWatchtower(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, 0x1e3a8a);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 6.4, 8), mats.stoneMat);
  base.position.y = 3.2;
  group.add(base);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 3.8), mats.timberMat);
  deck.position.y = 6.55;
  group.add(deck);

  for (const sx of [-1.6, 1.6]) {
    for (const sz of [-1.6, 1.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 0.22), mats.darkTimberMat);
      post.position.set(sx, 7.6, sz);
      group.add(post);
    }
  }

  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.85, 2.5, 4), mats.roofMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 9.75;
  group.add(spire);

  setShadows(group, true, true);
  return group;
}

export function createVillageWell(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, 0x8a3426);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.95, 14), mats.stoneMat);
  ring.position.y = 0.475;
  group.add(ring);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 14),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.15,
      metalness: 0.3,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.78;
  group.add(water);

  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.0, 0.16), mats.darkTimberMat);
    post.position.set(sx, 1.45, 0);
    group.add(post);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.15, 4), mats.roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.85;
  group.add(roof);

  setShadows(group, true, true);
  return group;
}

/**
 * Village Lantern Post with stone plinth and warm glowing amber beacon.
 */
export function createVillageLantern(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, 0x7c2d12);
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 8), mats.stoneMat);
  base.position.y = 0.225;
  group.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.0, 7), mats.darkTimberMat);
  post.position.y = 1.75;
  group.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.1), mats.ironMat);
  arm.position.set(0.28, 3.15, 0);
  group.add(arm);

  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowMat);
  lantern.position.set(0.55, 2.9, 0);
  group.add(lantern);

  setShadows(group, true, false);
  return group;
}

/**
 * Towering Royal Castle Keep & Gatehouse (bottom-center pivot).
 */
export function createMedievalCastle(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b7480,
    map: textures.stoneAlbedo,
    roughnessMap: textures.stoneRoughness,
    roughness: 0.86,
    metalness: 0.1,
  });

  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.stoneAlbedo,
    roughness: 0.88,
    metalness: 0.12,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    map: textures.roofTileAlbedo,
    roughness: 0.65,
    metalness: 0.18,
  });

  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.9,
    roughness: 0.22,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.5,
  });

  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(6.5, 8.2, 4.2), stoneMat);
  wallLeft.position.set(-5.8, 4.1, 0);
  const wallRight = wallLeft.clone();
  wallRight.position.x = 5.8;
  group.add(wallLeft, wallRight);

  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.2), stoneMat);
  gateLintel.position.set(0, 6.4, 0);
  group.add(gateLintel);

  const keep = new THREE.Mesh(new THREE.BoxGeometry(9.5, 14.5, 8.5), darkStoneMat);
  keep.position.set(0, 7.25, -4.8);
  group.add(keep);

  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 5.4, 4), roofMat);
  keepRoof.rotation.y = Math.PI / 4;
  keepRoof.position.set(0, 17.2, -4.8);
  group.add(keepRoof);

  for (const sx of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 11.5, 12), stoneMat);
    tower.position.set(sx * 8.6, 5.75, 0.8);
    group.add(tower);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.75, 4.4, 12), roofMat);
    spire.position.set(sx * 8.6, 13.7, 0.8);
    group.add(spire);

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), goldMat);
    finial.position.set(sx * 8.6, 16.1, 0.8);
    group.add(finial);

    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.4), bannerMat);
    banner.position.set(sx * 3.8, 5.8, 2.22);
    group.add(banner);

    const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glowMat);
    brazier.position.set(sx * 3.1, 3.5, 2.35);
    group.add(brazier);
  }

  const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 20), goldMat);
  emblem.position.set(0, 6.5, 2.18);
  group.add(emblem);

  setShadows(group, true, true);
  return group;
}

/**
 * Abyssal Dungeon Gate / Crypt Entrance with glowing swirling portal vortex.
 */
export function createDungeonGate(textures: TextureBundle): {
  group: THREE.Group;
  vortex: THREE.Mesh;
} {
  const group = new THREE.Group();

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1e2230,
    map: textures.stoneAlbedo,
    roughness: 0.72,
    metalness: 0.35,
  });

  const portalMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0x9333ea,
    emissiveIntensity: 2.0,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.45, 10), obsidianMat);
  plinth.position.y = 0.225;
  group.add(plinth);

  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.8, 1.4), obsidianMat);
    pillar.position.set(sx * 2.8, 3.4, 0);
    group.add(pillar);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.6, 5), obsidianMat);
    horn.position.set(sx * 2.8, 7.8, 0);
    horn.rotation.z = -sx * 0.25;
    group.add(horn);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), runeMat);
    gem.position.set(sx * 2.8, 5.1, 0.85);
    group.add(gem);
  }

  const arch = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.35, 1.6), obsidianMat);
  arch.position.set(0, 6.5, 0);
  group.add(arch);

  const vortex = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.16, 10, 28), runeMat);
  vortex.position.set(0, 3.3, 0);
  group.add(vortex);

  const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(2.05, 24), portalMat);
  portalDisc.position.set(0, 3.3, 0);
  group.add(portalDisc);

  const light = new THREE.PointLight(0xa855f7, 4.5, 16, 1.6);
  light.position.set(0, 3.4, 1.2);
  group.add(light);

  setShadows(group, true, true);
  return { group, vortex };
}
