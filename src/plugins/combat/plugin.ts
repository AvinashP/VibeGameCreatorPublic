import type { Plugin } from '../../core';
import { DamageDealer, Health, Team } from './components';
import { DAMAGE_DEALER_DEFAULTS, HEALTH_DEFAULTS, TEAM_DEFAULTS } from './constants';
import { healthRecipe } from './recipes';
import { DamageSystem, HealthSystem } from './systems';

export const CombatPlugin: Plugin = {
  systems: [DamageSystem, HealthSystem],
  recipes: [healthRecipe],
  components: {
    Health,
    DamageDealer,
    Team,
  },
  config: {
    defaults: {
      health: {
        current: HEALTH_DEFAULTS.current,
        max: HEALTH_DEFAULTS.max,
        invulnerable: HEALTH_DEFAULTS.invulnerable,
        onDeath: HEALTH_DEFAULTS.onDeath,
      },
      'damage-dealer': {
        damage: DAMAGE_DEALER_DEFAULTS.damage,
        damageType: DAMAGE_DEALER_DEFAULTS.damageType,
        ownerEntity: DAMAGE_DEALER_DEFAULTS.ownerEntity,
      },
      team: {
        id: TEAM_DEFAULTS.id,
      },
    },
    shorthands: {
      health: {
        health: 'current',
      },
    },
  },
};
