import type { Plugin } from '../../core';
import { Weapon } from './components';
import { WEAPON_DEFAULTS } from './constants';
import { weaponRecipe } from './recipes';
import { WeaponAttachmentSystem, WeaponSystem } from './systems';

export const WeaponPlugin: Plugin = {
  systems: [WeaponAttachmentSystem, WeaponSystem],
  recipes: [weaponRecipe],
  components: {
    Weapon,
  },
  config: {
    defaults: {
      weapon: {
        damage: WEAPON_DEFAULTS.damage,
        fireRate: WEAPON_DEFAULTS.fireRate,
        lastFireTime: WEAPON_DEFAULTS.lastFireTime,
        projectileSpeed: WEAPON_DEFAULTS.projectileSpeed,
        projectileColor: WEAPON_DEFAULTS.projectileColor,
        offsetX: WEAPON_DEFAULTS.offsetX,
        offsetY: WEAPON_DEFAULTS.offsetY,
        offsetZ: WEAPON_DEFAULTS.offsetZ,
      },
    },
    shorthands: {
      weapon: {
        'fire-rate': 'fire-rate',
        damage: 'damage',
      },
    },
  },
};
