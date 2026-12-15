import * as THREE from 'three';
import { TextureBundle } from './ProceduralTextures';
import { CollisionObstacle } from '../types';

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
  glass.userData.nightGlow = true;
  win.add(glass);

  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.94, 0.11), mats.darkTimberMat);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.11), mats.darkTimberMat);
  win.add(vBar, hBar);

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

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.85, d + 0.44), mats.stoneMat);
  plinth.position.y = 0.425;
  group.add(plinth);

  const sillTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.14, d + 0.52), mats.darkTimberMat);
  sillTrim.position.y = 0.88;
  group.add(sillTrim);

  const wallY = 0.92 + wallH * 0.5;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), mats.plasterMat);
  walls.position.y = wallY;
  group.add(walls);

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

  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.1), mats.darkTimberMat);
    brace.position.set(sx * (w * 0.38), 0.92 + wallH - 0.72, d * 0.5 + 0.03);
    brace.rotation.z = sx * 0.45;
    group.add(brace);
  }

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

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.76, wallH + 2.5, 0.76), mats.stoneMat);
  chimney.position.set(w * 0.28, (wallH + 2.5) * 0.5 + 0.6, -d * 0.24);
  group.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), mats.stoneMat);
  chimneyCap.position.set(w * 0.28, wallH + 3.1, -d * 0.24);
  group.add(chimneyCap);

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

  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.95), mats.roofMat);
  awning.position.set(0, 2.9, frontZ + 0.45);
  awning.rotation.x = 0.22;
  group.add(awning);

  const lanternBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), mats.windowGlowMat);
  lanternBody.position.set(0.84, 2.55, frontZ + 0.28);
  lanternBody.userData.nightGlow = true;
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 4), mats.ironMat);
  lanternCap.rotation.y = Math.PI / 4;
  lanternCap.position.set(0.84, 2.75, frontZ + 0.28);
  group.add(lanternBody, lanternCap);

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
 * Walk-in Accessible Tavern & Guild Interior (open front doorway at +Z, navigable floor,
 * interior hearth, bar counter, round tables, bookshelves, and wall-only collision obstacles).
 */
