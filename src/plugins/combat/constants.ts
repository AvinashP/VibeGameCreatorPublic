export const HEALTH_DEFAULTS = {
  current: 100,
  max: 100,
  invulnerable: 0,
  onDeath: 1,
};

export const DAMAGE_DEALER_DEFAULTS = {
  damage: 10,
  damageType: 0,
  ownerEntity: 0,
};

export const TEAM_DEFAULTS = {
  id: 0,
};

export enum OnDeathBehavior {
  None = 0,
  Destroy = 1,
  Respawn = 2,
}

export enum TeamId {
  Player = 0,
  Enemy = 1,
  Neutral = 2,
}
