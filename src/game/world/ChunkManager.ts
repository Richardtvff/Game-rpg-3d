import * as THREE from 'three';
import { createRockCluster, createRuinPillar } from '../assets/ProceduralModels';
import { TextureBundle } from '../assets/ProceduralTextures';
import {
  createPoiCamp,
  createPoiDesertOasis,
  createPoiMonument,
  createPoiRuinedFortress,
  createPoiWaterfall,
} from '../assets/WorldStructures';
import { CollisionObstacle, GatherNodeSummary, GatherNodeType, ItemRarity } from '../types';
import { BIOME_DEFINITIONS } from './BiomeSystem';
import { createBiomeTree, createFallenLog, createGatherNodeMesh } from './FloraAndNature';
import {
  getBiomeAt,
  getBiomeBlendWeightsAt,
  groundHeightAt,
  hash2D,
  riverMaskAt,
  roadFactorAt,
  WATER_LEVEL,
  WORLD_POIS,
} from './WorldNoise';

export const CHUNK_SIZE = 44;
const GATHER_RESPAWN_MS = 25000;
const CHEST_RESPAWN_MS = 120000;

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

const NODE_LABELS: Record<
  GatherNodeType,
  { label: string; itemId: string; isChest?: boolean; rarity?: ItemRarity }
