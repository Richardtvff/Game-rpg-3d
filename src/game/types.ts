import * as THREE from 'three';

export type GamePhase =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'photo'
  | 'gameover'
  | 'victory';

export interface PhotoModeSettings {
  focusDistance: number;
  aperture: number;
  fov: number;
  exposure: number;
  autoFocusHero: boolean;
}

/**
 * Legacy archetypes remain supported alongside any of the 50 official monster species IDs.
 */
export type EnemyArchetype = 'golem' | 'stalker' | 'sentinel';

export type MonsterSpeciesId =
  | 'slime'
  | 'slime_fogo'
  | 'slime_venenoso'
  | 'slime_eletrico'
  | 'lobo_selvagem'
  | 'lobo_sombrio'
  | 'javali_selvagem'
  | 'morcego_gigante'
  | 'aranha_gigante'
  | 'goblin'
  | 'goblin_arqueiro'
  | 'goblin_xama'
  | 'orc_guerreiro'
  | 'orc_bruto'
  | 'esqueleto_guerreiro'
  | 'esqueleto_arqueiro'
  | 'zumbi_podre'
  | 'fantasma'
  | 'espectro'
  | 'bandido'
  | 'assassino'
  | 'elemental_fogo'
  | 'elemental_agua'
  | 'elemental_terra'
  | 'elemental_ar'
  | 'golem_cristal'
  | 'golem_pedra'
  | 'treant'
  | 'planta_carnivora'
  | 'serpente_gigante'
  | 'escorpiao_gigante'
  | 'lagarto_guerreiro'
  | 'homen_lagarto_xama'
  | 'harpia'
  | 'gargula'
  | 'minotauro'
  | 'tita_pedra'
  | 'cavaleiro_corrompido'
  | 'sombra_errante'
  | 'demonio_menor'
  | 'demonio_fogo'
  | 'succubus'
  | 'necromante'
  | 'lich'
  | 'verme_subterraneo'
  | 'hidra'
  | 'wyvern'
  | 'grifo'
  | 'behemoth'
  | 'dragao_anciao'
  // Special Boss / Divine / Transcendental Bosses
  | 'serafim_divino'
  | 'entidade_transcendental'
  | 'senhor_demonio'
  // Backward-compatible legacy aliases
  | EnemyArchetype;

export type MonsterRank =
  | 'normal'
  | 'rare'
  | 'elite'
  | 'region_boss'
  | 'dungeon_boss'
  | 'dragon'
  | 'divine'
  | 'transcendental';

export type GLBCategory = 'player' | 'monster' | 'prop' | 'building' | 'weapon';

export type AssetCategory =
  | 'characters'
  | 'monsters'
  | 'npcs'
  | 'buildings'
  | 'trees_plants'
  | 'rocks_minerals'
  | 'weapons_armor'
  | 'items_resources'
  | 'furniture_decor'
  | 'dungeons'
  | 'interactive';

export type ControlMode = 'auto' | 'desktop' | 'touch';

export type RenderQuality = 'high' | 'balanced';

export type PerformancePreset = 'low' | 'medium' | 'high';

export type ShadowQuality = 'off' | 'low' | 'high';

export type AvatarId = 'guardian' | 'shadow_blade' | 'runic_arcanist' | 'custom_glb';

export type ClassSpecializationId =
  | 'none'
  | 'aegis_paladin'
  | 'sun_berserker'
  | 'night_assassin'
  | 'wind_duelist'
  | 'chrono_mage'
  | 'rune_sage';

export type CharacterGender = 'male' | 'female';

export type HairStyleId =
  | 'spiky_hero'
  | 'noble_swept'
  | 'long_ponytail'
  | 'twin_tails'
  | 'braided_crown'
  | 'wind_bob';

export type SkinId =
  | 'aether_steel'
  | 'solar_paladin'
  | 'obsidian_eclipse'
  | 'emerald_warden'
  | 'frost_valkyrie'
  | 'crimson_ember';

export type PortraitId =
  | 'shield'
  | 'sword'
  | 'crown'
  | 'flame'
  | 'moon'
  | 'compass';

export type ItemRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic';

export type ItemCategory =
  | 'weapon_sword'
  | 'weapon_staff'
  | 'armor'
  | 'helmet'
  | 'boots'
  | 'gloves'
  | 'ring'
  | 'potion'
  | 'material';

export type EquipSlot =
  | 'weapon'
  | 'armor'
  | 'helmet'
  | 'boots'
  | 'gloves'
  | 'ring';

