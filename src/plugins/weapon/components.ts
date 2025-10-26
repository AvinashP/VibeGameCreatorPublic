import { defineComponent, Types } from 'bitecs';

export const Weapon = defineComponent({
  damage: Types.f32,
  fireRate: Types.f32,
  lastFireTime: Types.f32,
  projectileSpeed: Types.f32,
  projectileColor: Types.ui32,
  offsetX: Types.f32,
  offsetY: Types.f32,
  offsetZ: Types.f32,
});
