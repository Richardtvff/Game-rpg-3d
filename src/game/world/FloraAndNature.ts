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
 * Multi-part detailed trees & biome flora (14 distinct species styles).
 */
export function createBiomeTree(
  style: TreeStyleId,
  textures: TextureBundle,
  scale = 1,
): THREE.Group {
  const group = new THREE.Group();

  // 1. Desert Saguaro / Barrel Cactus
  if (style === 'cacto_deserto') {
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x3b7a45, roughness: 0.8 });
    const spineMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.8, 8), cactusMat);
    trunk.position.y = 1.4;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), cactusMat);
    crown.position.y = 2.8;
    group.add(trunk, crown);

    for (const [sx, armY] of [[-1, 1.55], [1, 1.85]] as Array<[number, number]>) {
      const horiz = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.72, 7), cactusMat);
      horiz.rotation.z = Math.PI / 2;
      horiz.position.set(sx * 0.44, armY, 0);
      const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.92, 7), cactusMat);
      vert.position.set(sx * 0.75, armY + 0.42, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), cactusMat);
      cap.position.set(sx * 0.75, armY + 0.88, 0);
      group.add(horiz, vert, cap);
    }
    const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), spineMat);
    flower.position.y = 3.12;
    group.add(flower);

    group.scale.setScalar(scale);
    setShadows(group, true, true);
    return group;
  }

  // 2. Desert Oasis Palm
  if (style === 'palmeira_oasis') {
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x7c5838,
      map: textures.barkAlbedo,
      roughness: 0.9,
    });
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x3f8f47,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });

    for (let seg = 0; seg < 4; seg++) {
      const sMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - seg * 0.025, 0.25 - seg * 0.02, 1.05, 7), trunkMat);
      sMesh.position.set(seg * 0.14, 0.5 + seg * 0.92, 0);
      sMesh.rotation.z = -0.11;
      group.add(sMesh);
    }
    const topX = 0.48;
    const topY = 3.95;
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.3, 4), frondMat);
      frond.scale.set(0.45, 1, 1.35);
      frond.position.set(topX + Math.cos(a) * 0.95, topY + 0.1, Math.sin(a) * 0.95);
      frond.rotation.z = -Math.cos(a) * 1.15;
      frond.rotation.x = Math.sin(a) * 1.15;
      group.add(frond);
    }
    group.scale.setScalar(scale);
    setShadows(group, true, true);
    return group;
  }

  // 3. Astral Floating Monolith Tree (Dimensão Transcendental)
  if (style === 'monolito_astral') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.55, metalness: 0.45 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 1.2, 6), rockMat);
    base.position.y = 0.6;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), rockMat);
    spire.scale.set(0.75, 2.4, 0.75);
    spire.position.y = 3.4;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 18), glowMat);
    ring.position.y = 3.4;
    ring.rotation.x = 1.1;
    group.add(base, spire, ring);

    group.scale.setScalar(scale);
    setShadows(group, true, true);
    return group;
  }

  // Standard Rooted Trunk + Forked Branches for Remaining Tree Styles
  const trunkColor =
    style === 'betula'
      ? 0xd6d3cd
      : style === 'carbonizada' || style === 'espinho_demoniaco'
        ? 0x24191e
        : style === 'mistica' || style === 'arvore_cristal'
          ? 0x3b2c54
          : style === 'cipreste_celestial'
            ? 0xe2dcd0
            : 0x573b26;

  const trunkMat = new THREE.MeshStandardMaterial({
    color: trunkColor,
    map: style === 'betula' || style === 'cipreste_celestial' ? undefined : textures.barkAlbedo,
    roughness: 0.9,
  });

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

  for (let b = 0; b < 3; b++) {
    const ang = (b / 3) * Math.PI * 2 + 0.8;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.35, 6), trunkMat);
    branch.position.set(Math.cos(ang) * 0.48, 2.55, Math.sin(ang) * 0.48);
    branch.rotation.z = -Math.cos(ang) * 0.72;
    branch.rotation.x = Math.sin(ang) * 0.72;
    group.add(branch);
  }

  if (style === 'pinheiro' || style === 'nevado' || style === 'cipreste_celestial') {
    const foliageColor =
      style === 'nevado' ? 0x2d5347 : style === 'cipreste_celestial' ? 0xfbbf24 : 0x254f34;
    const foliageMat = new THREE.MeshStandardMaterial({
      color: foliageColor,
      emissive: style === 'cipreste_celestial' ? 0xb45309 : 0x000000,
      emissiveIntensity: style === 'cipreste_celestial' ? 0.32 : 0,
      roughness: 0.78,
    });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });

    const tiers =
      style === 'cipreste_celestial'
        ? [
            { y: 2.6, r: 1.35, h: 2.2 },
            { y: 4.1, r: 1.0, h: 2.2 },
            { y: 5.4, r: 0.65, h: 1.8 },
          ]
        : [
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
  } else if (style === 'carbonizada' || style === 'espinho_demoniaco') {
    const isDemon = style === 'espinho_demoniaco';
    const emberMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0xf43f5e : 0xea580c,
      emissive: isDemon ? 0xe11d48 : 0xc2410c,
      emissiveIntensity: 1.35,
      roughness: 0.4,
    });
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const limb = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.85, 5), trunkMat);
      limb.position.set(Math.cos(ang) * 0.58, 3.25 + (s % 2) * 0.45, Math.sin(ang) * 0.58);
      limb.rotation.z = -Math.cos(ang) * 0.55;
      limb.rotation.x = Math.sin(ang) * 0.55;
      group.add(limb);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), emberMat);
    core.position.y = 3.0;
    group.add(core);
  } else if (style === 'arvore_cristal') {
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.68,
      roughness: 0.18,
      clearcoat: 0.9,
    });
    const clusters: Array<[number, number, number, number]> = [
      [0, 3.9, 0, 1.25],
      [-0.9, 3.45, 0.45, 0.9],
      [0.9, 3.55, -0.45, 0.95],
      [0.15, 4.5, 0.35, 0.85],
    ];
    for (const [cx, cy, cz, cr] of clusters) {
      const crystalLeaf = new THREE.Mesh(new THREE.OctahedronGeometry(cr, 0), crystalMat);
      crystalLeaf.scale.set(1.05, 0.9, 1.05);
      crystalLeaf.position.set(cx, cy, cz);
      group.add(crystalLeaf);
    }
  } else {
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
 * Mossy Fallen Log & Roots for forest depth & variety.
 */
export function createFallenLog(textures: TextureBundle, mossyHex = 0x3f7a44): THREE.Group {
  const group = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x4f3622,
    map: textures.barkAlbedo,
    roughness: 0.92,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: mossyHex, roughness: 0.9 });

  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.8, 8), barkMat);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.24;
  group.add(log);

  const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mossMat);
  moss.scale.set(2.2, 0.45, 0.85);
  moss.position.set(0.1, 0.48, 0);
  group.add(moss);

  setShadows(group, true, true);
  return group;
}

