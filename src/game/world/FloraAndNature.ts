import * as THREE from 'three';
import { TextureBundle } from '../assets/ProceduralTextures';
import { GatherNodeType } from '../types';
import { TreeStyleId } from './BiomeSystem';

function setShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Multi-part detailed trees (8 distinct species styles — never simple single cylinder+sphere!).
 */
export function createBiomeTree(
  style: TreeStyleId,
  textures: TextureBundle,
  scale = 1,
): THREE.Group {
  const group = new THREE.Group();

  const trunkColor =
    style === 'betula'
      ? 0xd6d3cd
      : style === 'carbonizada'
        ? 0x272324
        : style === 'mistica'
          ? 0x3d2e4f
          : 0x573b26;

  const trunkMat = new THREE.MeshStandardMaterial({
    color: trunkColor,
    map: style === 'betula' ? undefined : textures.barkAlbedo,
    roughness: 0.9,
  });

  // Flared Root Buttresses + Tapered Trunk + Branch Forks
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 3.0, 8), trunkMat);
  trunk.position.y = 1.5;
  group.add(trunk);

  for (let r = 0; r < 3; r++) {
    const angle = (r / 3) * Math.PI * 2 + 0.4;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.9, 6), trunkMat);
    root.position.set(Math.cos(angle) * 0.3, 0.3, Math.sin(angle) * 0.3);
    root.rotation.z = -Math.cos(angle) * 0.55;
    root.rotation.x = Math.sin(angle) * 0.55;
    group.add(root);
  }

  // Lower angled branches
  for (let b = 0; b < 3; b++) {
    const ang = (b / 3) * Math.PI * 2 + 0.8;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.35, 6), trunkMat);
    branch.position.set(Math.cos(ang) * 0.48, 2.55, Math.sin(ang) * 0.48);
    branch.rotation.z = -Math.cos(ang) * 0.72;
    branch.rotation.x = Math.sin(ang) * 0.72;
    group.add(branch);
  }

  if (style === 'pinheiro' || style === 'nevado') {
    const foliageColor = style === 'nevado' ? 0x2d5347 : 0x254f34;
    const foliageMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.86 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });

    const tiers = [
      { y: 2.5, r: 1.95, h: 2.1 },
      { y: 3.7, r: 1.5, h: 1.9 },
      { y: 4.85, r: 1.0, h: 1.7 },
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), foliageMat);
      cone.position.y = t.y;
      group.add(cone);

      if (style === 'nevado') {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.86, t.h * 0.55, 8), snowMat);
        cap.position.y = t.y + t.h * 0.22;
        group.add(cap);
      }
    }
  } else if (style === 'salgueiro') {
    const willowMat = new THREE.MeshStandardMaterial({ color: 0x3b5933, roughness: 0.88 });
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), willowMat);
    crown.scale.set(1.25, 0.85, 1.25);
    crown.position.y = 3.6;
    group.add(crown);

    for (let v = 0; v < 6; v++) {
      const a = (v / 6) * Math.PI * 2;
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.04, 2.2, 5), willowMat);
      vine.position.set(Math.cos(a) * 1.25, 2.3, Math.sin(a) * 1.25);
      group.add(vine);
    }
  } else if (style === 'carbonizada') {
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0xc2410c,
      emissiveIntensity: 1.1,
      roughness: 0.5,
    });
    for (let s = 0; s < 4; s++) {
      const ang = (s / 4) * Math.PI * 2;
      const limb = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.6, 5), trunkMat);
      limb.position.set(Math.cos(ang) * 0.55, 3.25 + (s % 2) * 0.4, Math.sin(ang) * 0.55);
      limb.rotation.z = -Math.cos(ang) * 0.55;
      limb.rotation.x = Math.sin(ang) * 0.55;
      group.add(limb);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emberMat);
    core.position.y = 2.9;
    group.add(core);
  } else {
    // Carvalho, Betula, Mistica, Oliveira de Ruina: multi-cluster organic canopy
    const leafHex =
      style === 'mistica'
        ? 0x2dd4bf
        : style === 'betula'
          ? 0x84a93c
          : style === 'oliveira_ruina'
            ? 0x627354
            : 0x35693a;

    const leafMat = new THREE.MeshStandardMaterial({
      color: leafHex,
      emissive: style === 'mistica' ? 0x0f766e : 0x000000,
      emissiveIntensity: style === 'mistica' ? 0.35 : 0,
      roughness: 0.82,
    });

    const clusters: Array<[number, number, number, number]> = [
      [0, 3.9, 0, 1.45],
      [-0.95, 3.45, 0.5, 1.05],
      [0.95, 3.55, -0.45, 1.1],
      [0.2, 3.3, 0.95, 0.95],
      [-0.35, 4.4, -0.5, 0.92],
    ];
    for (const [cx, cy, cz, cr] of clusters) {
      const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), leafMat);
      blob.scale.set(1.08, 0.82, 1.04);
      blob.position.set(cx, cy, cz);
      group.add(blob);
    }
  }

  group.scale.setScalar(scale);
  setShadows(group, true, true);
  return group;
}

