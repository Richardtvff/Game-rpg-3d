import { NpcSummary, QuestDefinition } from '../types';

export interface WorldNpcBlueprint extends Omit<NpcSummary, 'questMarker'> {
  robeHex: number;
  accentHex: number;
  hairHex: number;
  facingYaw: number;
}

export const WORLD_NPCS: WorldNpcBlueprint[] = [
  // Quest & Mentor NPCs
  {
    id: 'npc_eldrin',
    name: 'Comandante Eldrin',
    title: 'Guardião da Cidadela',
    role: 'quest',
    x: -4.2,
    z: 16.2,
    facingYaw: 0.35,
    robeHex: 0x1e3a5f,
    accentHex: 0xf59e0b,
    hairHex: 0xdbeafe,
    greeting:
      'Bem-vindo à Vila de Aetheria! Explore livremente as terras além do vale — de florestas densas a picos nevados — e purifique os Santuários.',
  },
  {
    id: 'npc_kael',
    name: 'Mestre Kael',
    title: 'Caçador da Floresta',
    role: 'quest',
    x: -18.5,
    z: 14.2,
    facingYaw: 1.0,
    robeHex: 0x14532d,
    accentHex: 0x34d399,
    hairHex: 0x451a03,
    greeting:
      'Slimes, Lobos e Goblins invadiram a Floresta Sussurrante a oeste. Colete ervas e madeira enquanto mantém as estradas seguras.',
  },
  {
    id: 'npc_vespera',
    name: 'Sábia Vespera',
    title: 'Guardiã Arcana',
    role: 'mentor',
    x: 16.5,
    z: 6.5,
    facingYaw: -1.1,
    robeHex: 0x3b0764,
    accentHex: 0x38bdf8,
    hairHex: 0xe9d5ff,
    greeting:
      'Os cristais antigos ressoam pelas ruínas e picos congelados. Evolua suas habilidades ativas e especialize sua classe quando estiver pronto.',
  },

  // 6 Specialized Village Merchants
  {
    id: 'npc_lyra',
    name: 'Lyra',
    title: 'Mercadora Geral & Relíquias',
    role: 'merchant',
    merchantId: 'geral',
    x: 4.5,
    z: 21.5,
    facingYaw: -0.55,
    robeHex: 0x7c2d12,
    accentHex: 0xfbbf24,
    hairHex: 0xf59e0b,
    greeting:
      'Bem-vindo ao Mercado Central! Compro seus recursos coletados, peles e géis de slime por boas moedas, e vendo suprimentos essenciais.',
  },
  {
    id: 'npc_thorin',
    name: 'Ferreiro Thorin',
    title: 'Mestre da Forja',
    role: 'merchant',
    merchantId: 'ferreiro',
    x: 16.5,
    z: 22.8,
    facingYaw: -1.4,
    robeHex: 0x334155,
    accentHex: 0xf97316,
    hairHex: 0x7c2d12,
    greeting:
      'Aço temperado e lâminas rúnicas forjadas na brasa viva! Traga minérios de ferro e ouro se quiser negociar.',
  },
  {
    id: 'npc_alira',
    name: 'Alquimista Alira',
    title: 'Boticária de Poções',
    role: 'merchant',
    merchantId: 'pocoes',
    x: -14.8,
    z: 22.8,
    facingYaw: 1.35,
    robeHex: 0x0f766e,
    accentHex: 0x34d399,
    hairHex: 0x2dd4bf,
    greeting:
      'Poções de cura, elixires arcanos e tônicos extraídos de ervas frescas do vale!',
  },
  {
    id: 'npc_garrick',
    name: 'Mestre Garrick',
    title: 'Mercador de Armas',
    role: 'merchant',
    merchantId: 'armas',
    x: 11.2,
    z: 33.8,
    facingYaw: -0.9,
    robeHex: 0x1e3a8a,
    accentHex: 0x60a5fa,
    hairHex: 0x1e293b,
    greeting:
      'Espadas montantes, adagas sombrias e cajados para aventureiros que ousam cruzar os rios!',
  },
  {
    id: 'npc_seraphina',
    name: 'Seraphina',
    title: 'Armeira Real',
    role: 'merchant',
    merchantId: 'armaduras',
    x: -11.2,
    z: 33.8,
    facingYaw: 0.9,
    robeHex: 0x581c87,
    accentHex: 0xc084fc,
    hairHex: 0xf1f5f9,
    greeting:
      'Peitorais reforçados, elmos de cavaleiro, luvas rúnicas e botas para enfrentar até as terras vulcânicas.',
  },
  {
    id: 'npc_zarath',
    name: 'Zarath, o Viajante',
    title: 'Colecionador de Itens Raros',
    role: 'merchant',
    merchantId: 'raros',
    x: -3.2,
    z: 36.2,
    facingYaw: 0.15,
    robeHex: 0x4c1d95,
    accentHex: 0xfbbf24,
    hairHex: 0x94a3b8,
    greeting:
      'Artefatos raros, anéis antigos e relíquias trazidas das fronteiras distantes... mas meu estoque é limitado!',
  },
];