export function createWalkInInteriorBuilding(
  textures: TextureBundle,
  variant: 'tavern' | 'guild',
): THREE.Group {
  const group = new THREE.Group();
  const w = variant === 'tavern' ? 7.8 : 7.4;
  const d = variant === 'tavern' ? 7.4 : 7.0;
  const wallH = 3.4;
  const roofHex = variant === 'tavern' ? 0x991b1b : 0x1d4ed8;
  const mats = makeHouseMaterials(textures, roofHex, variant === 'tavern' ? 0xede2cb : 0xe4e9f2);

  // Low flush stone/timber interior floor so player walks straight in without jumping
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), mats.timberMat);
  floor.position.y = 0.08;
  group.add(floor);

  const stoneThreshold = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.9), mats.stoneMat);
  stoneThreshold.position.set(0, 0.06, d * 0.5 + 0.35);
  group.add(stoneThreshold);

  const wallThick = 0.32;
  const wallY = 0.16 + wallH * 0.5;

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, wallThick), mats.plasterMat);
  backWall.position.set(0, wallY, -d * 0.5 + wallThick * 0.5);
  group.add(backWall);

  // Side walls
  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, d), mats.plasterMat);
    sideWall.position.set(sx * (w * 0.5 - wallThick * 0.5), wallY, 0);
    group.add(sideWall);
    addFramedWindow(group, mats, sx * (w * 0.5 + 0.05), 1.9, 0, sx * Math.PI * 0.5);
  }

  // Front wall split around wide 2.4m central doorway
  const doorHalfW = 1.25;
  const wingW = w * 0.5 - doorHalfW;
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, wallH, wallThick), mats.plasterMat);
    wing.position.set(sx * (doorHalfW + wingW * 0.5), wallY, d * 0.5 - wallThick * 0.5);
    group.add(wing);
    addFramedWindow(group, mats, sx * (doorHalfW + wingW * 0.5), 1.95, d * 0.5 + 0.06, 0);
  }

  // Door header lintel (high enough for third-person camera + hero)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorHalfW * 2 + 0.2, 0.95, wallThick + 0.08), mats.darkTimberMat);
  lintel.position.set(0, wallH - 0.35, d * 0.5 - wallThick * 0.5);
  group.add(lintel);

  // Corner Timber Beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, wallH + 0.12, 0.36), mats.darkTimberMat);
      post.position.set(sx * (w * 0.5 - 0.1), wallY, sz * (d * 0.5 - 0.1));
      group.add(post);
    }
  }

  // Overhanging Pitched Roof
  const roofBaseY = 0.16 + wallH;
  const roofPeak = 2.35;
  const halfSpan = w * 0.5 + 0.65;
  const slopeLen = Math.hypot(halfSpan, roofPeak);
  const slopeAngle = Math.atan2(roofPeak, halfSpan);
  for (const sx of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.18, d + 1.0), mats.roofMat);
    slope.position.set(sx * (halfSpan * 0.5), roofBaseY + roofPeak * 0.5, 0);
    slope.rotation.z = -sx * slopeAngle;
    group.add(slope);
  }

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w * 0.5, 0);
  gableShape.lineTo(w * 0.5, 0);
  gableShape.lineTo(0, roofPeak - 0.05);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.2, bevelEnabled: false });
  gableGeo.translate(0, 0, -0.1);
  for (const sz of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeo, mats.plasterMat);
    gable.position.set(0, roofBaseY, sz * (d * 0.5 - 0.1));
    group.add(gable);
  }

  // Interior Warm Fireplace against back wall
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.72), mats.stoneMat);
  hearth.position.set(0, 1.2, -d * 0.5 + 0.5);
  const fireMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xf97316,
    emissiveIntensity: 2.2,
  });
  const fireGlow = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), fireMat);
  fireGlow.scale.set(1.2, 0.8, 0.7);
  fireGlow.position.set(0, 0.65, -d * 0.5 + 0.72);
  fireGlow.userData.nightGlow = true;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.8, 0.85), mats.stoneMat);
  chimney.position.set(0, 3.8, -d * 0.5 + 0.48);
  group.add(hearth, fireGlow, chimney);

  // Warm Interior Lantern Light (short range, no performance drag)
  const warmLamp = new THREE.PointLight(variant === 'tavern' ? 0xf59e0b : 0x60a5fa, 3.5, 11, 1.8);
  warmLamp.position.set(0, 2.75, 0);
  group.add(warmLamp);

  if (variant === 'tavern') {
    // Bar Counter & Kegs on left side
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.05, 3.4), mats.darkTimberMat);
    bar.position.set(-w * 0.5 + 1.35, 0.68, -0.6);
    group.add(bar);
    const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.72, 10), mats.timberMat);
    keg.rotation.z = Math.PI / 2;
    keg.position.set(-w * 0.5 + 0.85, 1.45, -1.3);
    group.add(keg);

    // Two Tavern Tables on right side
    for (const tz of [-1.2, 1.1]) {
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 10), mats.timberMat);
      table.position.set(w * 0.5 - 1.55, 0.82, tz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.7, 8), mats.darkTimberMat);
      leg.position.set(w * 0.5 - 1.55, 0.45, tz);
      group.add(table, leg);
    }

    // Hanging Tavern Signboard outside
    const signArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.1), mats.ironMat);
    signArm.position.set(1.65, 2.9, d * 0.5 + 0.55);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.88), mats.timberMat);
    signBoard.position.set(1.65, 2.45, d * 0.5 + 0.78);
    group.add(signArm, signBoard);
  } else {
    // Guild Hall: Map Table in center-back & Twin Bookshelves on side walls
    const mapTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.25), mats.timberMat);
    mapTop.position.set(0, 0.92, -0.4);
    const scroll = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.04, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }),
    );
    scroll.position.set(0, 1.01, -0.4);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.5,
      }),
    );
    crystal.position.set(0.6, 1.22, -0.4);
    group.add(mapTop, scroll, crystal);

    for (const sx of [-1, 1]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.35, 2.2), mats.darkTimberMat);
      shelf.position.set(sx * (w * 0.5 - 0.65), 1.32, -1.2);
      group.add(shelf);
    }
  }

  setShadows(group, true, true);
  return group;
}

/**
 * Computes perimeter wall collision circles for a walk-in building so the doorway stays passable!
 */
