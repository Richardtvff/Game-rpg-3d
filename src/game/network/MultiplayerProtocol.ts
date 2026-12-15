import {
  ActiveSkillId,
  AvatarId,
  BiomeId,
  EquippedGear,
  GatherNodeType,
  MonsterSpeciesId,
} from '../types';

export type MultiplayerConnectionStatus =
  | 'offline_local'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export interface ClientCommandPacket {
  seq: number;
  clientTimeMs: number;
  moveX: number;
  moveZ: number;
  facingYaw: number;
  sprint: boolean;
  action?:
    | { kind: 'attack'; comboStep: number }
    | { kind: 'skill'; skillId: ActiveSkillId }
    | { kind: 'dodge' }
    | { kind: 'gather'; nodeId: string }
    | { kind: 'interact_npc'; npcId: string };
}

export interface EntitySyncState {
  entityId: string;
  kind: 'player' | 'monster' | 'npc';
  speciesOrAvatar: MonsterSpeciesId | AvatarId;
  displayName: string;
  level: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  equipped?: EquippedGear;
  state: 'idle' | 'move' | 'attack' | 'hit' | 'dead';
}

export interface WorldDeltaEvent {
  eventId: string;
  serverTick: number;
  type: 'damage' | 'heal' | 'loot' | 'node_harvested' | 'node_respawned' | 'chat';
  payload: Record<string, string | number | boolean>;
}

export interface ServerSnapshotPacket {
  serverTick: number;
  serverTimeMs: number;
  lastAckClientSeq: number;
  biome: BiomeId;
  chunkCoord: { cx: number; cz: number };
  entities: EntitySyncState[];
  events: WorldDeltaEvent[];
}

export interface LatencyCompensationConfig {
  snapshotRateHz: number;
  interpolationBufferMs: number;
  maxExtrapolationMs: number;
  reconciliationThresholdUnits: number;
}

export const DEFAULT_NET_COMPENSATION: LatencyCompensationConfig = {
  snapshotRateHz: 20,
  interpolationBufferMs: 100,
  maxExtrapolationMs: 180,
  reconciliationThresholdUnits: 0.45,
};

/**
 * Authoritative MMORPG server transport contract.
 * Intentionally unpopulated with fake/simulated bots when offline.
 */
export interface IMultiplayerTransport {
  readonly status: MultiplayerConnectionStatus;
  connect(serverUrl: string, authToken: string): Promise<void>;
  disconnect(): void;
  sendCommand(cmd: ClientCommandPacket): void;
  requestChunkEntities(cx: number, cz: number, biome: BiomeId): void;
  reportNodeHarvest(nodeId: string, nodeType: GatherNodeType): void;
  onSnapshot(listener: (snapshot: ServerSnapshotPacket) => void): () => void;
  onStatusChange(listener: (status: MultiplayerConnectionStatus) => void): () => void;
}
