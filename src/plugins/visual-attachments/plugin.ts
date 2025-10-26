import type { Plugin } from '../../core';
import { VisualAttachments } from './components';
import { WeaponVisualsSystem, ZombieVisualsSystem } from './systems';

export const VisualAttachmentsPlugin: Plugin = {
  systems: [ZombieVisualsSystem, WeaponVisualsSystem],
  components: {
    VisualAttachments,
  },
};