export function getWalkInBuildingWallObstacles(
  worldX: number,
  worldZ: number,
  rotY: number,
  variant: 'tavern' | 'guild',
): CollisionObstacle[] {
  const w = variant === 'tavern' ? 7.8 : 7.4;
  const d = variant === 'tavern' ? 7.4 : 7.0;
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);

  const localCircles: Array<[number, number, number]> = [
    // Back wall (3 spheres)
    [-2.4, -d * 0.48, 1.25],
    [0, -d * 0.48, 1.3],
    [2.4, -d * 0.48, 1.25],
    // Left & right walls (3 spheres each)
    [-w * 0.48, -2.0, 1.15],
    [-w * 0.48, 0, 1.15],
    [-w * 0.48, 2.1, 1.15],
    [w * 0.48, -2.0, 1.15],
    [w * 0.48, 0, 1.15],
    [w * 0.48, 2.1, 1.15],
    // Front wall wings leaving central doorway (-1.25..+1.25) completely open!
    [-2.65, d * 0.48, 1.1],
    [2.65, d * 0.48, 1.1],
  ];

  return localCircles.map(([lx, lz, radius]) => ({
    x: worldX + lx * cos + lz * sin,
    z: worldZ - lx * sin + lz * cos,
    radius,
    height: 3.6,
    kind: 'building',
  }));
}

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

  const furnace = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.8, 1.55), mats.stoneMat);
  furnace.position.set(3.4, 1.05, -1.3);
  const furnaceFlue = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.3, 0.75), mats.stoneMat);
  furnaceFlue.position.set(3.4, 2.95, -1.3);
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), emberMat);
  coals.scale.set(1, 0.45, 1);
  coals.position.set(3.8, 0.95, -1.3);
  group.add(furnace, furnaceFlue, coals);

  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.58, 10), mats.darkTimberMat);
  stump.position.set(4.4, 0.48, 0.35);
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.3), mats.ironMat);
  anvilBase.position.set(4.4, 0.88, 0.35);
  const anvilHorn = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.32), mats.ironMat);
  anvilHorn.position.set(4.4, 1.06, 0.35);
  group.add(stump, anvilBase, anvilHorn);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.85, 12), mats.timberMat);
  barrel.position.set(4.65, 0.58, 1.45);
  group.add(barrel);

  setShadows(group, true, true);
  return group;
}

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

  const cauldron = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), mats.ironMat);
  cauldron.scale.set(1, 0.85, 1);
  cauldron.position.set(-1.95, 0.44, 3.05);
  const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 12), brewMat);
  brew.position.set(-1.95, 0.72, 3.05);
  group.add(cauldron, brew);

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

export function createTavernBuilding(textures: TextureBundle): THREE.Group {
  return createWalkInInteriorBuilding(textures, 'tavern');
}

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

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.96, 1.1), mats.timberMat);
  counter.position.set(0, 0.48, 0.15);
  group.add(counter);

  for (const sx of [-1.35, 1.35]) {
    for (const sz of [-0.55, 0.65]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.45, 6), mats.darkTimberMat);
      post.position.set(sx, 1.225, sz);
      group.add(post);
    }
  }

  for (let i = 0; i < 5; i++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.08, 1.55),
      i % 2 === 0 ? clothMat : stripeMat,
    );
    strip.position.set(-1.16 + i * 0.58, 2.46, 0.06);
    strip.rotation.x = 0.2;
    group.add(strip);
  }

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
 * Ornate Stone Village Fountain with tiered basins and sparkling turquoise water.
 */
export function createVillageFountain(textures: TextureBundle): {
  group: THREE.Group;
  crystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, 0x38bdf8);

  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.5, 0.62, 16), mats.stoneMat);
  outerRim.position.y = 0.31;
  group.add(outerRim);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.84,
  });

  const lowerPool = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.1, 16), waterMat);
  lowerPool.position.y = 0.56;
  group.add(lowerPool);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.85, 10), mats.stoneMat);
  column.position.y = 1.15;
  group.add(column);

  const upperBasin = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.72, 0.36, 12), mats.stoneMat);
  upperBasin.position.y = 2.05;
  group.add(upperBasin);

  const topWater = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 12), waterMat);
  topWater.position.y = 2.21;
  group.add(topWater);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    }),
  );
  crystal.position.y = 2.85;
  group.add(crystal);

  setShadows(group, true, true);
  return { group, crystal };
}

/**
 * Village Flower Garden Bed with timber/stone border and blossoms.
 */
export function createGardenBed(textures: TextureBundle, blossomHex = 0xf472b6): THREE.Group {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, blossomHex);
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x452f1e, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
  const petalMat = new THREE.MeshStandardMaterial({ color: blossomHex, roughness: 0.55 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 1.35), mats.timberMat);
  frame.position.y = 0.18;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.34, 1.08), soilMat);
  soil.position.y = 0.21;
  group.add(frame, soil);

  for (let i = 0; i < 6; i++) {
    const fx = -0.88 + (i % 3) * 0.88;
    const fz = i < 3 ? -0.24 : 0.24;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), leafMat);
    bush.position.set(fx, 0.44, fz);
    const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), petalMat);
    bloom.position.set(fx, 0.68, fz);
    group.add(bush, bloom);
  }

  setShadows(group, true, true);
  return group;
}

/**
 * Directional Wooden Signpost for roads and village crossroads.
 */
