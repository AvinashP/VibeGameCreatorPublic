import type { Recipe } from '../../core';

export const projectileRecipe: Recipe = {
  name: 'projectile',
  components: [
    'projectile',
    'transform',
    'body',
    'collider',
    'renderer',
    'damage-dealer',
    'team',
  ],
  overrides: {
    'body.type': 0,
    'body.ccd': 1,
    'body.gravity-scale': 0,
    'collider.shape': 1,
    'collider.radius': 0.015,
    'collider.is-sensor': 1,
    'renderer.shape': 1,
    'renderer.size-x': 0.03,
    'renderer.size-y': 0.03,
    'renderer.size-z': 0.03,
  },
};