/**
 * Interactive Gatherable Resource Node 3D mesh (wood, herbs, ore veins, crystals).
 */
export function createGatherNodeMesh(
  nodeType: GatherNodeType,
  textures: TextureBundle,
): THREE.Group {
  const group = new THREE.Group();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.stoneAlbedo,
    roughness: 0.86,
  });

  if (nodeType === 'wood') {
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x5c3e28,
      map: textures.barkAlbedo,
      roughness: 0.9,
    });
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.35, 8), barkMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = i * 0.24 - 0.2;
      log.position.set(0, i === 2 ? 0.42 : 0.18, i === 2 ? 0 : (i - 0.5) * 0.34);
      group.add(log);
    }
  } else if (nodeType.startsWith('herb')) {
    const petalHex =
      nodeType === 'herb_poison'
        ? 0xa855f7
        : nodeType === 'herb_rare'
          ? 0xfbbf24
          : 0x34d399;
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });
    const bloomMat = new THREE.MeshStandardMaterial({
      color: petalHex,
      emissive: petalHex,
      emissiveIntensity: 0.8,
      roughness: 0.35,
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const dist = 0.22;
      const stem = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 5), stemMat);
      stem.position.set(Math.cos(a) * dist, 0.26, Math.sin(a) * dist);
      stem.rotation.z = -Math.cos(a) * 0.25;
      group.add(stem);

      const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), bloomMat);
      bud.position.set(Math.cos(a) * (dist + 0.06), 0.56, Math.sin(a) * (dist + 0.06));
      group.add(bud);
    }
  } else if (nodeType.startsWith('ore')) {
    const oreHex = nodeType === 'ore_gold' ? 0xfbbf24 : 0x94a3b8;
    const oreMat = new THREE.MeshStandardMaterial({
      color: oreHex,
      metalness: 0.85,
      roughness: 0.25,
    });
    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), rockMat);
    baseRock.scale.set(1.2, 0.78, 1.0);
    baseRock.position.y = 0.36;
    group.add(baseRock);

    for (let k = 0; k < 4; k++) {
      const nugget = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), oreMat);
      const a = (k / 4) * Math.PI * 2 + 0.3;
      nugget.position.set(Math.cos(a) * 0.42, 0.48 + (k % 2) * 0.14, Math.sin(a) * 0.36);
      group.add(nugget);
    }
  } else {
    // crystal_aether / crystal_ruby
    const cHex = nodeType === 'crystal_ruby' ? 0xf43f5e : 0x38bdf8;
    const cMat = new THREE.MeshPhysicalMaterial({
      color: cHex,
      emissive: cHex,
      emissiveIntensity: 1.15,
      roughness: 0.15,
      metalness: 0.15,
      clearcoat: 0.9,
    });
    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rockMat);
    baseRock.scale.set(1.2, 0.55, 1.1);
    baseRock.position.y = 0.22;
    group.add(baseRock);

    for (let c = 0; c < 4; c++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95 - c * 0.12, 5), cMat);
      shard.position.set((c - 1.5) * 0.2, 0.62, (c % 2 === 0 ? 1 : -1) * 0.14);
      shard.rotation.z = (c - 1.5) * 0.22;
      group.add(shard);
    }
  }

  setShadows(group, true, true);
  return group;
}

/**
 * Wooden & Stone Bridge spanning river crossings.
 */
export function createRiverBridge(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4a30,
    map: textures.woodPlankAlbedo,
    roughness: 0.85,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    map: textures.stoneAlbedo,
    roughness: 0.88,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 12.6), woodMat);
  deck.position.y = 0.72;
  group.add(deck);

  for (const sx of [-1.95, 1.95]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 12.4), woodMat);
    rail.position.set(sx, 1.58, 0);
    group.add(rail);

    for (let pz = -5.5; pz <= 5.5; pz += 2.75) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 0.2), woodMat);
      post.position.set(sx, 1.18, pz);
      group.add(post);
    }
  }

  for (const pz of [-5.8, 5.8]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.25, 0.9), stoneMat);
    pier.position.set(0, 0.2, pz);
    group.add(pier);
  }

  setShadows(group, true, true);
  return group;
}
