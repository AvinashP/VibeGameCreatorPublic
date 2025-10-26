export const AMBIENT_DEFAULTS = {
  skyColor: 0x6a7fb1,
  groundColor: 0x3a3a3a,
  intensity: 0.65,
} as const;

export const DIRECTIONAL_DEFAULTS = {
  color: 0xffffff,
  intensity: 1,
  castShadow: 1,
  shadowMapSize: 4096,
  directionX: -1,
  directionY: 2,
  directionZ: -1,
  distance: 30,
} as const;