/**
 * Interactive Gatherable Resource Node, Chest, or Hidden Relic 3D mesh.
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

  if (nodeType.startsWith('chest') || nodeType === 'hidden_relic') {
    if (nodeType === 'hidden_relic') {
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.45, 8), rockMat);
      pedestal.position.y = 0.225;
      const relicMat = new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xa855f7,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      });
      const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), relicMat);
      relic.position.y = 0.95;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 6, 16), relicMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.95;
      group.add(pedestal, relic, halo);
    } else {
      const bodyHex =
        nodeType === 'chest_mythic'
          ? 0x4c1d95
          : nodeType === 'chest_rare'
            ? 0x1e3a8a
            : 0x6b4423;
      const trimHex =
        nodeType === 'chest_mythic'
          ? 0xfbbf24
          : nodeType === 'chest_rare'
            ? 0x38bdf8
            : 0x94a3b8;

      const bodyMat = new THREE.MeshStandardMaterial({
        color: bodyHex,
        map: textures.woodPlankAlbedo,
        roughness: 0.72,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: trimHex,
        emissive: nodeType === 'chest_wood' ? 0x000000 : trimHex,
        emissiveIntensity: nodeType === 'chest_wood' ? 0 : 0.75,
        metalness: 0.85,
        roughness: 0.25,
      });

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.56, 0.74), bodyMat);
      base.position.y = 0.28;
      group.add(base);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.56, -0.35);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 1.12, 8, 1, false, 0, Math.PI), bodyMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.set(0, 0, 0.35);
      lidPivot.add(lid);
      group.add(lidPivot);
      group.userData.lidPivot = lidPivot;

      for (const bx of [-0.42, 0.42]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.78), trimMat);
        band.position.set(bx, 0.3, 0);
        group.add(band);
      }
      const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), trimMat);
      lock.position.set(0, 0.52, 0.4);
      group.add(lock);
    }
    setShadows(group, true, true);
    return group;
  }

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
          : nodeType === 'herb_lunar'
            ? 0x67e8f9
            : 0x34d399;
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });
    const bloomMat = new THREE.MeshStandardMaterial({
      color: petalHex,
      emissive: petalHex,
      emissiveIntensity: nodeType === 'herb_lunar' ? 1.3 : 0.8,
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
    const oreHex =
      nodeType === 'ore_mithril'
        ? 0x38bdf8
        : nodeType === 'ore_gold'
          ? 0xfbbf24
          : 0x94a3b8;
    const oreMat = new THREE.MeshStandardMaterial({
      color: oreHex,
      emissive: nodeType === 'ore_mithril' ? 0x0284c7 : 0x000000,
      emissiveIntensity: nodeType === 'ore_mithril' ? 0.6 : 0,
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
    const cHex =
      nodeType === 'crystal_astral'
        ? 0xc084fc
        : nodeType === 'crystal_ruby'
          ? 0xf43f5e
          : 0x38bdf8;
    const cMat = new THREE.MeshPhysicalMaterial({
      color: cHex,
      emissive: cHex,
      emissiveIntensity: 1.25,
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
