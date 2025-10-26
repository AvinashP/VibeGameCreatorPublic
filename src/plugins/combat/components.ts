import { defineComponent, Types } from 'bitecs';

export const Health = defineComponent({
  current: Types.f32,
  max: Types.f32,
  invulnerable: Types.ui8,
  onDeath: Types.ui8,
});

export const DamageDealer = defineComponent({
  damage: Types.f32,
  damageType: Types.ui8,
  ownerEntity: Types.eid,
});

export const Team = defineComponent({
  id: Types.ui8,
});