export function createVillageSignpost(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, 0x854d0e);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.35, 7), mats.darkTimberMat);
  post.position.y = 1.175;
  group.add(post);

  const boards: Array<[number, number, number]> = [
    [2.02, 0.22, 0.12],
    [1.68, -0.35, -0.1],
    [1.36, 1.1, 0.08],
  ];
  for (const [y, ry, ox] of boards) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 0.08), mats.timberMat);
    plank.position.set(ox, y, 0);
    plank.rotation.y = ry;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.25, 4), mats.brassMat);
    tip.rotation.z = -Math.PI / 2;
    tip.position.set(ox + Math.cos(ry) * 0.56, y, -Math.sin(ry) * 0.56);
    tip.rotation.y = ry;
    group.add(plank, tip);
  }

  setShadows(group, true, true);
  return group;
}

/**
 * Village Lantern Post with stone plinth and night-reactive lantern core.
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
  lantern.userData.nightGlow = true;
  group.add(lantern);

  setShadows(group, true, false);
  return group;
}

export interface VillageAnimalInstance {
  kind: 'sheep' | 'dog' | 'bird';
  homeX: number;
  homeZ: number;
  radius: number;
  speed: number;
  phase: number;
  group: THREE.Group;
  head: THREE.Group;
  legs: THREE.Group[];
}

export function createVillageAnimal(kind: 'sheep' | 'dog' | 'bird'): {
  group: THREE.Group;
  head: THREE.Group;
  legs: THREE.Group[];
} {
  const group = new THREE.Group();
  const head = new THREE.Group();
  const legs: THREE.Group[] = [];

  if (kind === 'sheep') {
    const woolMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), woolMat);
    body.scale.set(0.95, 0.88, 1.35);
    body.position.y = 0.56;
    group.add(body);

    head.position.set(0, 0.72, 0.55);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), faceMat);
    skull.scale.set(0.9, 0.95, 1.25);
    head.add(skull);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), faceMat);
      ear.position.set(sx * 0.2, 0.04, -0.02);
      head.add(ear);
    }
    group.add(head);

    for (const sx of [-0.2, 0.2]) {
      for (const sz of [-0.28, 0.28]) {
        const leg = new THREE.Group();
        leg.position.set(sx, 0.4, sz);
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.4, 6), faceMat);
        shin.position.y = -0.2;
        leg.add(shin);
        group.add(leg);
        legs.push(leg);
      }
    }
  } else if (kind === 'dog') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.82 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.76), furMat);
    torso.position.y = 0.46;
    group.add(torso);

    head.position.set(0, 0.68, 0.38);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), furMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.2), bellyMat);
    snout.position.set(0, -0.03, 0.16);
    head.add(skull, snout);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), furMat);
      ear.position.set(sx * 0.12, 0.18, -0.02);
      head.add(ear);
    }
    group.add(head);

    for (const sx of [-0.14, 0.14]) {
      for (const sz of [-0.26, 0.26]) {
        const leg = new THREE.Group();
        leg.position.set(sx, 0.36, sz);
        const paw = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.36, 6), furMat);
        paw.position.y = -0.18;
        leg.add(paw);
        group.add(leg);
        legs.push(leg);
      }
    }
  } else {
    // Soaring/fluttering songbird
    const featherMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.65 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 6), featherMat);
    body.rotation.x = Math.PI / 2;
    group.add(body);
    head.position.set(0, 0.04, 0.18);
    group.add(head);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 0.06, 0.02, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.16), featherMat);
      blade.position.x = sx * 0.16;
      wing.add(blade);
      group.add(wing);
      legs.push(wing);
    }
  }

  setShadows(group, true, true);
  return { group, head, legs };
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

/* ============================================================================
 * WORLD LANDMARK & POI BUILDERS
 * ========================================================================== */

export function createPoiCamp(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const mats = makeHouseMaterials(textures, 0xb45309);
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.86, side: THREE.DoubleSide });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 2.1,
  });

  // Campfire stone ring + logs + glow
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.stoneMat);
    stone.position.set(Math.cos(a) * 0.65, 0.14, Math.sin(a) * 0.65);
    group.add(stone);
  }
  const embers = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), emberMat);
  embers.scale.set(1.1, 0.6, 1.1);
  embers.position.y = 0.2;
  group.add(embers);

  // Two A-frame explorer tents
  for (const [tx, tz, rot] of [[-2.9, -1.8, 0.6], [3.1, -1.5, -0.7]] as Array<[number, number, number]>) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.25, 4), canvasMat);
    tent.position.set(tx, 1.12, tz);
    tent.rotation.y = rot;
    group.add(tent);
  }

  // Seating Logs
  for (const lz of [1.85, -1.9]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.9, 8), mats.darkTimberMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 0.2, lz);
    group.add(log);
  }

  setShadows(group, true, true);
  return group;
}

