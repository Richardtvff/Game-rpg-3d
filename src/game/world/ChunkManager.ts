import * as THREE from 'three';
import { createRockCluster, createRuinPillar } from '../assets/ProceduralModels';
import { TextureBundle } from '../assets/ProceduralTextures';
import { CollisionObstacle, GatherNodeSummary, GatherNodeType } from '../types';
import { BIOME_DEFINITIONS } from './BiomeSystem';
import { createBiomeTree, createGatherNodeMesh } from './FloraAndNature';
import {
  getBiomeAt,
  groundHeightAt,
  hash2D,
  riverMaskAt,
  roadFactorAt,
  WATER_LEVEL,
} from './WorldNoise';

export const CHUNK_SIZE = 44;
const GATHER_RESPAWN_MS = 25000;

export interface GatherNodeInstance extends GatherNodeSummary {
  mesh: THREE.Group;
  cooldownUntil: number;
}

interface StreamedChunk {
  key: string;
  cx: number;
  cz: number;
  group: THREE.Group;
  obstacles: CollisionObstacle[];
  gatherNodes: GatherNodeInstance[];
}

const NODE_LABELS: Record<GatherNodeType, { label: string; itemId: string }> = {
  wood: { label: 'Madeira Nobre', itemId: 'mat_wood_oak' },
  herb_medicinal: { label: 'Erva Medicinal', itemId: 'mat_herb_medicinal' },
  herb_poison: { label: 'Erva Venenosa', itemId: 'mat_herb_poison' },
  herb_rare: { label: 'Lótus Dourado', itemId: 'mat_herb_rare' },
  ore_iron: { label: 'Veio de Ferro', itemId: 'mat_ore_iron' },
  ore_gold: { label: 'Veio de Ouro', itemId: 'mat_ore_gold' },
  crystal_aether: { label: 'Cristal de Éter', itemId: 'mat_crystal_aether' },
  crystal_ruby: { label: 'Cristal Rubi', itemId: 'mat_crystal_ruby' },
};

function disposeChunkObject(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m?.dispose();
      }
    }
  });
}

/**
 * Streams 3D open-world terrain chunks, biome vegetation, water planes, ruins & gatherable nodes
 * infinitely around the player with strict memory cleanup when chunks unload.
 */
export class ChunkManager {
  public readonly group = new THREE.Group();
  public readonly cameraColliders: THREE.Object3D[] = [];

  private chunks = new Map<string, StreamedChunk>();
  private textures: TextureBundle;
  private renderDistance: 1 | 2 | 3 = 2;
  private foliageDensity = 0.85;
  private lastCenterChunkKey = '';
  private harvestedCooldowns: Record<string, number>;

  constructor(textures: TextureBundle, harvestedCooldowns: Record<string, number> = {}) {
    this.textures = textures;
    this.harvestedCooldowns = harvestedCooldowns;
  }

  public get harvestedNodes(): Record<string, number> {
    return this.harvestedCooldowns;
  }

  public setSettings(renderDistance: 1 | 2 | 3, foliageDensity: number) {
    const changed =
      this.renderDistance !== renderDistance ||
      Math.abs(this.foliageDensity - foliageDensity) > 0.12;
    this.renderDistance = renderDistance;
    this.foliageDensity = foliageDensity;
    if (changed) {
      this.clearAllChunks();
      this.lastCenterChunkKey = '';
    }
  }

  public setTextures(textures: TextureBundle) {
    this.textures = textures;
    this.clearAllChunks();
    this.lastCenterChunkKey = '';
  }

