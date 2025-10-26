import { addEntity, defineQuery, type System, Parent } from '../../core';
import { Transform } from '../transforms';
import { Renderer } from '../rendering';
import { Zombie } from '../enemy';
import { Weapon } from '../weapon';
import { VisualAttachments } from './components';

const zombieQuery = defineQuery([Zombie, Transform]);
const weaponQuery = defineQuery([Weapon, Transform]);

export const ZombieVisualsSystem: System = {
  group: 'simulation',
  update: (state) => {
    const zombies = zombieQuery(state.world);

    for (const zombie of zombies) {
      if (state.hasComponent(zombie, VisualAttachments)) {
        continue;
      }

      state.addComponent(zombie, VisualAttachments);
      VisualAttachments.initialized[zombie] = 1;

      const baseColor = state.hasComponent(zombie, Renderer)
        ? Renderer.color[zombie]
        : 0x2a5c2a;

      const headColor = Math.floor(baseColor * 0.7);
      const armColor = baseColor;

      const head = addEntity(state.world);
      state.addComponent(head, Transform);
      Transform.posX[head] = 0;
      Transform.posY[head] = 1.0;
      Transform.posZ[head] = 0;
      Transform.scaleX[head] = 1;
      Transform.scaleY[head] = 1;
      Transform.scaleZ[head] = 1;
      state.addComponent(head, Parent);
      Parent.entity[head] = zombie;

      state.addComponent(head, Renderer);
      Renderer.shape[head] = 1;
      Renderer.sizeX[head] = 0.35;
      Renderer.sizeY[head] = 0.35;
      Renderer.sizeZ[head] = 0.35;
      Renderer.color[head] = headColor;
      Renderer.visible[head] = 1;

      const leftArm = addEntity(state.world);
      state.addComponent(leftArm, Transform);
      Transform.posX[leftArm] = -0.4;
      Transform.posY[leftArm] = 0.5;
      Transform.posZ[leftArm] = 0.4;
      Transform.eulerX[leftArm] = 45 * (Math.PI / 180);
      Transform.scaleX[leftArm] = 1;
      Transform.scaleY[leftArm] = 1;
      Transform.scaleZ[leftArm] = 1;
      state.addComponent(leftArm, Parent);
      Parent.entity[leftArm] = zombie;

      state.addComponent(leftArm, Renderer);
      Renderer.shape[leftArm] = 0;
      Renderer.sizeX[leftArm] = 0.12;
      Renderer.sizeY[leftArm] = 0.5;
      Renderer.sizeZ[leftArm] = 0.12;
      Renderer.color[leftArm] = armColor;
      Renderer.visible[leftArm] = 1;

      const rightArm = addEntity(state.world);
      state.addComponent(rightArm, Transform);
      Transform.posX[rightArm] = 0.4;
      Transform.posY[rightArm] = 0.5;
      Transform.posZ[rightArm] = 0.4;
      Transform.eulerX[rightArm] = 45 * (Math.PI / 180);
      Transform.scaleX[rightArm] = 1;
      Transform.scaleY[rightArm] = 1;
      Transform.scaleZ[rightArm] = 1;
      state.addComponent(rightArm, Parent);
      Parent.entity[rightArm] = zombie;

      state.addComponent(rightArm, Renderer);
      Renderer.shape[rightArm] = 0;
      Renderer.sizeX[rightArm] = 0.12;
      Renderer.sizeY[rightArm] = 0.5;
      Renderer.sizeZ[rightArm] = 0.12;
      Renderer.color[rightArm] = armColor;
      Renderer.visible[rightArm] = 1;
    }
  },
};

export const WeaponVisualsSystem: System = {
  group: 'simulation',
  update: (state) => {
    const weapons = weaponQuery(state.world);

    for (const weapon of weapons) {
      if (state.hasComponent(weapon, VisualAttachments)) {
        continue;
      }

      state.addComponent(weapon, VisualAttachments);
      VisualAttachments.initialized[weapon] = 1;

      const barrel = addEntity(state.world);
      state.addComponent(barrel, Transform);
      Transform.posX[barrel] = 0;
      Transform.posY[barrel] = 0;
      Transform.posZ[barrel] = 0.45;
      Transform.scaleX[barrel] = 1;
      Transform.scaleY[barrel] = 1;
      Transform.scaleZ[barrel] = 1;
      state.addComponent(barrel, Parent);
      Parent.entity[barrel] = weapon;

      state.addComponent(barrel, Renderer);
      Renderer.shape[barrel] = 0;
      Renderer.sizeX[barrel] = 0.05;
      Renderer.sizeY[barrel] = 0.05;
      Renderer.sizeZ[barrel] = 0.6;
      Renderer.color[barrel] = 0x333333;
      Renderer.visible[barrel] = 1;

      const handle = addEntity(state.world);
      state.addComponent(handle, Transform);
      Transform.posX[handle] = -0.05;
      Transform.posY[handle] = -0.15;
      Transform.posZ[handle] = 0.05;
      Transform.scaleX[handle] = 1;
      Transform.scaleY[handle] = 1;
      Transform.scaleZ[handle] = 1;
      state.addComponent(handle, Parent);
      Parent.entity[handle] = weapon;

      state.addComponent(handle, Renderer);
      Renderer.shape[handle] = 0;
      Renderer.sizeX[handle] = 0.08;
      Renderer.sizeY[handle] = 0.2;
      Renderer.sizeZ[handle] = 0.08;
      Renderer.color[handle] = 0x222222;
      Renderer.visible[handle] = 1;
    }
  },
};
