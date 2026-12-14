import * as THREE from 'three';
import { CollisionObstacle } from '../types';
import { TextureBundle } from '../assets/ProceduralTextures';
import {
  createRockCluster,
  createRuinPillar,
  createRuneShrine,
  createSculptedTree,
} from '../assets/ProceduralModels';

export interface ShrineInstance {
  id: number;
  x: number;
  z: number;
  y: number;
  purified: boolean;
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  setPurified: (purified: boolean) => void;
}

export const ARENA_PLAYABLE_RADIUS = 52;

/**
 * Deterministic terrain elevation function (flat sanctuary dais in center, gentle highlands,
 * and natural mountain ridges beyond playable radius so there are no floating walls).
 */
export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  // Flat central stone sanctuary basin
  if (dist < 10.5) {
    return 0;
  }

  const blend = THREE.MathUtils.smoothstep(dist, 10.5, 22);
  const hills =
    Math.sin(x * 0.085) * Math.cos(z * 0.085) * 1.45 +
    Math.sin(x * 0.042 + 1.2) * 0.95 +
    Math.cos(z * 0.055 - 0.7) * 0.85;

  // Natural perimeter mountain rise beyond playable bounds
  const rimStart = ARENA_PLAYABLE_RADIUS - 2;
  let rim = 0;
  if (dist > rimStart) {
    const t = Math.min((dist - rimStart) / 36, 1.35);
    rim = t * t * 11.5 + Math.sin(Math.atan2(z, x) * 9) * 1.6 * t;
  }

  return blend * hills + rim;
}

export class WorldTerrain {
  public readonly group = new THREE.Group();
  public readonly obstacles: CollisionObstacle[] = [];
  public readonly shrines: ShrineInstance[] = [];
  public readonly cameraColliders: THREE.Object3D[] = [];
  public readonly customPropsGroup = new THREE.Group();

  private grassInstanced: THREE.InstancedMesh | null = null;

  constructor(textures: TextureBundle) {
    this.buildTerrainMesh(textures);
    this.buildCentralSanctuaryDais(textures);
    this.buildRuneShrines(textures);
    this.buildRuinLandmarks(textures);
    this.buildPerimeterForestAndRocks(textures);
    this.buildInstancedGrassTufts();
    this.group.add(this.customPropsGroup);
  }

