import { defineComponent, Types } from 'bitecs';

export const Enemy = defineComponent({
  type: Types.ui8,
  moveSpeed: Types.f32,
  attackDamage: Types.f32,
  attackRange: Types.f32,
  attackCooldown: Types.f32,
  lastAttackTime: Types.f32,
});

export const AIAgent = defineComponent({
  targetEntity: Types.eid,
  state: Types.ui8,
});

export const Zombie = defineComponent({
  walkSpeed: Types.f32,
  armAnimPhase: Types.f32,
  showHealthBar: Types.ui8,
});
