import type { Plugin } from '../../core';
import { Projectile } from './components';
import { PROJECTILE_DEFAULTS } from './constants';
import { projectileRecipe } from './recipes';
import { ProjectileLifetimeSystem, ProjectileMovementSystem } from './systems';

export const ProjectilePlugin: Plugin = {
  systems: [ProjectileMovementSystem, ProjectileLifetimeSystem],
  recipes: [projectileRecipe],
  components: {
    Projectile,
  },
  config: {
    defaults: {
      projectile: {
        speed: PROJECTILE_DEFAULTS.speed,
        lifetime: PROJECTILE_DEFAULTS.lifetime,
        createdAt: PROJECTILE_DEFAULTS.createdAt,
        directionX: PROJECTILE_DEFAULTS.directionX,
        directionY: PROJECTILE_DEFAULTS.directionY,
        directionZ: PROJECTILE_DEFAULTS.directionZ,
      },
    },
  },
};