  public update(playerX: number, playerZ: number) {
    const cx = Math.floor((playerX + CHUNK_SIZE * 0.5) / CHUNK_SIZE);
    const cz = Math.floor((playerZ + CHUNK_SIZE * 0.5) / CHUNK_SIZE);
    const centerKey = `${cx},${cz}`;

    if (centerKey === this.lastCenterChunkKey && this.chunks.size > 0) {
      this.refreshNodeRespawns();
      return;
    }
    this.lastCenterChunkKey = centerKey;

    const needed = new Set<string>();
    const r = this.renderDistance;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const ncx = cx + dx;
        const ncz = cz + dz;
        const key = `${ncx},${ncz}`;
        needed.add(key);
        if (!this.chunks.has(key)) {
          const built = this.buildChunk(ncx, ncz);
          this.chunks.set(key, built);
          this.group.add(built.group);
        }
      }
    }

    for (const [key, chunk] of this.chunks.entries()) {
      if (!needed.has(key)) {
        this.group.remove(chunk.group);
        disposeChunkObject(chunk.group);
        this.chunks.delete(key);
      }
    }

    this.rebuildCameraColliders();
    this.refreshNodeRespawns();
  }

  private refreshNodeRespawns() {
    const now = Date.now();
    for (const chunk of this.chunks.values()) {
      for (const node of chunk.gatherNodes) {
        if (!node.mesh.visible && now >= node.cooldownUntil) {
          node.mesh.visible = true;
          delete this.harvestedCooldowns[node.id];
        }
      }
    }
  }

  private rebuildCameraColliders() {
    this.cameraColliders.length = 0;
    for (const chunk of this.chunks.values()) {
      const terrain = chunk.group.getObjectByName('ChunkTerrain');
      if (terrain) this.cameraColliders.push(terrain);
    }
  }

  private buildChunk(cx: number, cz: number): StreamedChunk {
    const key = `${cx},${cz}`;
    const chunkGroup = new THREE.Group();
    const obstacles: CollisionObstacle[] = [];
    const gatherNodes: GatherNodeInstance[] = [];

    const originX = cx * CHUNK_SIZE;
    const originZ = cz * CHUNK_SIZE;

    // 1. Chunk Terrain Surface Mesh with Biome Vertex Colors
    const segs = 22;
    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();
    const sec = new THREE.Color();
    const roadColor = new THREE.Color(0x8c775c);
    const cobbleColor = new THREE.Color(0x6e737b);
    const sandColor = new THREE.Color(0x9a8b68);

    let hasWater = false;

    for (let i = 0; i < pos.count; i++) {
      const wx = originX + pos.getX(i);
      const wz = originZ + pos.getZ(i);
      const wy = groundHeightAt(wx, wz);
      pos.setY(i, wy);

      if (wy < WATER_LEVEL + 0.05) hasWater = true;

      const biome = getBiomeAt(wx, wz);
      const bDef = BIOME_DEFINITIONS[biome];
      const blend = 0.5 + 0.5 * Math.sin(wx * 0.08 + wz * 0.07);
      col.setHex(bDef.primaryGroundHex);
      sec.setHex(bDef.secondaryGroundHex);
      col.lerp(sec, blend * 0.65);

      // Village cobblestone pad
      if (wz >= 8 && wz <= 46 && Math.abs(wx) <= 25) {
        col.lerp(cobbleColor, 0.52);
      }

      // Riverbank sand
      const river = riverMaskAt(wx, wz);
      if (river > 0.15) {
        col.lerp(sandColor, river * 0.72);
      }

      const road = roadFactorAt(wx, wz);
      if (road > 0.01) {
        col.lerp(roadColor, road * 0.82);
      }

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: this.textures.terrainAlbedo,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.2,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.name = 'ChunkTerrain';
    terrainMesh.position.set(originX, 0, originZ);
    terrainMesh.receiveShadow = true;
    chunkGroup.add(terrainMesh);

    // 2. Water Plane if any vertex in chunk dips below WATER_LEVEL
    if (hasWater) {
      const waterGeo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, 1, 1);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        roughness: 0.14,
        metalness: 0.1,
        transparent: true,
        opacity: 0.76,
      });
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.position.set(originX, WATER_LEVEL, originZ);
      waterMesh.receiveShadow = true;
      chunkGroup.add(waterMesh);
    }

    // Center biome metadata for scattering flora & nodes
    const centerBiome = getBiomeAt(originX, originZ);
    const biomeDef = BIOME_DEFINITIONS[centerBiome];

    const isSafeHubPoint = (wx: number, wz: number) => {
      if (Math.hypot(wx, wz) < 16) return true;
      if (wz >= 4 && wz <= 50 && Math.abs(wx) <= 29) return true;
      if (Math.hypot(wx, wz + 69) < 17) return true;
      if (Math.hypot(wx - 56, wz + 54) < 12) return true;
      if (roadFactorAt(wx, wz) > 0.22) return true;
      if (groundHeightAt(wx, wz) < WATER_LEVEL + 0.12) return true;
      return false;
    };

    // 3. Multi-part Biome Trees
    const targetTrees = Math.round(biomeDef.treeDensity * this.foliageDensity);
    for (let i = 0; i < targetTrees; i++) {
      const hx = (hash2D(cx * 31 + i, cz * 17, 21) - 0.5) * (CHUNK_SIZE - 5);
      const hz = (hash2D(cx * 19, cz * 29 + i, 37) - 0.5) * (CHUNK_SIZE - 5);
      const wx = originX + hx;
      const wz = originZ + hz;
      if (isSafeHubPoint(wx, wz)) continue;

      const styleIdx = Math.floor(hash2D(wx, wz, 51) * biomeDef.treeStyles.length);
      const treeStyle = biomeDef.treeStyles[styleIdx] ?? 'carvalho';
      const scale = 0.85 + hash2D(wx, wz, 63) * 0.5;
      const tree = createBiomeTree(treeStyle, this.textures, scale);
      tree.position.set(wx, groundHeightAt(wx, wz) - 0.08, wz);
      tree.rotation.y = hash2D(wx, wz, 79) * Math.PI * 2;
      chunkGroup.add(tree);

      obstacles.push({
        x: wx,
        z: wz,
        radius: 0.65 * scale,
        height: 4.8 * scale,
        kind: 'tree',
      });
    }

    // 4. Instanced Biome Grass Tufts
    const grassCount = Math.max(2, Math.round(biomeDef.grassDensity * this.foliageDensity));
    const tuftGeo = new THREE.ConeGeometry(0.16, 0.52, 4);
    tuftGeo.translate(0, 0.24, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: biomeDef.grassHex,
      roughness: 0.9,
      metalness: 0,
    });
    const instGrass = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
    const dummy = new THREE.Object3D();
    let placedGrass = 0;

    for (let g = 0; g < grassCount; g++) {
      const wx = originX + (hash2D(cx * 41 + g, cz * 13, 101) - 0.5) * (CHUNK_SIZE - 2);
      const wz = originZ + (hash2D(cx * 23, cz * 37 + g, 107) - 0.5) * (CHUNK_SIZE - 2);
      const wy = groundHeightAt(wx, wz);
      if (wy < WATER_LEVEL + 0.08 || (wz >= 8 && wz <= 46 && Math.abs(wx) <= 25)) continue;

      dummy.position.set(wx, wy, wz);
      dummy.rotation.set(0.08 * Math.sin(g), g * 1.3, 0.08 * Math.cos(g));
      const sc = 0.75 + hash2D(wx, wz, 113) * 0.55;
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      instGrass.setMatrixAt(placedGrass++, dummy.matrix);
    }
    instGrass.count = placedGrass;
    instGrass.instanceMatrix.needsUpdate = true;
    instGrass.computeBoundingSphere();
    if (placedGrass > 0) chunkGroup.add(instGrass);
    else {
      tuftGeo.dispose();
      tuftMat.dispose();
    }

    // 5. Biome Boulders & Ruin Arches
    if (hash2D(cx, cz, 211) > 0.35) {
      const rx = originX + (hash2D(cx, cz, 223) - 0.5) * (CHUNK_SIZE - 8);
      const rz = originZ + (hash2D(cx, cz, 227) - 0.5) * (CHUNK_SIZE - 8);
      if (!isSafeHubPoint(rx, rz)) {
        const sc = 1.0 + hash2D(rx, rz, 233) * 0.65;
        const rock = createRockCluster(this.textures, sc);
        rock.position.set(rx, groundHeightAt(rx, rz), rz);
        rock.rotation.y = hash2D(rx, rz, 239) * Math.PI * 2;
        chunkGroup.add(rock);
        obstacles.push({
          x: rx,
          z: rz,
          radius: 1.35 * sc,
          height: 1.8 * sc,
          kind: 'rock',
        });
      }
    }

    if (centerBiome === 'ruinas' && hash2D(cx, cz, 307) > 0.55) {
      const px = originX + (hash2D(cx, cz, 311) - 0.5) * 20;
      const pz = originZ + (hash2D(cx, cz, 313) - 0.5) * 20;
      if (!isSafeHubPoint(px, pz)) {
        const broken = hash2D(px, pz, 317) > 0.45;
        const pillar = createRuinPillar(this.textures, 4.8, broken);
        pillar.position.set(px, groundHeightAt(px, pz), pz);
        chunkGroup.add(pillar);
        obstacles.push({ x: px, z: pz, radius: 0.9, height: 4.8, kind: 'pillar' });
      }
    }

    // 6. Interactive Gatherable Resource Nodes (1-3 per chunk)
    const nodeAttempts = 2 + (hash2D(cx, cz, 401) > 0.55 ? 1 : 0);
    const now = Date.now();
    for (let n = 0; n < nodeAttempts; n++) {
      const nx = originX + (hash2D(cx * 11 + n, cz * 17, 409) - 0.5) * (CHUNK_SIZE - 6);
      const nz = originZ + (hash2D(cx * 29, cz * 19 + n, 419) - 0.5) * (CHUNK_SIZE - 6);
      if (isSafeHubPoint(nx, nz)) continue;

      const nodeBiome = getBiomeAt(nx, nz);
      const nDef = BIOME_DEFINITIONS[nodeBiome];
      const nIdx = Math.floor(hash2D(nx, nz, 431) * nDef.gatherNodes.length);
      const nodeType = nDef.gatherNodes[nIdx] ?? 'wood';
      const meta = NODE_LABELS[nodeType];
      const nodeId = `node_${cx}_${cz}_${n}`;

      const mesh = createGatherNodeMesh(nodeType, this.textures);
      mesh.position.set(nx, groundHeightAt(nx, nz), nz);
      mesh.rotation.y = hash2D(nx, nz, 439) * Math.PI * 2;
      const cooldownUntil = this.harvestedCooldowns[nodeId] ?? 0;
      mesh.visible = now >= cooldownUntil;
      chunkGroup.add(mesh);

      gatherNodes.push({
        id: nodeId,
        nodeType,
        label: meta.label,
        itemId: meta.itemId,
        x: nx,
        z: nz,
        mesh,
        cooldownUntil,
      });

      obstacles.push({
        x: nx,
        z: nz,
        radius: 0.55,
        height: 1.0,
        kind: 'node',
      });
    }

    return {
      key,
      cx,
      cz,
      group: chunkGroup,
      obstacles,
      gatherNodes,
    };
  }

  public getActiveObstacles(): CollisionObstacle[] {
    const out: CollisionObstacle[] = [];
    for (const chunk of this.chunks.values()) {
      for (const obs of chunk.obstacles) {
        out.push(obs);
      }
    }
    return out;
  }

  public getNearestGatherNode(px: number, pz: number, maxRange = 3.2): GatherNodeInstance | null {
    const now = Date.now();
    let bestDist = maxRange;
    let best: GatherNodeInstance | null = null;
    for (const chunk of this.chunks.values()) {
      for (const node of chunk.gatherNodes) {
        if (!node.mesh.visible || now < node.cooldownUntil) continue;
        const d = Math.hypot(px - node.x, pz - node.z);
        if (d < bestDist) {
          bestDist = d;
          best = node;
        }
      }
    }
    return best;
  }

  public harvestNode(node: GatherNodeInstance): number {
    const until = Date.now() + GATHER_RESPAWN_MS;
    node.cooldownUntil = until;
    node.mesh.visible = false;
    this.harvestedCooldowns[node.id] = until;
    return until;
  }

  public getLoadedChunkCount(): number {
    return this.chunks.size;
  }

  public clearAllChunks() {
    for (const chunk of this.chunks.values()) {
      this.group.remove(chunk.group);
      disposeChunkObject(chunk.group);
    }
    this.chunks.clear();
    this.cameraColliders.length = 0;
  }

  public dispose() {
    this.clearAllChunks();
  }
}
