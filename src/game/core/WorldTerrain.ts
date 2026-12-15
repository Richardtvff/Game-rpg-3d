import * as THREE from 'three';
import { createRuneShrine } from '../assets/ProceduralModels';
import { TextureBundle } from '../assets/ProceduralTextures';
import { createStylizedNpcCharacter } from '../assets/StylizedCharacterBuilder';
import {
  createArchitecturalBuilding,
  createArmorWeaponShop,
  createBlacksmithForge,
  createDungeonGate,
  createGardenBed,
  createMarketStall,
  createMedievalCastle,
  createPotionShop,
  createVillageAnimal,
  createVillageFountain,
  createVillageLantern,
  createVillageSignpost,
  createVillageWell,
  createWalkInInteriorBuilding,
  createWarehouseBuilding,
  createWatchtower,
  getWalkInBuildingWallObstacles,
  VillageAnimalInstance,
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
  homeX: number;
  homeZ: number;
  baseYaw: number;
  y: number;
  patrolRadius: number;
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
  private fountainCrystal: THREE.Mesh | null = null;
  private villageAnimals: VillageAnimalInstance[] = [];
  private nightGlowMeshes: THREE.Mesh[] = [];
  private lastIsNight: boolean | null = null;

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
    this.buildVillageAnimals();
    this.group.add(this.customPropsGroup);

    // Collect meshes tagged for dusk/night warm illumination
    this.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.userData?.nightGlow) {
        this.nightGlowMeshes.push(m);
      }
    });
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
    textures.cobbleAlbedo.repeat.set(10, 8);
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(40, 0.12, 34), plazaMat);
    plaza.position.set(0, 0.04, 27);
    plaza.receiveShadow = true;
    this.group.add(plaza);

    // Ornate Central Village Fountain (replaces old center well spot)
    const fountain = createVillageFountain(textures);
    fountain.group.position.set(0, 0, 26);
    this.group.add(fountain.group);
    this.fountainCrystal = fountain.crystal;
    this.staticCameraColliders.push(fountain.group);
    this.staticObstacles.push({ x: 0, z: 26, radius: 2.55, height: 3.2, kind: 'prop' });

    // Side Stone Well near Potion Shop
    const well = createVillageWell(textures);
    well.position.set(-9.2, 0, 26.5);
    this.group.add(well);
    this.staticCameraColliders.push(well);
    this.staticObstacles.push({ x: -9.2, z: 26.5, radius: 1.35, height: 3.0, kind: 'prop' });

    // Flower Gardens framing the Fountain Plaza
    const gardenSpots: Array<[number, number, number, number]> = [
      [-4.6, 23.0, 0, 0xf472b6],
      [4.6, 23.0, 0, 0xfbbf24],
      [-4.6, 29.0, 0, 0x38bdf8],
      [4.6, 29.0, 0, 0xa855f7],
    ];
    for (const [gx, gz, rot, color] of gardenSpots) {
      const garden = createGardenBed(textures, color);
      garden.position.set(gx, 0, gz);
      garden.rotation.y = rot;
      this.group.add(garden);
      this.staticObstacles.push({ x: gx, z: gz, radius: 1.15, height: 0.8, kind: 'prop' });
    }

    // Directional Road Signposts
    const signSpots: Array<[number, number, number]> = [
      [-3.8, 10.5, 0.2],
      [3.8, 49.0, -0.4],
      [-11.5, 13.0, 1.1],
    ];
    for (const [sx, sz, rot] of signSpots) {
      const sign = createVillageSignpost(textures);
      sign.position.set(sx, groundHeightAt(sx, sz), sz);
      sign.rotation.y = rot;
      this.group.add(sign);
      this.staticObstacles.push({ x: sx, z: sz, radius: 0.35, height: 2.4, kind: 'prop' });
    }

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

    // Walk-In Accessible Village Tavern (South-Center, doorway faces -Z into the plaza!)
    const tavernX = -4.5;
    const tavernZ = 42.5;
    const tavernRotY = Math.PI;
    const tavern = createWalkInInteriorBuilding(textures, 'tavern');
    tavern.position.set(tavernX, 0, tavernZ);
    tavern.rotation.y = tavernRotY;
    this.group.add(tavern);
    this.staticCameraColliders.push(tavern);
    this.staticObstacles.push(...getWalkInBuildingWallObstacles(tavernX, tavernZ, tavernRotY, 'tavern'));

    // Walk-In Accessible Guild Sanctuary & Library (East Village Entrance, doorway faces -X)
    const guildX = 22.8;
    const guildZ = 14.8;
    const guildRotY = -Math.PI * 0.5;
    const guildHall = createWalkInInteriorBuilding(textures, 'guild');
    guildHall.position.set(guildX, 0, guildZ);
    guildHall.rotation.y = guildRotY;
    this.group.add(guildHall);
    this.staticCameraColliders.push(guildHall);
    this.staticObstacles.push(...getWalkInBuildingWallObstacles(guildX, guildZ, guildRotY, 'guild'));

    // Village Supply Warehouse & Extra Residential Houses
    const warehouse = createWarehouseBuilding(textures);
    warehouse.position.set(7.5, 0, 42.5);
    warehouse.rotation.y = Math.PI;
    this.group.add(warehouse);
    this.staticCameraColliders.push(warehouse);
    this.staticObstacles.push({ x: 7.5, z: 42.5, radius: 3.9, height: 6.2, kind: 'building' });

    const houses = [
      { x: -22.5, z: 29, rotY: Math.PI * 0.5, roofHex: 0x8a3426 },
      { x: 22.5, z: 29, rotY: -Math.PI * 0.5, roofHex: 0x854d0e },
      { x: -22.5, z: 14.5, rotY: Math.PI * 0.45, roofHex: 0x3f6212 },
      { x: -19.5, z: 42.5, rotY: Math.PI * 0.85, roofHex: 0x1e3a8a },
      { x: 19.5, z: 42.5, rotY: -Math.PI * 0.85, roofHex: 0x7c2d12 },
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
      [5.5, 19.8, -0.35, 0xd97706],
      [-5.5, 19.8, 0.35, 0x059669],
      [-4.2, 34.5, 2.8, 0x7c3aed],
      [6.2, 33.8, -2.7, 0xe11d48],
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

    // Warm Street Lanterns along Roads & Village Plaza
    const lanternCoords: Array<[number, number, number]> = [
      [-4.2, 13.5, 0],
      [4.2, 13.5, Math.PI],
      [-7.2, 26.0, 0],
      [7.2, 26.0, Math.PI],
      [-4.8, 32.5, 0],
      [4.8, 32.5, Math.PI],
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

  private buildVillageAnimals() {
    const configs: Array<{ kind: 'sheep' | 'dog' | 'bird'; x: number; z: number; r: number; speed: number; phase: number }> = [
      { kind: 'sheep', x: -11.5, z: 17.5, r: 2.2, speed: 0.45, phase: 0.2 },
      { kind: 'sheep', x: 11.2, z: 17.0, r: 2.0, speed: 0.4, phase: 2.1 },
      { kind: 'dog', x: 2.4, z: 29.5, r: 3.4, speed: 0.72, phase: 1.1 },
      { kind: 'bird', x: 0, z: 26, r: 6.5, speed: 0.9, phase: 0.0 },
      { kind: 'bird', x: -8, z: 22, r: 5.5, speed: 0.8, phase: 2.6 },
    ];

    for (const c of configs) {
      const animal = createVillageAnimal(c.kind);
      const y = c.kind === 'bird' ? 6.2 : groundHeightAt(c.x, c.z);
      animal.group.position.set(c.x, y, c.z);
      this.group.add(animal.group);
      this.villageAnimals.push({
        kind: c.kind,
        homeX: c.x,
        homeZ: c.z,
        radius: c.r,
        speed: c.speed,
        phase: c.phase,
        group: animal.group,
        head: animal.head,
        legs: animal.legs,
      });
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
        patrolRadius: number;
      }
    > = {
      npc_eldrin: { gender: 'male', hairStyle: 'noble_swept', patrolRadius: 1.1 },
      npc_lyra: { gender: 'female', hairStyle: 'long_ponytail', patrolRadius: 0 },
      npc_kael: { gender: 'male', hairStyle: 'spiky_hero', patrolRadius: 1.6 },
      npc_vespera: { gender: 'female', hairStyle: 'braided_crown', patrolRadius: 0.9 },
      npc_thorin: { gender: 'male', hairStyle: 'spiky_hero', patrolRadius: 0 },
      npc_alira: { gender: 'female', hairStyle: 'wind_bob', patrolRadius: 0 },
      npc_garrick: { gender: 'male', hairStyle: 'noble_swept', patrolRadius: 0 },
      npc_seraphina: { gender: 'female', hairStyle: 'long_ponytail', patrolRadius: 0 },
      npc_zarath: { gender: 'male', hairStyle: 'noble_swept', patrolRadius: 1.2 },
    };

    for (const bp of WORLD_NPCS) {
      const y = groundHeightAt(bp.x, bp.z);
      const style = npcStyles[bp.id] ?? { gender: 'male', hairStyle: 'noble_swept', patrolRadius: 0 };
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

      if (style.patrolRadius === 0) {
        this.staticObstacles.push({
          x: bp.x,
          z: bp.z,
          radius: 0.65,
          height: 1.9,
          kind: 'npc',
        });
      }

      this.npcs.push({
        id: bp.id,
        x: bp.x,
        z: bp.z,
        homeX: bp.x,
        homeZ: bp.z,
        baseYaw: bp.facingYaw,
        y,
        patrolRadius: style.patrolRadius,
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
      const liveNpc = this.npcs.find((n) => n.id === bp.id);
      const nx = liveNpc?.x ?? bp.x;
      const nz = liveNpc?.z ?? bp.z;
      const d = Math.hypot(px - nx, pz - nz);
      if (d < bestDist) {
        bestDist = d;
        best = {
          id: bp.id,
          name: bp.name,
          title: bp.title,
          role: bp.role,
          merchantId: bp.merchantId,
          x: nx,
          z: nz,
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
        isChest: node.isChest,
        rarity: node.rarity,
      },
    };
  }

  /**
   * Resolves horizontal circle-vs-obstacle collision across both Village hubs and streamed chunks.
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

  public update(elapsed: number, playerX = 0, playerZ = 0, isNight = false) {
    this.chunkManager.update(playerX, playerZ);

    for (const s of this.shrines) {
      s.crystal.rotation.y = elapsed * (s.purified ? 1.8 : 0.9);
      s.crystal.position.y = 2.35 + Math.sin(elapsed * 2.2 + s.id) * 0.14;
      s.ring.rotation.z = elapsed * (s.purified ? -1.4 : 0.7);
    }

    if (this.fountainCrystal) {
      this.fountainCrystal.rotation.y = elapsed * 1.4;
      this.fountainCrystal.position.y = 2.85 + Math.sin(elapsed * 2.4) * 0.08;
    }

    // Animated NPC routines & idle breathing
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      n.markerMesh.position.y = 2.42 + Math.sin(elapsed * 2.6 + i) * 0.08;
      n.markerMesh.rotation.y = elapsed * 1.4;

      const distToPlayer = Math.hypot(playerX - n.x, playerZ - n.z);
      if (n.patrolRadius > 0 && distToPlayer > 4.2) {
        const ang = elapsed * 0.42 + i * 1.7;
        const nx = n.homeX + Math.cos(ang) * n.patrolRadius;
        const nz = n.homeZ + Math.sin(ang) * n.patrolRadius;
        n.x = nx;
        n.z = nz;
        n.group.position.set(nx, groundHeightAt(nx, nz), nz);
        n.group.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
      } else if (distToPlayer <= 4.2) {
        n.group.rotation.y = Math.atan2(playerX - n.x, playerZ - n.z);
      } else {
        n.group.rotation.y = n.baseYaw + Math.sin(elapsed * 0.7 + i) * 0.18;
      }
      n.group.scale.y = 1 + Math.sin(elapsed * 2.1 + i) * 0.014;
    }

    // Animated Village Animals (only update when within 65m of player for Android perf)
    if (Math.hypot(playerX, playerZ - 26) < 68) {
      for (const a of this.villageAnimals) {
        const t = elapsed * a.speed + a.phase;
        if (a.kind === 'bird') {
          const bx = a.homeX + Math.cos(t) * a.radius;
          const bz = a.homeZ + Math.sin(t) * a.radius;
          a.group.position.set(bx, 6.4 + Math.sin(t * 2.2) * 0.7, bz);
          a.group.rotation.y = Math.atan2(-Math.sin(t), Math.cos(t));
          const flap = Math.sin(elapsed * 12 + a.phase) * 0.55;
          if (a.legs[0]) a.legs[0].rotation.z = flap;
          if (a.legs[1]) a.legs[1].rotation.z = -flap;
        } else {
          const ax = a.homeX + Math.cos(t) * a.radius;
          const az = a.homeZ + Math.sin(t * 0.85) * a.radius;
          a.group.position.set(ax, groundHeightAt(ax, az), az);
          a.group.rotation.y = Math.atan2(
            -Math.sin(t) * a.radius,
            Math.cos(t * 0.85) * 0.85 * a.radius,
          );
          const stride = Math.sin(elapsed * (a.kind === 'dog' ? 6.5 : 3.6) + a.phase) * 0.35;
          a.legs.forEach((leg, idx) => {
            leg.rotation.x = idx % 2 === 0 ? stride : -stride;
          });
          a.head.rotation.x = a.kind === 'sheep' ? Math.sin(elapsed * 1.3 + a.phase) * 0.18 + 0.1 : 0;
        }
      }
    }

    if (this.lastIsNight !== isNight) {
      this.lastIsNight = isNight;
      const intensity = isNight ? 2.4 : 0.75;
      for (const mesh of this.nightGlowMeshes) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && typeof mat.emissiveIntensity === 'number') {
          mat.emissiveIntensity = intensity;
        }
      }
    }

    if (this.dungeonVortex) {
      this.dungeonVortex.rotation.z = elapsed * 1.1;
    }
  }

  public dispose() {
    this.chunkManager.dispose();
  }
}