export type MerchantId =
  | 'geral'
  | 'ferreiro'
  | 'pocoes'
  | 'armas'
  | 'armaduras'
  | 'raros';

export type GatherNodeType =
  | 'wood'
  | 'herb_medicinal'
  | 'herb_poison'
  | 'herb_rare'
  | 'herb_lunar'
  | 'ore_iron'
  | 'ore_gold'
  | 'ore_mithril'
  | 'crystal_aether'
  | 'crystal_ruby'
  | 'crystal_astral'
  | 'chest_wood'
  | 'chest_rare'
  | 'chest_mythic'
  | 'hidden_relic';

export type BiomeId =
  | 'pradaria'
  | 'floresta'
  | 'floresta_encantada'
  | 'ruinas'
  | 'deserto'
  | 'neve'
  | 'pantano'
  | 'vulcao'
  | 'celestial'
  | 'terras_demoniacas'
  | 'transcendental';

export interface RpgAttributes {
  maxHp: number;
  maxMana: number;
  strength: number;
  defense: number;
  agility: number;
  intelligence: number;
}

export interface ItemVisualStyle {
  primaryHex: number;
  accentHex: number;
  glowHex: number;
  weaponKind?: 'sword' | 'greatsword' | 'dagger' | 'staff';
}

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  equipSlot?: EquipSlot;
  description: string;
  levelReq: number;
  price: number;
  sellPrice: number;
  maxStack: number;
  merchantTypes?: MerchantId[];
  stats?: Partial<RpgAttributes>;
  healHp?: number;
  restoreMana?: number;
  visual?: ItemVisualStyle;
}

export interface InventoryEntry {
  instanceId: string;
  itemId: string;
  quantity: number;
  slotIndex: number;
}

export type EquippedGear = Record<EquipSlot, string | null>;

export type QuestKind = 'main' | 'side' | 'hunt' | 'gather' | 'boss';

export type QuestObjectiveType =
  | 'kill_any'
  | 'kill_archetype'
  | 'purify_shrine'
  | 'visit_zone'
  | 'talk_npc'
  | 'gather_item';

export interface QuestObjective {
  id: string;
  label: string;
  type: QuestObjectiveType;
  target?: string;
  required: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  kind: QuestKind;
  giverNpcId: string;
  description: string;
  levelReq: number;
  objectives: QuestObjective[];
  rewards: {
    xp: number;
    coins: number;
    itemIds?: string[];
  };
}

export interface QuestProgressState {
  questId: string;
  status: 'available' | 'active' | 'ready' | 'completed';
  counts: Record<string, number>;
}

export type WorldZoneId =
  | 'sanctuary'
  | 'village'
  | 'whispering_forest'
  | 'enchanted_forest'
  | 'ancient_ruins'
  | 'royal_castle'
  | 'abyssal_dungeon'
  | 'golden_desert'
  | 'snow_peaks'
  | 'shadow_swamp'
  | 'volcanic_wastes'
  | 'celestial_highlands'
  | 'demonic_wastes'
  | 'transcendental_rift';

export interface ZoneInfo {
  id: WorldZoneId;
  biome: BiomeId;
  name: string;
  subtitle: string;
  levelRange: string;
  isSafeZone: boolean;
}

export interface NpcSummary {
  id: string;
  name: string;
  title: string;
  role: 'quest' | 'merchant' | 'mentor';
  merchantId?: MerchantId;
  x: number;
  z: number;
  greeting: string;
  questMarker: 'none' | 'available' | 'turnin';
}

export interface GatherNodeSummary {
  id: string;
  nodeType: GatherNodeType;
  label: string;
  itemId: string;
  x: number;
  z: number;
  isChest?: boolean;
  rarity?: ItemRarity;
}

export type ActiveSkillId =
  | 'rune_shockwave'
  | 'meteor_slash'
  | 'solar_aegis'
  | 'arcane_blink';

export interface ActiveSkillHudInfo {
  id: ActiveSkillId;
  name: string;
  keyLabel: string;
  manaCost: number;
  cooldown: number;
  maxCooldown: number;
  unlocked: boolean;
  level: number;
}

export interface PlayerCustomization {
  playerName: string;
  avatarId: AvatarId;
  gender: CharacterGender;
  hairStyle: HairStyleId;
  hairColorHex: string;
  skinToneHex: string;
  eyeColorHex: string;
  skinId: SkinId;
  capeColorHex: string;
  accessoryAccentHex: string;
  portraitId: PortraitId;
}