export const QUEST_CATALOG: QuestDefinition[] = [
  {
    id: 'q_main_first_steps',
    title: 'Despertar do Guardião',
    kind: 'main',
    giverNpcId: 'npc_eldrin',
    description:
      'Derrote Slimes e monstros invasores nos arredores da vila para garantir a segurança das rotas principais.',
    levelReq: 1,
    objectives: [
      {
        id: 'obj_kill_4',
        label: 'Derrotar monstros no Vale',
        type: 'kill_any',
        required: 4,
      },
    ],
    rewards: {
      xp: 140,
      coins: 120,
      itemIds: ['potion_hp_small', 'boots_leather'],
    },
  },
  {
    id: 'q_gather_village_supplies',
    title: 'Suprimentos para a Vila',
    kind: 'gather',
    giverNpcId: 'npc_eldrin',
    description:
      'Colete madeira nobre e ervas medicinais nos arredores da vila usando [E] ou o botão Coletar.',
    levelReq: 1,
    objectives: [
      {
        id: 'obj_gather_wood',
        label: 'Coletar Madeira Nobre',
        type: 'gather_item',
        target: 'mat_wood_oak',
        required: 2,
      },
      {
        id: 'obj_gather_herb',
        label: 'Coletar Ervas Medicinais',
        type: 'gather_item',
        target: 'mat_herb_medicinal',
        required: 2,
      },
    ],
    rewards: {
      xp: 180,
      coins: 150,
      itemIds: ['potion_hp_small', 'potion_mana_small'],
    },
  },
  {
    id: 'q_hunt_forest_wolves',
    title: 'Alcateia da Floresta Sussurrante',
    kind: 'hunt',
    giverNpcId: 'npc_kael',
    description:
      'Explore a Floresta Sussurrante a oeste e contenha os Lobos Selvagens e Goblins que emboscam viajantes.',
    levelReq: 1,
    objectives: [
      {
        id: 'obj_visit_forest',
        label: 'Explorar a Floresta Sussurrante',
        type: 'visit_zone',
        target: 'whispering_forest',
        required: 1,
      },
      {
        id: 'obj_kill_wolves',
        label: 'Derrotar Lobos Selvagens',
        type: 'kill_archetype',
        target: 'lobo_selvagem',
        required: 3,
      },
      {
        id: 'obj_kill_goblins',
        label: 'Derrotar Goblins Saqueadores',
        type: 'kill_archetype',
        target: 'goblin',
        required: 3,
      },
    ],
    rewards: {
      xp: 260,
      coins: 210,
      itemIds: ['armor_forest_warden'],
    },
  },
  {
    id: 'q_main_purify_shrines',
    title: 'Restauração dos Santuários',
    kind: 'main',
    giverNpcId: 'npc_eldrin',
    description:
      'Aproxime-se dos 3 Santuários Rúnicos espalhados pelo vale e purifique-os para conter a corrupção.',
    levelReq: 2,
    objectives: [
      {
        id: 'obj_shrines_3',
        label: 'Purificar Santuários Rúnicos',
        type: 'purify_shrine',
        required: 3,
      },
    ],
    rewards: {
      xp: 440,
      coins: 360,
      itemIds: ['sword_aether_claymore', 'potion_hp_greater'],
    },
  },
  {
    id: 'q_side_skeleton_ruins',
    title: 'Legião das Ruínas Antigas',
    kind: 'side',
    giverNpcId: 'npc_vespera',
    description:
      'Visite as Ruínas Antigas ao leste, neutralize Esqueletos Guerreiros e colete Minérios de Ferro.',
    levelReq: 3,
    objectives: [
      {
        id: 'obj_visit_ruins',
        label: 'Alcançar as Ruínas Antigas',
        type: 'visit_zone',
        target: 'ancient_ruins',
        required: 1,
      },
      {
        id: 'obj_kill_skeletons',
        label: 'Derrotar Esqueletos Guerreiros',
        type: 'kill_archetype',
        target: 'esqueleto_guerreiro',
        required: 3,
      },
      {
        id: 'obj_gather_iron',
        label: 'Minerar Ferro Bruto',
        type: 'gather_item',
        target: 'mat_ore_iron',
        required: 2,
      },
    ],
    rewards: {
      xp: 390,
      coins: 320,
      itemIds: ['ring_aether_loop', 'potion_mana_small'],
    },
  },
  {
    id: 'q_hunt_golems',
    title: 'Colossos de Cristal',
    kind: 'hunt',
    giverNpcId: 'npc_kael',
    description:
      'Golens de Cristal despertaram próximos ao Castelo Real e às ruínas. Derrube 3 deles.',
    levelReq: 4,
    objectives: [
      {
        id: 'obj_kill_golems',
        label: 'Derrotar Golens de Cristal',
        type: 'kill_archetype',
        target: 'golem_cristal',
        required: 3,
      },
    ],
    rewards: {
      xp: 520,
      coins: 440,
      itemIds: ['helm_knight_crest'],
    },
  },
  {
    id: 'q_main_abyssal_dungeon',
    title: 'Selo da Cripta Abissal',
    kind: 'main',
    giverNpcId: 'npc_vespera',
    description:
      'Alcance o Castelo Real ao norte, explore a Cripta Abissal e enfrente as fronteiras distantes.',
    levelReq: 5,
    objectives: [
      {
        id: 'obj_visit_castle',
        label: 'Explorar o Castelo Real',
        type: 'visit_zone',
        target: 'royal_castle',
        required: 1,
      },
      {
        id: 'obj_visit_dungeon',
        label: 'Descobrir a Masmorra Abissal',
        type: 'visit_zone',
        target: 'abyssal_dungeon',
        required: 1,
      },
      {
        id: 'obj_kill_elite',
        label: 'Derrotar Monstros Elite',
        type: 'kill_any',
        required: 8,
      },
    ],
    rewards: {
      xp: 900,
      coins: 750,
      itemIds: ['sword_eclipse_fang', 'gloves_runic'],
    },
  },
  {
    id: 'q_explore_outer_biomes',
    title: 'Expedição Sem Fronteiras',
    kind: 'side',
    giverNpcId: 'npc_vespera',
    description:
      'Aventure-se para além do vale central até os Picos Nevados ao norte, o Pântano ao sul e as Terras Vulcânicas a sudeste.',
    levelReq: 6,
    objectives: [
      {
        id: 'obj_visit_snow',
        label: 'Alcançar os Picos Nevados',
        type: 'visit_zone',
        target: 'snow_peaks',
        required: 1,
      },
      {
        id: 'obj_visit_swamp',
        label: 'Explorar o Pântano das Brumas',
        type: 'visit_zone',
        target: 'shadow_swamp',
        required: 1,
      },
    ],
    rewards: {
      xp: 1100,
      coins: 900,
      itemIds: ['helm_arcane_crown', 'potion_hp_greater'],
    },
  },
  {
    id: 'q_enchanted_grove_lunar',
    title: 'Mistérios da Floresta Encantada',
    kind: 'gather',
    giverNpcId: 'npc_kael',
    description:
      'Adentre o extremo oeste na Floresta Encantada, contenha os Treants guardiões e colha Ervas Lunares Luminescentes.',
    levelReq: 6,
    objectives: [
      {
        id: 'obj_visit_enchanted',
        label: 'Explorar a Floresta Encantada',
        type: 'visit_zone',
        target: 'enchanted_forest',
        required: 1,
      },
      {
        id: 'obj_gather_lunar',
        label: 'Colher Erva Lunar Luminescente',
        type: 'gather_item',
        target: 'mat_herb_lunar',
        required: 2,
      },
      {
        id: 'obj_kill_treant',
        label: 'Derrotar Treants',
        type: 'kill_archetype',
        target: 'treant',
        required: 2,
      },
    ],
    rewards: {
      xp: 1250,
      coins: 950,
      itemIds: ['boots_windstep', 'potion_mana_small'],
    },
  },
  {
    id: 'q_desert_solara_scorpions',
    title: 'Caravana do Deserto Dourado',
    kind: 'hunt',
    giverNpcId: 'npc_eldrin',
    description:
      'Marche até o Deserto Dourado de Solara ao sul e elimine os Escorpiões Gigantes que rondam o Oásis.',
    levelReq: 7,
    objectives: [
      {
        id: 'obj_visit_desert',
        label: 'Alcançar o Deserto Dourado',
        type: 'visit_zone',
        target: 'golden_desert',
        required: 1,
      },
      {
        id: 'obj_kill_scorpions',
        label: 'Derrotar Escorpiões Gigantes',
        type: 'kill_archetype',
        target: 'escorpiao_gigante',
        required: 3,
      },
    ],
    rewards: {
      xp: 1450,
      coins: 1100,
      itemIds: ['armor_citadel_plate', 'potion_hp_greater'],
    },
  },
  {
    id: 'q_boss_volcanic_dragon',
    title: 'Fúria do Dragão Ancião',
    kind: 'boss',
    giverNpcId: 'npc_eldrin',
    description:
      'Desbrave as Terras Vulcânicas de Ignis e enfrente o Dragão Ancião de múltiplas fases em seu covil.',
    levelReq: 10,
    objectives: [
      {
        id: 'obj_visit_volcano',
        label: 'Alcançar as Terras Vulcânicas',
        type: 'visit_zone',
        target: 'volcanic_wastes',
        required: 1,
      },
      {
        id: 'obj_kill_dragon',
        label: 'Derrotar o Dragão Ancião',
        type: 'kill_archetype',
        target: 'dragao_anciao',
        required: 1,
      },
    ],
    rewards: {
      xp: 2600,
      coins: 2200,
      itemIds: ['armor_dragonscale_ignis'],
    },
  },
  {
    id: 'q_outer_realms_expedition',
    title: 'Fronteiras Celestiais e Demoníacas',
    kind: 'side',
    giverNpcId: 'npc_vespera',
    description:
      'Explore os confins extremos do mundo: a Região Celestial de Solaris, as Terras Demoníacas e a Dimensão Transcendental.',
    levelReq: 12,
    objectives: [
      {
        id: 'obj_visit_celestial',
        label: 'Alcançar a Região Celestial',
        type: 'visit_zone',
        target: 'celestial_highlands',
        required: 1,
      },
      {
        id: 'obj_visit_demonic',
        label: 'Alcançar as Terras Demoníacas',
        type: 'visit_zone',
        target: 'demonic_wastes',
        required: 1,
      },
      {
        id: 'obj_visit_transcendental',
        label: 'Alcançar a Dimensão Transcendental',
        type: 'visit_zone',
        target: 'transcendental_rift',
        required: 1,
      },
    ],
    rewards: {
      xp: 3200,
      coins: 2800,
      itemIds: ['sword_celestial_dawn', 'potion_hp_greater'],
    },
  },
  {
    id: 'q_boss_transcendental_trinity',
    title: 'Provação dos Três Soberanos',
    kind: 'boss',
    giverNpcId: 'npc_vespera',
    description:
      'Derrote os três chefes supremos das fronteiras externas: o Serafim Divino, o Senhor Demônio e a Entidade Transcendental.',
    levelReq: 15,
    objectives: [
      {
        id: 'obj_kill_serafim',
        label: 'Derrotar Serafim Divino',
        type: 'kill_archetype',
        target: 'serafim_divino',
        required: 1,
      },
      {
        id: 'obj_kill_demonio',
        label: 'Derrotar Senhor Demônio',
        type: 'kill_archetype',
        target: 'senhor_demonio',
        required: 1,
      },
      {
        id: 'obj_kill_entidade',
        label: 'Derrotar Entidade Transcendental',
        type: 'kill_archetype',
        target: 'entidade_transcendental',
        required: 1,
      },
    ],
    rewards: {
      xp: 5500,
      coins: 5000,
      itemIds: ['staff_transcendental_void', 'ring_transcendental_halo'],
    },
  },
];
