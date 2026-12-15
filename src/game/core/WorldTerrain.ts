import * as THREE from 'three';
import { createRuneShrine } from '../assets/ProceduralModels';
import { TextureBundle } from '../assets/ProceduralTextures';
import { createStylizedNpcCharacter } from '../assets/StylizedCharacterBuilder';
import {
  createArchitecturalBuilding,
  createArmorWeaponShop,
  createBlacksmithForge,
  createDungeonGate,
  createMarketStall,
  createMedievalCastle,
  createPotionShop,
  createTavernBuilding,
  createVillageLantern,
  createVillageWell,
  createWarehouseBuilding,
  createWatchtower,
} from '../assets/WorldStructures';
import { WORLD_NPCS } from '../rpg/QuestCatalog';
import {
  CollisionObstacle,
  GatherNodeSummary,
  NpcSummary,
  QuestProgressState,
} from '../types';
import { CHUNK_SIZE, ChunkManager, GatherNodeInstance } from '../world/ChunkManager';
import { createRiverBridge } from '../world/FloraAndNature';
import { getZoneAt, groundHeightAt, ZONE_CATALOG } from '../world/WorldNoise';

export { getZoneAt, groundHeightAt, ZONE_CATALOG };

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

export interface WorldNpcInstance {
  id: string;
  x: number;
  z: number;
  y: number;
  group: THREE.Group;
  markerMesh: THREE.Group;
  setMarker: (marker: 'none' | 'available' | 'turnin') => void;
}

export class WorldTerrain {
  public readonly group = new THREE.Group();
  public readonly staticObstacles: CollisionObstacle[] = [];
  public readonly shrines: ShrineInstance[] = [];
  public readonly npcs: WorldNpcInstance[] = [];
  public readonly staticCameraColliders: THREE.Object3D[] = [];
  public readonly customPropsGroup = new THREE.Group();
  public readonly chunkManager: ChunkManager;

  private dungeonVortex: THREE.Mesh | null = null;

  constructor(textures: TextureBundle, harvestedNodes: Record<string, number> = {}) {
    this.chunkManager = new ChunkManager(textures, harvestedNodes);
    this.group.add(this.chunkManager.group);
    this.chunkManager.update(0, 0);

    this.buildCentralSanctuaryDais(textures);
    this.buildMedievalVillage(textures);
    this.buildRoyalCastle(textures);
    this.buildDungeonEntrance(textures);
    this.buildRuneShrines(textures);
    this.buildRiverBridges(textures);
    this.buildWorldNpcs(textures);
    this.group.add(this.customPropsGroup);
  }

  public get cameraColliders(): THREE.Object3D[] {
    return [...this.staticCameraColliders, ...this.chunkManager.cameraColliders];
  }