  private buildTerrainMesh(textures: TextureBundle) {
    const size = 230;
    const segments = 128;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = groundHeightAt(x, z);
      pos.setY(i, y);

      const dist = Math.hypot(x, z);
      if (dist < 11.5) {
        col.setHex(0x6b7768);
      } else if (dist > ARENA_PLAYABLE_RADIUS + 4) {
        // Rocky highland ridge tint
        const rockMix = THREE.MathUtils.clamp((y - 2) / 10, 0, 1);
        col.setHex(0x475548).lerp(new THREE.Color(0x525866), rockMix);
      } else {
        const mossVar = 0.5 + 0.5 * Math.sin(x * 0.14 + z * 0.12);
        col.setHex(0x4b6b45).lerp(new THREE.Color(0x627c4e), mossVar * 0.6);
      }

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: textures.terrainAlbedo,
      bumpMap: textures.terrainBump,
      bumpScale: 0.22,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });

    const terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    terrainMesh.name = 'HighlandTerrain';
    this.group.add(terrainMesh);
    this.cameraColliders.push(terrainMesh);
  }

  private buildCentralSanctuaryDais(textures: TextureBundle) {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x6c7582,
      map: textures.stoneAlbedo,
      roughnessMap: textures.stoneRoughness,
      roughness: 0.84,
      metalness: 0.1,
    });

    // Offset Y >= 0.04 to prevent coplanar Z-fighting
    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.4, 0.24, 16),
      stoneMat,
    );
    outerRing.position.y = 0.12;
    outerRing.receiveShadow = true;
    this.group.add(outerRing);

    const innerDais = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.1, 0.18, 12),
      stoneMat,
    );
    innerDais.position.y = 0.31;
    innerDais.receiveShadow = true;
    this.group.add(innerDais);

    const runeRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.65, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.41;
    this.group.add(runeRing);
  }

  private buildRuneShrines(textures: TextureBundle) {
    const shrineCoords: [number, number][] = [
      [0, -28],
      [-26, 20],
      [26, 20],
    ];

    shrineCoords.forEach(([x, z], idx) => {
      const y = groundHeightAt(x, z);
      const shrine = createRuneShrine(textures);
      shrine.group.position.set(x, y, z);
      this.group.add(shrine.group);

      this.obstacles.push({
        x,
        z,
        radius: 1.7,
        height: 3.2,
        kind: 'shrine',
      });
      this.cameraColliders.push(shrine.group);

      this.shrines.push({
        id: idx,
        x,
        z,
        y,
        purified: false,
        group: shrine.group,
        crystal: shrine.crystal,
        ring: shrine.ring,
        setPurified: shrine.setPurified,
      });
    });
  }

  private buildRuinLandmarks(textures: TextureBundle) {
    const pillarSpots: Array<{ x: number; z: number; h: number; broken: boolean }> = [
      { x: -8.5, z: -8.5, h: 4.4, broken: false },
      { x: 8.5, z: -8.5, h: 4.4, broken: false },
      { x: -8.5, z: 8.5, h: 4.4, broken: true },
      { x: 8.5, z: 8.5, h: 4.4, broken: false },
      { x: -18, z: -16, h: 5.0, broken: true },
      { x: 20, z: -15, h: 4.8, broken: false },
      { x: 0, z: 33, h: 5.2, broken: false },
      { x: -30, z: -4, h: 4.6, broken: true },
      { x: 31, z: -2, h: 4.6, broken: false },
    ];

    for (const p of pillarSpots) {
      const y = groundHeightAt(p.x, p.z);
      const pillar = createRuinPillar(textures, p.h, p.broken);
      pillar.position.set(p.x, y, p.z);
      this.group.add(pillar);
      this.cameraColliders.push(pillar);
      this.obstacles.push({
        x: p.x,
        z: p.z,
        radius: 0.9,
        height: p.h,
        kind: 'pillar',
      });
    }
  }

  private buildPerimeterForestAndRocks(textures: TextureBundle) {
    // Inner playable scenic rocks & trees
    const innerTrees: Array<[number, number, number]> = [
      [-19, 10, 1.1],
      [21, 9, 1.25],
      [-15, -31, 1.15],
      [17, -30, 1.0],
      [-36, 14, 1.3],
      [37, 12, 1.2],
      [-28, -28, 1.25],
      [29, -27, 1.15],
      [-12, 36, 1.1],
      [14, 37, 1.25],
    ];

    for (const [x, z, sc] of innerTrees) {
      const y = groundHeightAt(x, z);
      const tree = createSculptedTree(textures, sc);
      tree.position.set(x, y, z);
      this.group.add(tree);
      this.obstacles.push({
        x,
        z,
        radius: 0.65 * sc,
        height: 5.2 * sc,
        kind: 'tree',
      });
    }

    const rockSpots: Array<[number, number, number]> = [
      [-24, -6, 1.2],
      [24, -9, 1.35],
      [-9, -24, 1.1],
      [11, 25, 1.3],
      [-34, 28, 1.5],
      [35, -24, 1.4],
      [0, -40, 1.45],
    ];

    for (const [x, z, sc] of rockSpots) {
      const y = groundHeightAt(x, z);
      const rock = createRockCluster(textures, sc);
      rock.position.set(x, y, z);
      rock.rotation.y = x * 0.37;
      this.group.add(rock);
      this.cameraColliders.push(rock);
      this.obstacles.push({
        x,
        z,
        radius: 1.45 * sc,
        height: 1.8 * sc,
        kind: 'rock',
      });
    }

    // Instanced Perimeter Pine Grove (96 trees surrounding the highland basin)
    const treeCount = 96;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.4, 2.6, 6);
    trunkGeo.translate(0, 1.3, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c402c,
      map: textures.barkAlbedo,
      roughness: 0.92,
    });

    const crownGeo = new THREE.ConeGeometry(1.75, 4.2, 7);
    crownGeo.translate(0, 4.1, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.02,
    });

    const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const instCrowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    instTrunks.castShadow = true;
    instCrowns.castShadow = true;
    instCrowns.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + (i % 3) * 0.04;
      const radius = ARENA_PLAYABLE_RADIUS + 4 + ((i * 19) % 24);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = groundHeightAt(x, z) - 0.25;
      const scale = 0.88 + ((i * 13) % 30) / 100; // ±15% natural scale variation

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, angle * 2.1, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();

      instTrunks.setMatrixAt(i, dummy.matrix);
      instCrowns.setMatrixAt(i, dummy.matrix);

      const gShade = 0.24 + ((i * 7) % 15) / 100;
      tint.setRGB(0.14, gShade, 0.18);
      instCrowns.setColorAt(i, tint);
    }

    instTrunks.instanceMatrix.needsUpdate = true;
    instCrowns.instanceMatrix.needsUpdate = true;
    if (instCrowns.instanceColor) instCrowns.instanceColor.needsUpdate = true;
    instTrunks.computeBoundingSphere();
    instCrowns.computeBoundingSphere();

    this.group.add(instTrunks, instCrowns);
  }

  private buildInstancedGrassTufts() {
    const count = 160;
    const tuftGeo = new THREE.ConeGeometry(0.18, 0.55, 4);
    tuftGeo.translate(0, 0.25, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
    });

    this.grassInstanced = new THREE.InstancedMesh(tuftGeo, tuftMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996; // Golden angle distribution
      const r = 11.5 + Math.sqrt(i / count) * (ARENA_PLAYABLE_RADIUS - 13);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = groundHeightAt(x, z);

      dummy.position.set(x, y, z);
      dummy.rotation.set(0.08 * Math.sin(i), angle, 0.08 * Math.cos(i));
      const sc = 0.75 + ((i * 17) % 50) / 100;
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();

      this.grassInstanced.setMatrixAt(i, dummy.matrix);
      col.setHex(i % 2 === 0 ? 0x4b7744 : 0x5d8a4b);
      this.grassInstanced.setColorAt(i, col);
    }

    this.grassInstanced.instanceMatrix.needsUpdate = true;
    if (this.grassInstanced.instanceColor) {
      this.grassInstanced.instanceColor.needsUpdate = true;
    }
    this.grassInstanced.computeBoundingSphere();
    this.group.add(this.grassInstanced);
  }

  /**
   * Resolves horizontal circle-vs-obstacle & arena boundary collision.
   */
  public resolveMovementCollision(
    x: number,
    z: number,
    actorRadius: number,
  ): { x: number; z: number } {
    let rx = x;
    let rz = z;

    for (const obs of this.obstacles) {
      const dx = rx - obs.x;
      const dz = rz - obs.z;
      const minDist = actorRadius + obs.radius;
      const distSq = dx * dx + dz * dz;

      if (distSq < minDist * minDist && distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = (minDist - dist) / dist;
        rx += dx * push;
        rz += dz * push;
      }
    }

    // Keep inside natural playable highland basin
    const distFromCenter = Math.hypot(rx, rz);
    const maxR = ARENA_PLAYABLE_RADIUS - actorRadius;
    if (distFromCenter > maxR) {
      const scale = maxR / distFromCenter;
      rx *= scale;
      rz *= scale;
    }

    return { x: rx, z: rz };
  }

  public addImportedProp(group: THREE.Group, x: number, z: number, radius = 1.0) {
    const y = groundHeightAt(x, z);
    group.position.set(x, y, z);
    this.customPropsGroup.add(group);
    this.cameraColliders.push(group);
    this.obstacles.push({
      x,
      z,
      radius,
      height: 2.0,
      kind: 'prop',
    });
  }

  public update(elapsed: number) {
    for (const s of this.shrines) {
      s.crystal.rotation.y = elapsed * (s.purified ? 1.8 : 0.9);
      s.crystal.position.y = 2.35 + Math.sin(elapsed * 2.2 + s.id) * 0.14;
      s.ring.rotation.z = elapsed * (s.purified ? -1.4 : 0.7);
    }
  }
}
