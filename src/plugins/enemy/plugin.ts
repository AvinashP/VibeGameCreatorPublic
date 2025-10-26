import type { Plugin } from '../../core';
import { AIAgent, Enemy, Zombie } from './components';
import {
  AI_AGENT_DEFAULTS,
  ENEMY_DEFAULTS,
  ZOMBIE_DEFAULTS,
} from './constants';
import { zombieRecipe } from './recipes';
import {
  ZombieAISystem,
  ZombieAnimationSystem,
  ZombieAttackSystem,
  ZombieHealthBarSystem,
  ZombieVictorySystem,
} from './systems';

export const EnemyPlugin: Plugin = {
  systems: [
    ZombieAISystem,
    ZombieAttackSystem,
    ZombieAnimationSystem,
    ZombieVictorySystem,
    ZombieHealthBarSystem,
  ],
  recipes: [zombieRecipe],
  components: {
    Enemy,
    AIAgent,
    Zombie,
  },
  config: {
    defaults: {
      enemy: {
        type: ENEMY_DEFAULTS.type,
        moveSpeed: ENEMY_DEFAULTS.moveSpeed,
        attackDamage: ENEMY_DEFAULTS.attackDamage,
        attackRange: ENEMY_DEFAULTS.attackRange,
        attackCooldown: ENEMY_DEFAULTS.attackCooldown,
        lastAttackTime: ENEMY_DEFAULTS.lastAttackTime,
      },
      'ai-agent': {
        targetEntity: AI_AGENT_DEFAULTS.targetEntity,
        state: AI_AGENT_DEFAULTS.state,
      },
      zombie: {
        walkSpeed: ZOMBIE_DEFAULTS.walkSpeed,
        armAnimPhase: ZOMBIE_DEFAULTS.armAnimPhase,
        showHealthBar: ZOMBIE_DEFAULTS.showHealthBar,
      },
    },
    shorthands: {
      enemy: {
        speed: 'move-speed',
        damage: 'attack-damage',
      },
    },
  },
};