> = {
  wood: { label: 'Madeira Nobre', itemId: 'mat_wood_oak', rarity: 'common' },
  herb_medicinal: { label: 'Erva Medicinal', itemId: 'mat_herb_medicinal', rarity: 'common' },
  herb_poison: { label: 'Erva Venenosa', itemId: 'mat_herb_poison', rarity: 'uncommon' },
  herb_rare: { label: 'Lótus Dourado', itemId: 'mat_herb_rare', rarity: 'rare' },
  herb_lunar: { label: 'Erva Lunar Luminescente', itemId: 'mat_herb_lunar', rarity: 'epic' },
  ore_iron: { label: 'Veio de Ferro', itemId: 'mat_ore_iron', rarity: 'common' },
  ore_gold: { label: 'Veio de Ouro', itemId: 'mat_ore_gold', rarity: 'uncommon' },
  ore_mithril: { label: 'Veio de Mithril', itemId: 'mat_ore_mithril', rarity: 'rare' },
  crystal_aether: { label: 'Cristal de Éter', itemId: 'mat_crystal_aether', rarity: 'rare' },
  crystal_ruby: { label: 'Cristal Rubi', itemId: 'mat_crystal_ruby', rarity: 'epic' },
  crystal_astral: { label: 'Cristal Astral', itemId: 'mat_crystal_astral', rarity: 'legendary' },
  chest_wood: { label: 'Baú de Madeira', itemId: 'mat_wood_oak', isChest: true, rarity: 'uncommon' },
  chest_rare: { label: 'Baú Rúnico Raro', itemId: 'mat_ore_mithril', isChest: true, rarity: 'rare' },
  chest_mythic: { label: 'Baú Mítico Ancestral', itemId: 'mat_crystal_astral', isChest: true, rarity: 'mythic' },
  hidden_relic: { label: 'Relíquia Oculta de Éter', itemId: 'mat_crystal_astral', isChest: true, rarity: 'legendary' },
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
 * Streams 3D open-world terrain chunks, smooth biome transitions, instanced flora,
 * biome landmarks/POIs, water planes, ruins & gatherable nodes/chests around the player.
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
          const lidPivot = node.mesh.userData.lidPivot as THREE.Object3D | undefined;
          if (lidPivot) lidPivot.rotation.x = 0;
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

    // 1. Chunk Terrain Surface Mesh with Smooth Multi-Biome Vertex Blending
    const segs = 22;
    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();
    const acc = new THREE.Color();
    const samplePrimary = new THREE.Color();
    const sampleSec = new THREE.Color();
    const roadColor = new THREE.Color(0x8c775c);
    const cobbleColor = new THREE.Color(0x6e737b);
    const sandColor = new THREE.Color(0xc5a876);

    let hasWater = false;

    for (let i = 0; i < pos.count; i++) {
      const wx = originX + pos.getX(i);
      const wz = originZ + pos.getZ(i);
      const wy = groundHeightAt(wx, wz);
      pos.setY(i, wy);

      if (wy < WATER_LEVEL + 0.05) hasWater = true;

      const weights = getBiomeBlendWeightsAt(wx, wz);
      const microBlend = 0.5 + 0.5 * Math.sin(wx * 0.08 + wz * 0.07);
      acc.setRGB(0, 0, 0);

      for (const { biome, weight } of weights) {
        const bDef = BIOME_DEFINITIONS[biome];
        samplePrimary.setHex(bDef.primaryGroundHex);
        sampleSec.setHex(bDef.secondaryGroundHex);
        samplePrimary.lerp(sampleSec, microBlend * 0.62);
        acc.r += samplePrimary.r * weight;
        acc.g += samplePrimary.g * weight;
        acc.b += samplePrimary.b * weight;
      }
      col.copy(acc);

      if (wz >= 8 && wz <= 46 && Math.abs(wx) <= 25) {
        col.lerp(cobbleColor, 0.55);
      }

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

    const centerBiome = getBiomeAt(originX, originZ);
    const biomeDef = BIOME_DEFINITIONS[centerBiome];

    // 2. Water / Lava Plane if any vertex dips below WATER_LEVEL
    if (hasWater) {
      const waterGeo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, 1, 1);
      waterGeo.rotateX(-Math.PI / 2);
      const isLavaBiome = centerBiome === 'vulcao' || centerBiome === 'terras_demoniacas';
      const waterMat = isLavaBiome
        ? new THREE.MeshStandardMaterial({
            color: 0xea580c,
            emissive: 0xdc2626,
            emissiveIntensity: 1.35,
            roughness: 0.3,
          })
        : new THREE.MeshPhysicalMaterial({
            color: centerBiome === 'pantano' ? 0x3b6e52 : 0x0ea5e9,
            roughness: 0.14,
            metalness: 0.1,
            transparent: true,
            opacity: 0.78,
          });
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.position.set(originX, WATER_LEVEL, originZ);
      waterMesh.receiveShadow = true;
      chunkGroup.add(waterMesh);
    }

    const isSafeHubPoint = (wx: number, wz: number) => {
      if (Math.hypot(wx, wz) < 16) return true;
      if (wz >= 4 && wz <= 50 && Math.abs(wx) <= 29) return true;
      if (Math.hypot(wx, wz + 69) < 17) return true;
      if (Math.hypot(wx - 56, wz + 54) < 12) return true;
      if (roadFactorAt(wx, wz) > 0.22) return true;
      if (groundHeightAt(wx, wz) < WATER_LEVEL + 0.14) return true;
      return false;
    };

    const isNearPoi = (wx: number, wz: number, margin = 6.5) => {
      for (const poi of WORLD_POIS) {
        if (Math.hypot(wx - poi.x, wz - poi.z) < margin) return true;
      }
      return false;
    };

    // 3. Multi-part Biome Trees (varies naturally per chunk)
    const targetTrees = Math.round(biomeDef.treeDensity * this.foliageDensity);
    for (let i = 0; i < targetTrees; i++) {
      const hx = (hash2D(cx * 31 + i, cz * 17, 21) - 0.5) * (CHUNK_SIZE - 5);
      const hz = (hash2D(cx * 19, cz * 29 + i, 37) - 0.5) * (CHUNK_SIZE - 5);
      const wx = originX + hx;
      const wz = originZ + hz;
      if (isSafeHubPoint(wx, wz) || isNearPoi(wx, wz, 7.5)) continue;

      const localBiome = getBiomeAt(wx, wz);
      const localDef = BIOME_DEFINITIONS[localBiome];
      const styleIdx = Math.floor(hash2D(wx, wz, 51) * localDef.treeStyles.length);
      const treeStyle = localDef.treeStyles[styleIdx] ?? 'carvalho';
      const scale = 0.85 + hash2D(wx, wz, 63) * 0.55;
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

    // 4. Instanced Biome Grass Tufts, Flowers & Luminous Mushrooms
    const dummy = new THREE.Object3D();

    const grassCount = Math.max(2, Math.round(biomeDef.grassDensity * this.foliageDensity));
    const tuftGeo = new THREE.ConeGeometry(0.16, 0.52, 4);
    tuftGeo.translate(0, 0.24, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: biomeDef.grassHex,
      roughness: 0.9,
      metalness: 0,
    });
    const instGrass = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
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

    // Instanced Biome Wildflowers
    const flowerCount = Math.round(biomeDef.flowerDensity * this.foliageDensity);
    if (flowerCount > 0) {
      const flowerGeo = new THREE.OctahedronGeometry(0.12, 0);
      flowerGeo.translate(0, 0.22, 0);
      const flowerMat = new THREE.MeshStandardMaterial({
        color: biomeDef.flowerHex,
        emissive: centerBiome === 'floresta_encantada' ? biomeDef.flowerHex : 0x000000,
        emissiveIntensity: centerBiome === 'floresta_encantada' ? 0.55 : 0,
        roughness: 0.65,
      });
      const instFlower = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
      let placedFlowers = 0;

      for (let f = 0; f < flowerCount; f++) {
        const wx = originX + (hash2D(cx * 53 + f, cz * 19, 149) - 0.5) * (CHUNK_SIZE - 3);
        const wz = originZ + (hash2D(cx * 17, cz * 59 + f, 157) - 0.5) * (CHUNK_SIZE - 3);
        const wy = groundHeightAt(wx, wz);
        if (wy < WATER_LEVEL + 0.1 || roadFactorAt(wx, wz) > 0.25 || (wz >= 8 && wz <= 46 && Math.abs(wx) <= 25)) continue;
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, f * 0.9, 0);
        const sc = 0.75 + hash2D(wx, wz, 163) * 0.65;
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        instFlower.setMatrixAt(placedFlowers++, dummy.matrix);
      }
      instFlower.count = placedFlowers;
      instFlower.instanceMatrix.needsUpdate = true;
      instFlower.computeBoundingSphere();
      if (placedFlowers > 0) chunkGroup.add(instFlower);
      else {
        flowerGeo.dispose();
        flowerMat.dispose();
      }
    }

    // Instanced Forest / Swamp / Enchanted Mushrooms
    const mushroomCount = Math.round(biomeDef.mushroomDensity * this.foliageDensity);
    if (mushroomCount > 0) {
      const capGeo = new THREE.ConeGeometry(0.18, 0.18, 7);
      capGeo.translate(0, 0.22, 0);
      const isGlowing = centerBiome === 'floresta_encantada' || centerBiome === 'pantano' || centerBiome === 'transcendental';
      const capHex = centerBiome === 'floresta_encantada' ? 0x67e8f9 : centerBiome === 'pantano' ? 0xa855f7 : 0xef4444;
      const capMat = new THREE.MeshStandardMaterial({
        color: capHex,
        emissive: isGlowing ? capHex : 0x000000,
        emissiveIntensity: isGlowing ? 0.75 : 0,
        roughness: 0.55,
      });
      const instMush = new THREE.InstancedMesh(capGeo, capMat, mushroomCount);
      let placedMush = 0;

      for (let m = 0; m < mushroomCount; m++) {
        const wx = originX + (hash2D(cx * 61 + m, cz * 29, 181) - 0.5) * (CHUNK_SIZE - 4);
        const wz = originZ + (hash2D(cx * 31, cz * 67 + m, 191) - 0.5) * (CHUNK_SIZE - 4);
        const wy = groundHeightAt(wx, wz);
        if (wy < WATER_LEVEL + 0.1 || roadFactorAt(wx, wz) > 0.25) continue;
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, m * 1.1, 0);
        dummy.scale.setScalar(0.8 + hash2D(wx, wz, 197) * 0.7);
        dummy.updateMatrix();
        instMush.setMatrixAt(placedMush++, dummy.matrix);
      }
      instMush.count = placedMush;
      instMush.instanceMatrix.needsUpdate = true;
      instMush.computeBoundingSphere();
      if (placedMush > 0) chunkGroup.add(instMush);
      else {
        capGeo.dispose();
        capMat.dispose();
      }
    }

    // 5. Varied Boulders, Fallen Forest Logs & Biome Ruin Arches
    if (hash2D(cx, cz, 211) > 0.32) {
      const rx = originX + (hash2D(cx, cz, 223) - 0.5) * (CHUNK_SIZE - 8);
      const rz = originZ + (hash2D(cx, cz, 227) - 0.5) * (CHUNK_SIZE - 8);
      if (!isSafeHubPoint(rx, rz) && !isNearPoi(rx, rz, 6)) {
        const sc = 1.0 + hash2D(rx, rz, 233) * 0.7;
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

    if (
      (centerBiome === 'floresta' || centerBiome === 'floresta_encantada' || centerBiome === 'pantano') &&
      hash2D(cx, cz, 271) > 0.5
    ) {
      const lx = originX + (hash2D(cx, cz, 277) - 0.5) * (CHUNK_SIZE - 10);
      const lz = originZ + (hash2D(cx, cz, 281) - 0.5) * (CHUNK_SIZE - 10);
      if (!isSafeHubPoint(lx, lz) && !isNearPoi(lx, lz, 6)) {
        const log = createFallenLog(this.textures, biomeDef.grassHex);
        log.position.set(lx, groundHeightAt(lx, lz), lz);
        log.rotation.y = hash2D(lx, lz, 283) * Math.PI;
        chunkGroup.add(log);
        obstacles.push({ x: lx, z: lz, radius: 0.9, height: 0.8, kind: 'prop' });
      }
    }

    if (
      (centerBiome === 'ruinas' || centerBiome === 'celestial' || centerBiome === 'transcendental') &&
      hash2D(cx, cz, 307) > 0.52
    ) {
      const px = originX + (hash2D(cx, cz, 311) - 0.5) * 20;
      const pz = originZ + (hash2D(cx, cz, 313) - 0.5) * 20;
      if (!isSafeHubPoint(px, pz) && !isNearPoi(px, pz, 8)) {
        const broken = hash2D(px, pz, 317) > 0.45;
        const pillar = createRuinPillar(this.textures, 4.8, broken);
        pillar.position.set(px, groundHeightAt(px, pz), pz);
        chunkGroup.add(pillar);
        obstacles.push({ x: px, z: pz, radius: 0.9, height: 4.8, kind: 'pillar' });
      }
    }

    // 6. Special Named Points of Interest (POIs) & Guaranteed Treasure Chests
    const halfChunk = CHUNK_SIZE * 0.5;
    const now = Date.now();

    for (const poi of WORLD_POIS) {
      if (
        poi.x >= originX - halfChunk &&
        poi.x < originX + halfChunk &&
        poi.z >= originZ - halfChunk &&
        poi.z < originZ + halfChunk
      ) {
        const py = groundHeightAt(poi.x, poi.z);
        let landmark: THREE.Group;
        if (poi.kind === 'camp') landmark = createPoiCamp(this.textures);
        else if (poi.kind === 'waterfall') landmark = createPoiWaterfall(this.textures);
        else if (poi.kind === 'oasis') landmark = createPoiDesertOasis(this.textures);
        else if (poi.kind === 'ruin_fort') {
          landmark = createPoiRuinedFortress(
            this.textures,
            poi.biome === 'terras_demoniacas' ? 0x2f1820 : 0x5b6472,
            poi.biome === 'terras_demoniacas' ? 0xf43f5e : 0x38bdf8,
          );
        } else if (poi.biome === 'celestial') {
          landmark = createPoiMonument(this.textures, 'celestial', 0xe2dcd0, 0xfbbf24);
        } else if (poi.biome === 'transcendental') {
          landmark = createPoiMonument(this.textures, 'astral', 0x312e81, 0xc084fc);
        } else if (poi.kind === 'crater') {
          landmark = createPoiMonument(this.textures, 'crater', 0x261d1d, 0xf97316);
        } else {
          landmark = createPoiMonument(
            this.textures,
            'tower',
            poi.biome === 'neve' ? 0x94a3b8 : 0x475569,
            poi.biome === 'neve' ? 0x7dd3fc : 0xa855f7,
          );
        }

        landmark.position.set(poi.x, py, poi.z);
        chunkGroup.add(landmark);

        // Place POI Treasure Chest nearby
        const chestX = poi.x + 2.2;
        const chestZ = poi.z + 2.4;
        const chestId = `poi_chest_${poi.id}`;
        const chestMeta = NODE_LABELS[poi.chestType];
        const chestMesh = createGatherNodeMesh(poi.chestType, this.textures);
        chestMesh.position.set(chestX, groundHeightAt(chestX, chestZ), chestZ);
        chestMesh.rotation.y = 0.4;
        const cooldownUntil = this.harvestedCooldowns[chestId] ?? 0;
        chestMesh.visible = now >= cooldownUntil;
        chunkGroup.add(chestMesh);

        gatherNodes.push({
          id: chestId,
          nodeType: poi.chestType,
          label: `${chestMeta.label} (${poi.name})`,
          itemId: chestMeta.itemId,
          x: chestX,
          z: chestZ,
          isChest: true,
          rarity: chestMeta.rarity,
          mesh: chestMesh,
          cooldownUntil,
        });
      }
    }

    // 7. Interactive Gatherable Resource Nodes + Occasional Wilderness Chests
    const nodeAttempts = 2 + (hash2D(cx, cz, 401) > 0.55 ? 1 : 0);
    for (let n = 0; n < nodeAttempts; n++) {
      const nx = originX + (hash2D(cx * 11 + n, cz * 17, 409) - 0.5) * (CHUNK_SIZE - 6);
      const nz = originZ + (hash2D(cx * 29, cz * 19 + n, 419) - 0.5) * (CHUNK_SIZE - 6);
      if (isSafeHubPoint(nx, nz) || isNearPoi(nx, nz, 5.5)) continue;

      const nodeBiome = getBiomeAt(nx, nz);
      const nDef = BIOME_DEFINITIONS[nodeBiome];
      const chestRoll = hash2D(nx, nz, 463);

      let nodeType: GatherNodeType;
      if (n === 0 && chestRoll > 0.87) {
        nodeType =
          nDef.recommendedLevel >= 14
            ? 'hidden_relic'
            : nDef.recommendedLevel >= 6
              ? 'chest_rare'
              : 'chest_wood';
      } else {
        const nIdx = Math.floor(hash2D(nx, nz, 431) * nDef.gatherNodes.length);
        nodeType = nDef.gatherNodes[nIdx] ?? 'wood';
      }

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
        isChest: meta.isChest,
        rarity: meta.rarity,
        mesh,
        cooldownUntil,
      });

      obstacles.push({
        x: nx,
        z: nz,
        radius: 0.58,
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
    const respawnMs = node.isChest ? CHEST_RESPAWN_MS : GATHER_RESPAWN_MS;
    const until = Date.now() + respawnMs;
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