export interface PlayerRpgProfile {
  level: number;
  xp: number;
  xpToNext: number;
  coins: number;
  skillPoints: number;
  attributePoints: number;
  specialization: ClassSpecializationId;
  allocatedAttributes: RpgAttributes;
  skillLevels: Record<ActiveSkillId, number>;
  inventory: InventoryEntry[];
  equipped: EquippedGear;
  quests: Record<string, QuestProgressState>;
  discoveredZones: WorldZoneId[];
  merchantStocks: Record<string, number>;
  savedPosition: { x: number; z: number } | null;
  harvestedNodes: Record<string, number>;
  defeatedBosses?: Record<string, number>;
}

export interface GameSettings {
  controlMode: ControlMode;
  audioEnabled: boolean;
  masterVolume: number;
  quality: RenderQuality;
  performancePreset: PerformancePreset;
  fpsCap: 30 | 60;
  shadowQuality: ShadowQuality;
  renderDistance: 1 | 2 | 3;
  foliageDensity: number; // 0.35 - 1.0
  textureQuality: 'low' | 'high';
  dynamicResolution: boolean;
  batterySaver: boolean;
  showPerfStats: boolean;
  cameraSensitivity: number;
  invertCameraY: boolean;
  mobileButtonScale: number; // 0.8 - 1.3
}

export interface FloatingCombatTextEvent {
  id: number;
  text: string;
  tone: 'xp' | 'level' | 'loot' | 'coin' | 'quest';
}

export interface PlayerHudStats {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  level: number;
  xp: number;
  xpToNext: number;
  coins: number;
  skillPoints: number;
  attributePoints: number;
  specializationLabel: string;
  attributes: RpgAttributes;
  skillCooldown: number;
  skillMaxCooldown: number;
  activeSkills: ActiveSkillHudInfo[];
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number;
  wave: number;
  enemiesRemaining: number;
  shrinesPurified: number;
  totalShrines: number;
  kills: number;
  nearShrinePrompt: boolean;
  nearbyNpc: NpcSummary | null;
  nearbyGatherNode: GatherNodeSummary | null;
  currentZone: ZoneInfo;
  activeEventLabel: string | null;
  worldTimeLabel: string;
  isNight: boolean;
  playerPos: { x: number; z: number };
  chunkCoord: { cx: number; cz: number };
  discoveredZonesCount: number;
  hpPotionsCount: number;
  manaPotionsCount: number;
  activeQuestsReady: number;
  activeQuestsTotal: number;
  completedQuestsTotal: number;
  isPointerLocked: boolean;
  playerModelLabel: string;
  monsterOverrideLabel: string | null;
  importedPropsCount: number;
  fps: number;
  heapMb: number | null;
}

export interface InputState {
  moveX: number; // -1 left, +1 right
  moveY: number; // -1 backward, +1 forward
  lookDeltaX: number;
  lookDeltaY: number;
  zoomDelta: number;
  sprint: boolean;
  jumpPressed: boolean;
  attackPressed: boolean;
  dodgePressed: boolean;
  skillPressed: boolean;
  skillSlotPressed: ActiveSkillId | null;
  interactPressed: boolean;
}

export interface CollisionObstacle {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind: 'pillar' | 'tree' | 'rock' | 'shrine' | 'prop' | 'building' | 'npc' | 'node';
}

export interface ProceduralCharacterRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  cape: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  swordGroup: THREE.Group;
  swordBlade: THREE.Mesh;
  shieldGroup: THREE.Group;
  weaponMount: THREE.Group;
  helmetMount: THREE.Group;
  eyelids?: THREE.Mesh[];
  accentProp?: THREE.Object3D;
}

export interface ProceduralMonsterRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  backLeftLeg?: THREE.Group;
  backRightLeg?: THREE.Group;
  tail?: THREE.Group;
  orbiters?: THREE.Group;
  coreMesh: THREE.Mesh;
  jellyMesh?: THREE.Mesh;
  archetype: MonsterSpeciesId;
}

export interface NormalizedGLBModel {
  id: string;
  name: string;
  category: GLBCategory;
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  boundsSize: THREE.Vector3;
}

export interface ImportedAssetSummary {
  id: string;
  name: string;
  category: GLBCategory;
  animationNames: string[];
  targetArchetype?: MonsterSpeciesId;
}
