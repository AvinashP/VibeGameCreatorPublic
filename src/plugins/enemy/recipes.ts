import type { Recipe } from '../../core';
import {
  ZOMBIE_BODY_DEFAULTS,
  ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS,
  ZOMBIE_COLLIDER_DEFAULTS,
} from './constants';

export const zombieRecipe: Recipe = {
  name: 'zombie',
  components: [
    'zombie',
    'enemy',
    'ai-agent',
    'character-movement',
    'transform',
    'interpolated-transform',
    'body',
    'collider',
    'character-controller',
    'renderer',
    'health',
    'team',
  ],
  overrides: {
    'body.type': ZOMBIE_BODY_DEFAULTS.type,
    'body.ccd': ZOMBIE_BODY_DEFAULTS.ccd,
    'body.lock-rot-x': ZOMBIE_BODY_DEFAULTS.lockRotX,
    'body.lock-rot-z': ZOMBIE_BODY_DEFAULTS.lockRotZ,
    'collider.shape': ZOMBIE_COLLIDER_DEFAULTS.shape,
    'collider.radius': ZOMBIE_COLLIDER_DEFAULTS.radius,
    'collider.height': ZOMBIE_COLLIDER_DEFAULTS.height,
    'collider.friction': ZOMBIE_COLLIDER_DEFAULTS.friction,
    'collider.pos-offset-y': ZOMBIE_COLLIDER_DEFAULTS.posOffsetY,
    'character-controller.offset': ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.offset,
    'character-controller.max-slope':
      ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.maxSlope,
    'character-controller.max-slide':
      ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.maxSlide,
    'character-controller.snap-dist':
      ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.snapDist,
    'character-controller.auto-step':
      ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.autoStep,
    'character-controller.max-step-height':
      ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.maxStepHeight,
    'character-controller.min-step-width':
      ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.minStepWidth,
    'character-controller.up-x': ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.upX,
    'character-controller.up-y': ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.upY,
    'character-controller.up-z': ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS.upZ,
    'renderer.shape': 2,
    'renderer.size-x': 0.6,
    'renderer.size-y': 1.6,
    'renderer.size-z': 0.6,
    'renderer.color': 0x2a5c2a,
    'health.max': 100,
    'health.current': 100,
    'team.id': 1,
  },
};
