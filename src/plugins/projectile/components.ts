import { defineComponent, Types } from 'bitecs';

export const Projectile = defineComponent({
  speed: Types.f32,
  lifetime: Types.f32,
  createdAt: Types.f32,
  directionX: Types.f32,
  directionY: Types.f32,
  directionZ: Types.f32,
});
