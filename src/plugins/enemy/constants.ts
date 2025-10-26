import { BodyType } from '../physics';

export const ENEMY_DEFAULTS = {
  type: 0,
  moveSpeed: 2,
  attackDamage: 10,
  attackRange: 1.5,
  attackCooldown: 1,
  lastAttackTime: 0,
};

export const AI_AGENT_DEFAULTS = {
  targetEntity: 0,
  state: 1,
};

export const ZOMBIE_DEFAULTS = {
  walkSpeed: 2,
  armAnimPhase: 0,
  showHealthBar: 0,
};

export enum EnemyType {
  Zombie = 0,
}

export enum AIState {
  Idle = 0,
  Chasing = 1,
  Attacking = 2,
}

export const ZOMBIE_BODY_DEFAULTS = {
  type: BodyType.KinematicPositionBased, // required for character controller movement
  ccd: 1,
  lockRotX: 1,
  lockRotZ: 1,
};

export const ZOMBIE_COLLIDER_DEFAULTS = {
  shape: 2,
  radius: 0.3,
  height: 1.6,
  friction: 0.5,
  posOffsetY: 0.8,
};

export const ZOMBIE_CHARACTER_CONTROLLER_DEFAULTS = {
  offset: 0.08,
  maxSlope: 0.785398,
  maxSlide: 0.5,
  snapDist: 0.5,
  autoStep: 1,
  maxStepHeight: 0.5,
  minStepWidth: 0.1,
  upX: 0,
  upY: 1,
  upZ: 0,
};