export function createPoiWaterfall(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x525866,
    map: textures.stoneAlbedo,
    roughness: 0.88,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });

  // Flanking cliff boulders
  for (const sx of [-3.4, 3.4]) {
    const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), stoneMat);
    cliff.scale.set(1.15, 2.0, 1.25);
    cliff.position.set(sx, 2.2, -1.8);
    group.add(cliff);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 2.6), stoneMat);
  backWall.position.set(0, 2.4, -2.5);
  group.add(backWall);

  // Cascading Vertical Water Sheet
  const cascade = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.2, 1, 4), waterMat);
  cascade.position.set(0, 2.4, -0.95);
  cascade.rotation.x = 0.14;
  group.add(cascade);

  // Splash Foam Ring
  const foam = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.32, 6, 16), foamMat);
  foam.rotation.x = Math.PI / 2;
  foam.position.set(0, 0.18, 0.2);
  group.add(foam);

  setShadows(group, true, true);
  return group;
}

export function createPoiRuinedFortress(
  textures: TextureBundle,
  stoneHex = 0x5b6472,
  accentHex = 0x38bdf8,
): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: stoneHex,
    map: textures.stoneAlbedo,
    roughness: 0.9,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.5,
  });

  for (const [px, pz, h] of [[-3.5, -3.5, 5.2], [3.5, -3.5, 4.4], [-3.5, 3.5, 3.2], [3.5, 3.5, 4.8]] as Array<[number, number, number]>) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.2, h, 1.2), stoneMat);
    col.position.set(px, h * 0.5, pz);
    group.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.0, 1.3), stoneMat);
  lintel.position.set(0, 4.8, -3.5);
  group.add(lintel);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.45, 10), stoneMat);
  dais.position.y = 0.225;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), runeMat);
  gem.position.set(0, 1.4, -2.1);
  group.add(dais, gem);

  setShadows(group, true, true);
  return group;
}

export function createPoiDesertOasis(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const sandStoneMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    map: textures.stoneAlbedo,
    roughness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.8,
    metalness: 0.75,
  });

  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 6.2, 4), sandStoneMat);
  obelisk.position.set(6.2, 3.1, -3.5);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 4), goldMat);
  tip.position.set(6.2, 6.65, -3.5);
  group.add(obelisk, tip);

  const shrineRing = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.35, 8), sandStoneMat);
  shrineRing.position.set(-5.8, 0.175, 2.5);
  group.add(shrineRing);

  setShadows(group, true, true);
  return group;
}

export function createPoiMonument(
  textures: TextureBundle,
  kind: 'celestial' | 'demonic' | 'astral' | 'crater' | 'tower',
  stoneHex = 0x64748b,
  accentHex = 0x38bdf8,
): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: stoneHex,
    map: textures.stoneAlbedo,
    roughness: 0.78,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.55, 12), stoneMat);
  base.position.y = 0.275;
  group.add(base);

  if (kind === 'celestial') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.8, 10), stoneMat);
      col.position.set(Math.cos(a) * 3.1, 2.6, Math.sin(a) * 3.1);
      group.add(col);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.2, 10, 28), glowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 5.2;
    const sunOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), glowMat);
    sunOrb.position.y = 3.6;
    group.add(halo, sunOrb);
  } else if (kind === 'astral') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), glowMat);
    core.position.y = 3.8;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.14, 8, 28), glowMat);
    ring1.position.y = 3.8;
    ring1.rotation.x = 0.7;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.1, 8, 28), glowMat);
    ring2.position.y = 3.8;
    ring2.rotation.y = 0.8;
    group.add(core, ring1, ring2);
  } else if (kind === 'demonic' || kind === 'crater') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.65, 5.4, 5), stoneMat);
      spike.position.set(Math.cos(a) * 3.2, 2.5, Math.sin(a) * 3.2);
      spike.rotation.z = -Math.cos(a) * 0.25;
      spike.rotation.x = Math.sin(a) * 0.25;
      group.add(spike);
    }
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.18, 14), glowMat);
    pool.position.y = 0.56;
    group.add(pool);
  } else {
    // Tower spire (Swamp / Snow Bastion)
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 6.8, 8), stoneMat);
    body.position.y = 3.6;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.8, 8), glowMat);
    roof.position.y = 8.4;
    group.add(body, roof);
  }

  setShadows(group, true, true);
  return group;
}