  private buildCentralSanctuaryDais(textures: TextureBundle) {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x6c7582,
      map: textures.stoneAlbedo,
      roughnessMap: textures.stoneRoughness,
      roughness: 0.84,
      metalness: 0.1,
    });

    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.4, 0.24, 18),
      stoneMat,
    );
    outerRing.position.y = 0.12;
    outerRing.receiveShadow = true;
    this.group.add(outerRing);

    const innerDais = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.1, 0.18, 14),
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
        opacity: 0.48,
        side: THREE.DoubleSide,
      }),
    );
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.41;
    this.group.add(runeRing);
  }

  private buildMedievalVillage(textures: TextureBundle) {
    // Central Village Cobblestone Plaza Apron
    const plazaMat = new THREE.MeshStandardMaterial({
      color: 0x7c828d,
      map: textures.cobbleAlbedo,
      roughness: 0.9,
    });
    textures.cobbleAlbedo.repeat.set(9, 7);
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 28), plazaMat);
    plaza.position.set(0, 0.04, 26);
    plaza.receiveShadow = true;
    this.group.add(plaza);

    // Central Well
    const well = createVillageWell(textures);
    well.position.set(0, 0, 26);
    this.group.add(well);
    this.staticCameraColliders.push(well);
    this.staticObstacles.push({ x: 0, z: 26, radius: 1.4, height: 3.0, kind: 'prop' });

    // Blacksmith Forge (East North)
    const forge = createBlacksmithForge(textures);
    forge.position.set(17.5, 0, 22);
    forge.rotation.y = -Math.PI * 0.5;
    this.group.add(forge);
    this.staticCameraColliders.push(forge);
    this.staticObstacles.push({ x: 17.5, z: 22, radius: 3.8, height: 6, kind: 'building' });

    // Potion & Alchemy Shop (West North)
    const potionShop = createPotionShop(textures);
    potionShop.position.set(-16.5, 0, 22);
    potionShop.rotation.y = Math.PI * 0.5;
    this.group.add(potionShop);
    this.staticCameraColliders.push(potionShop);
    this.staticObstacles.push({ x: -16.5, z: 22, radius: 3.4, height: 5.5, kind: 'building' });

    // Weapons Guild Shop (East South)
    const weaponShop = createArmorWeaponShop(textures, 'weapons');
    weaponShop.position.set(14.8, 0, 35);
    weaponShop.rotation.y = -Math.PI * 0.35;
    this.group.add(weaponShop);
    this.staticCameraColliders.push(weaponShop);
    this.staticObstacles.push({ x: 14.8, z: 35, radius: 3.3, height: 5.5, kind: 'building' });

    // Armor Guild Shop (West South)
    const armorShop = createArmorWeaponShop(textures, 'armor');
    armorShop.position.set(-14.8, 0, 35);
    armorShop.rotation.y = Math.PI * 0.35;
    this.group.add(armorShop);
    this.staticCameraColliders.push(armorShop);
    this.staticObstacles.push({ x: -14.8, z: 35, radius: 3.3, height: 5.5, kind: 'building' });

    // 2-Story Village Tavern (South-Center)
    const tavern = createTavernBuilding(textures);
    tavern.position.set(-4.5, 0, 42.5);
    tavern.rotation.y = Math.PI;
    this.group.add(tavern);
    this.staticCameraColliders.push(tavern);
    this.staticObstacles.push({ x: -4.5, z: 42.5, radius: 4.1, height: 8, kind: 'building' });

    // Village Supply Warehouse & Residential Houses
    const warehouse = createWarehouseBuilding(textures);
    warehouse.position.set(7.5, 0, 42.5);
    warehouse.rotation.y = Math.PI;
    this.group.add(warehouse);
    this.staticCameraColliders.push(warehouse);
    this.staticObstacles.push({ x: 7.5, z: 42.5, radius: 3.9, height: 6.2, kind: 'building' });

    const houses = [
      { x: -22.5, z: 29, rotY: Math.PI * 0.5, roofHex: 0x8a3426 },
      { x: 22.5, z: 29, rotY: -Math.PI * 0.5, roofHex: 0x854d0e },
    ];
    for (const h of houses) {
      const house = createArchitecturalBuilding(textures, { roofHex: h.roofHex });
      house.position.set(h.x, 0, h.z);
      house.rotation.y = h.rotY;
      this.group.add(house);
      this.staticCameraColliders.push(house);
      this.staticObstacles.push({ x: h.x, z: h.z, radius: 3.4, height: 5.6, kind: 'building' });
    }

    // Market Stalls around Plaza
    const stalls: Array<[number, number, number, number]> = [
      [5.5, 20.2, -0.35, 0xd97706],
      [-5.5, 20.2, 0.35, 0x059669],
      [-4.2, 34.5, 2.8, 0x7c3aed],
    ];
    for (const [sx, sz, rot, color] of stalls) {
      const stall = createMarketStall(textures, color);
      stall.position.set(sx, 0, sz);
      stall.rotation.y = rot;
      this.group.add(stall);
      this.staticObstacles.push({ x: sx, z: sz, radius: 1.6, height: 2.5, kind: 'prop' });
    }

    // Twin Village Gate Watchtowers
    for (const wx of [-8.5, 8.5]) {
      const tower = createWatchtower(textures);
      tower.position.set(wx, 0, 10.5);
      this.group.add(tower);
      this.staticCameraColliders.push(tower);
      this.staticObstacles.push({ x: wx, z: 10.5, radius: 2.2, height: 11, kind: 'building' });
    }

    // Warm Street Lanterns along Roads
    const lanternCoords: Array<[number, number, number]> = [
      [-4.2, 13.5, 0],
      [4.2, 13.5, Math.PI],
      [-4.8, 29.5, 0],
      [4.8, 29.5, Math.PI],
      [-4.2, -16, 0],
      [4.2, -16, Math.PI],
    ];
    for (const [lx, lz, rot] of lanternCoords) {
      const y = groundHeightAt(lx, lz);
      const post = createVillageLantern(textures);
      post.position.set(lx, y, lz);
      post.rotation.y = rot;
      this.group.add(post);
      this.staticObstacles.push({ x: lx, z: lz, radius: 0.35, height: 3.2, kind: 'prop' });
    }
  }

  private buildRiverBridges(textures: TextureBundle) {
    // Main South Imperial Road bridge over the river (~z=56)
    const bridgeZ = 56;
    const bridge = createRiverBridge(textures);
    bridge.position.set(0, -0.75, bridgeZ);
    this.group.add(bridge);
    this.staticCameraColliders.push(bridge);

    // West Forest bridge (~x=-46, z=-28)
    const westBridge = createRiverBridge(textures);
    westBridge.position.set(-46, -0.75, -28);
    westBridge.rotation.y = Math.PI / 2;
    this.group.add(westBridge);
    this.staticCameraColliders.push(westBridge);
  }

  private buildRoyalCastle(textures: TextureBundle) {
    const cx = 0;
    const cz = -69;
    const cy = groundHeightAt(cx, cz);
    const castle = createMedievalCastle(textures);
    castle.position.set(cx, cy, cz);
    this.group.add(castle);
    this.staticCameraColliders.push(castle);

    this.staticObstacles.push(
      { x: -8.6, z: cz + 0.8, radius: 2.8, height: 14, kind: 'building' },
      { x: 8.6, z: cz + 0.8, radius: 2.8, height: 14, kind: 'building' },
      { x: -5.8, z: cz, radius: 3.2, height: 8, kind: 'building' },
      { x: 5.8, z: cz, radius: 3.2, height: 8, kind: 'building' },
      { x: 0, z: cz - 4.8, radius: 5.2, height: 16, kind: 'building' },
    );
  }

  private buildDungeonEntrance(textures: TextureBundle) {
    const dx = 56;
    const dz = -54;
    const dy = groundHeightAt(dx, dz);
    const gate = createDungeonGate(textures);
    gate.group.position.set(dx, dy, dz);
    gate.group.rotation.y = -Math.PI * 0.72;
    this.group.add(gate.group);
    this.staticCameraColliders.push(gate.group);
    this.dungeonVortex = gate.vortex;

    this.staticObstacles.push(
      { x: dx - 2.2, z: dz + 1.4, radius: 1.1, height: 7, kind: 'pillar' },
      { x: dx + 2.2, z: dz - 1.4, radius: 1.1, height: 7, kind: 'pillar' },
    );
  }

  private buildRuneShrines(textures: TextureBundle) {
    const shrineCoords: [number, number][] = [
      [0, -34],
      [-52, 8],
      [54, -6],
    ];

    shrineCoords.forEach(([x, z], idx) => {
      const y = groundHeightAt(x, z);
      const shrine = createRuneShrine(textures);
      shrine.group.position.set(x, y, z);
      this.group.add(shrine.group);

      this.staticObstacles.push({
        x,
        z,
        radius: 1.7,
        height: 3.2,
        kind: 'shrine',
      });
      this.staticCameraColliders.push(shrine.group);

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

  private buildWorldNpcs(textures: TextureBundle) {
    const npcStyles: Record<
      string,
      {
        gender: 'male' | 'female';
        hairStyle: 'noble_swept' | 'long_ponytail' | 'spiky_hero' | 'braided_crown' | 'wind_bob';
      }
    > = {
      npc_eldrin: { gender: 'male', hairStyle: 'noble_swept' },
      npc_lyra: { gender: 'female', hairStyle: 'long_ponytail' },
      npc_kael: { gender: 'male', hairStyle: 'spiky_hero' },
      npc_vespera: { gender: 'female', hairStyle: 'braided_crown' },
      npc_thorin: { gender: 'male', hairStyle: 'spiky_hero' },
      npc_alira: { gender: 'female', hairStyle: 'wind_bob' },
      npc_garrick: { gender: 'male', hairStyle: 'noble_swept' },
      npc_seraphina: { gender: 'female', hairStyle: 'long_ponytail' },
      npc_zarath: { gender: 'male', hairStyle: 'noble_swept' },
    };

    for (const bp of WORLD_NPCS) {
      const y = groundHeightAt(bp.x, bp.z);
      const style = npcStyles[bp.id] ?? { gender: 'male', hairStyle: 'noble_swept' };
      const built = createStylizedNpcCharacter(textures, {
        robeHex: bp.robeHex,
        accentHex: bp.accentHex,
        hairHex: bp.hairHex,
        gender: style.gender,
        hairStyle: style.hairStyle,
        marker: bp.role === 'merchant' ? 'none' : 'available',
        role: bp.role,
      });

      built.group.position.set(bp.x, y, bp.z);
      built.group.rotation.y = bp.facingYaw;
      this.group.add(built.group);

      this.staticObstacles.push({
        x: bp.x,
        z: bp.z,
        radius: 0.65,
        height: 1.9,
        kind: 'npc',
      });

      this.npcs.push({
        id: bp.id,
        x: bp.x,
        z: bp.z,
        y,
        group: built.group,
        markerMesh: built.markerMesh,
        setMarker: built.setMarker,
      });
    }
  }

  public syncNpcQuestMarkers(
    quests: Record<string, QuestProgressState>,
    giverMap: Record<string, 'none' | 'available' | 'turnin'>,
  ) {
    void quests;
    for (const npc of this.npcs) {
      npc.setMarker(giverMap[npc.id] ?? 'none');
    }
  }

  public getNearestNpc(
    px: number,
    pz: number,
    giverMap: Record<string, 'none' | 'available' | 'turnin'>,
    maxRange = 3.8,
  ): NpcSummary | null {
    let bestDist = maxRange;
    let best: NpcSummary | null = null;
    for (const bp of WORLD_NPCS) {
      const d = Math.hypot(px - bp.x, pz - bp.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          id: bp.id,
          name: bp.name,
          title: bp.title,
          role: bp.role,
          merchantId: bp.merchantId,
          x: bp.x,
          z: bp.z,
          greeting: bp.greeting,
          questMarker: giverMap[bp.id] ?? 'none',
        };
      }
    }
    return best;
  }

  public getNearestGatherNodeSummary(
    px: number,
    pz: number,
    maxRange = 3.2,
  ): { instance: GatherNodeInstance; summary: GatherNodeSummary } | null {
    const node = this.chunkManager.getNearestGatherNode(px, pz, maxRange);
    if (!node) return null;
    return {
      instance: node,
      summary: {
        id: node.id,
        nodeType: node.nodeType,
        label: node.label,
        itemId: node.itemId,
        x: node.x,
        z: node.z,
      },
    };
  }

  /**
   * Resolves horizontal circle-vs-obstacle collision across both Village hubs and streamed chunks.
   * Zero invisible arena boundary walls!
   */
  public resolveMovementCollision(
    x: number,
    z: number,
    actorRadius: number,
  ): { x: number; z: number } {
    let rx = x;
    let rz = z;

    const resolveList = (list: CollisionObstacle[]) => {
      for (const obs of list) {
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
    };

    resolveList(this.staticObstacles);
    resolveList(this.chunkManager.getActiveObstacles());

    return { x: rx, z: rz };
  }

  public getChunkCoord(x: number, z: number): { cx: number; cz: number } {
    return {
      cx: Math.floor((x + CHUNK_SIZE * 0.5) / CHUNK_SIZE),
      cz: Math.floor((z + CHUNK_SIZE * 0.5) / CHUNK_SIZE),
    };
  }

  public addImportedProp(group: THREE.Group, x: number, z: number, radius = 1.0) {
    const y = groundHeightAt(x, z);
    group.position.set(x, y, z);
    this.customPropsGroup.add(group);
    this.staticCameraColliders.push(group);
    this.staticObstacles.push({
      x,
      z,
      radius,
      height: 2.0,
      kind: 'prop',
    });
  }

  public update(elapsed: number, playerX = 0, playerZ = 0) {
    this.chunkManager.update(playerX, playerZ);

    for (const s of this.shrines) {
      s.crystal.rotation.y = elapsed * (s.purified ? 1.8 : 0.9);
      s.crystal.position.y = 2.35 + Math.sin(elapsed * 2.2 + s.id) * 0.14;
      s.ring.rotation.z = elapsed * (s.purified ? -1.4 : 0.7);
    }
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      n.markerMesh.position.y = 2.42 + Math.sin(elapsed * 2.6 + i) * 0.08;
      n.markerMesh.rotation.y = elapsed * 1.4;
    }
    if (this.dungeonVortex) {
      this.dungeonVortex.rotation.z = elapsed * 1.1;
    }
  }

  public dispose() {
    this.chunkManager.dispose();
  }
}
