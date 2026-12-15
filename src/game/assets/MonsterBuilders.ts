import { getMonsterDefinition, resolveMonsterSpeciesId } from '../rpg/MonsterCatalog';
import { MonsterSpeciesId, ProceduralMonsterRig } from '../types';
import { TextureBundle } from './ProceduralTextures';
import { createSlimeFamilyModel } from './monsters/SlimeMonsters';
import {
  createBatOrSpiderOrScorpionModel,
  createBoarModel,
  createWolfFamilyModel,
} from './monsters/BeastMonsters';
import {
  createHumanoidMonsterModel,
  HumanoidMonsterSpecies,
} from './monsters/HumanoidMonsters';
import {
  createUndeadMonsterModel,
  UndeadMonsterSpecies,
} from './monsters/UndeadMonsters';
import {
  createElementalDragonBossModel,
  ElementalDragonBossSpecies,
} from './monsters/ElementalGolemDragonMonsters';

export function createSlimeModel(
  textures: TextureBundle,
  variant: 'slime' | 'slime_fogo' | 'slime_venenoso' | 'slime_eletrico' = 'slime',
): ProceduralMonsterRig {
  return createSlimeFamilyModel(textures, variant);
}

export function createWolfModel(
  textures: TextureBundle,
  isShadow = false,
): ProceduralMonsterRig {
  return createWolfFamilyModel(textures, isShadow);
}

export function createGoblinModel(textures: TextureBundle): ProceduralMonsterRig {
  return createHumanoidMonsterModel(textures, 'goblin');
}

export function createSkeletonWarriorModel(textures: TextureBundle): ProceduralMonsterRig {
  return createUndeadMonsterModel(textures, 'esqueleto_guerreiro');
}

const HUMANOID_SET = new Set<string>([
  'goblin',
  'goblin_arqueiro',
  'goblin_xama',
  'orc_guerreiro',
  'orc_bruto',
  'bandido',
  'assassino',
  'lagarto_guerreiro',
  'homen_lagarto_xama',
  'harpia',
  'minotauro',
  'demonio_menor',
  'demonio_fogo',
  'succubus',
]);

const UNDEAD_SET = new Set<string>([
  'esqueleto_guerreiro',
  'esqueleto_arqueiro',
  'zumbi_podre',
  'fantasma',
  'espectro',
  'cavaleiro_corrompido',
  'sombra_errante',
  'necromante',
  'lich',
]);

const ELEMENTAL_DRAGON_BOSS_SET = new Set<string>([
  'elemental_fogo',
  'elemental_agua',
  'elemental_terra',
  'elemental_ar',
  'golem_cristal',
  'golem_pedra',
  'treant',
  'planta_carnivora',
  'gargula',
  'tita_pedra',
  'dragao_anciao',
  'serafim_divino',
  'entidade_transcendental',
  'senhor_demonio',
]);

/**
 * Dispatcher creating bespoke multi-part procedural monster rigs for all 50 species + World Bosses.
 */
export function createMonsterBySpecies(
  speciesId: MonsterSpeciesId,
  textures: TextureBundle,
): ProceduralMonsterRig {
  const resolved = resolveMonsterSpeciesId(speciesId);
  const def = getMonsterDefinition(resolved);

  let rig: ProceduralMonsterRig;
  if (
    resolved === 'slime' ||
    resolved === 'slime_fogo' ||
    resolved === 'slime_venenoso' ||
    resolved === 'slime_eletrico'
  ) {
    rig = createSlimeFamilyModel(textures, resolved);
  } else if (resolved === 'lobo_selvagem' || resolved === 'lobo_sombrio') {
    rig = createWolfFamilyModel(textures, resolved === 'lobo_sombrio');
  } else if (resolved === 'javali_selvagem') {
    rig = createBoarModel(textures);
  } else if (
    resolved === 'morcego_gigante' ||
    resolved === 'aranha_gigante' ||
    resolved === 'escorpiao_gigante' ||
    resolved === 'serpente_gigante' ||
    resolved === 'verme_subterraneo' ||
    resolved === 'hidra' ||
    resolved === 'wyvern' ||
    resolved === 'grifo' ||
    resolved === 'behemoth'
  ) {
    rig = createBatOrSpiderOrScorpionModel(textures, resolved);
  } else if (HUMANOID_SET.has(resolved)) {
    rig = createHumanoidMonsterModel(textures, resolved as HumanoidMonsterSpecies);
  } else if (UNDEAD_SET.has(resolved)) {
    rig = createUndeadMonsterModel(textures, resolved as UndeadMonsterSpecies);
  } else if (ELEMENTAL_DRAGON_BOSS_SET.has(resolved)) {
    rig = createElementalDragonBossModel(textures, resolved as ElementalDragonBossSpecies);
  } else {
    rig = createSlimeFamilyModel(textures, 'slime');
  }

  rig.archetype = resolved;
  if (Math.abs(def.sizeScale - 1) > 0.01) {
    rig.group.scale.setScalar(def.sizeScale);
  }
  return rig;
}
