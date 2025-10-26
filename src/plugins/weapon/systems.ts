import { defineQuery, type System, Parent, NULL_ENTITY } from '../../core';
import type { State } from '../../core';
import { Body } from '../physics';
import { InputState } from '../input';
import { Team } from '../combat';
import { Weapon } from './components';
import { spawnProjectile } from './utils';
import { AnimatedCharacter } from '../animation';
import { Player } from '../player';
import { Transform, WorldTransform } from '../transforms';
import { Quaternion, Vector3 } from 'three';
import { PlayerMovementSystem } from '../player/systems';

const weaponAttachmentQuery = defineQuery([Weapon, Parent, Transform]);
const characterQuery = defineQuery([AnimatedCharacter, Parent]);

function findPlayerOwner(state: State, entity: number): number {
  let current = entity;

  while (current !== NULL_ENTITY) {
    if (state.hasComponent(current, Player)) {
      return current;
    }

    if (!state.hasComponent(current, Parent)) {
      return NULL_ENTITY;
    }

    const parent = Parent.entity[current];
    if (parent === current || parent === undefined) {
      return NULL_ENTITY;
    }

    current = parent;
  }

  return NULL_ENTITY;
}

export const WeaponAttachmentSystem: System = {
  group: 'simulation',
  update: (state) => {
    const playerToRightArm = new Map<number, number>();

    for (const character of characterQuery(state.world)) {
      const player = Parent.entity[character];
      const rightArm = AnimatedCharacter.rightArmEntity[character];

      if (
        player !== NULL_ENTITY &&
        state.hasComponent(player, Player) &&
        rightArm !== NULL_ENTITY
      ) {
        playerToRightArm.set(player, rightArm);
      }
    }

    for (const weapon of weaponAttachmentQuery(state.world)) {
      const currentParent = Parent.entity[weapon];
      const player = findPlayerOwner(state, weapon);
      if (player === NULL_ENTITY) {
        continue;
      }

      const targetArm = playerToRightArm.get(player);
      if (!targetArm) {
        continue;
      }

      if (currentParent !== targetArm) {
        Parent.entity[weapon] = targetArm;
      }

      Transform.posX[weapon] = -0.60;
      Transform.posY[weapon] = -0.12;
      Transform.posZ[weapon] = 0.08;
      Transform.eulerX[weapon] = 0;
      Transform.eulerY[weapon] = 0;
      Transform.eulerZ[weapon] = 0;
    }
  },
};

export const WeaponSystem: System = {
  group: 'fixed',
  after: [PlayerMovementSystem],
  update: (state) => {
    const entities = weaponAttachmentQuery(state.world);
    const currentTime = state.time.elapsed;
    const offsetVec = new Vector3();
    const quat = new Quaternion();
    const playerQuat = new Quaternion();
    const playerForward = new Vector3();

    for (const entity of entities) {
      const player = findPlayerOwner(state, entity);
      if (
        player === NULL_ENTITY ||
        !state.hasComponent(player, Body) ||
        !state.hasComponent(player, InputState)
      ) {
        continue;
      }

      const primary = InputState.primaryAction[player];

      if (primary === 0) {
        continue;
      }

      const fireRate = Weapon.fireRate[entity];
      const cooldown = 1 / fireRate;
      const lastFireTime = Weapon.lastFireTime[entity];

      if (currentTime - lastFireTime < cooldown) {
        continue;
      }

      Weapon.lastFireTime[entity] = currentTime;

      const hasWorld = state.hasComponent(entity, WorldTransform);
      let baseX = Body.posX[player];
      let baseY = Body.posY[player];
      let baseZ = Body.posZ[player];

      let spawnX: number;
      let spawnY: number;
      let spawnZ: number;
      let dirX: number;
      let dirY: number;
      let dirZ: number;

      const offsetX = Weapon.offsetX[entity];
      const offsetY = Weapon.offsetY[entity];
      const offsetZ = Weapon.offsetZ[entity];

      playerQuat.set(
        Body.rotX[player],
        Body.rotY[player],
        Body.rotZ[player],
        Body.rotW[player]
      );
      playerForward.set(0, 0, 1).applyQuaternion(playerQuat);
      if (playerForward.lengthSq() > 1e-6) {
        playerForward.normalize();
      } else {
        playerForward.set(0, 0, 1);
      }

      if (hasWorld) {
        baseX = WorldTransform.posX[entity];
        baseY = WorldTransform.posY[entity];
        baseZ = WorldTransform.posZ[entity];

        quat.set(
          WorldTransform.rotX[entity],
          WorldTransform.rotY[entity],
          WorldTransform.rotZ[entity],
          WorldTransform.rotW[entity]
        );

        offsetVec.set(offsetX, offsetY, offsetZ).applyQuaternion(quat);
        spawnX = baseX + offsetVec.x;
        spawnY = baseY + offsetVec.y;
        spawnZ = baseZ + offsetVec.z;

        dirX = playerForward.x;
        dirY = playerForward.y;
        dirZ = playerForward.z;
      } else {
        const rotY = Body.rotY[player];
        const rotW = Body.rotW[player];
        const yaw = 2 * Math.atan2(rotY, rotW);

        const rotatedOffsetX =
          offsetX * Math.cos(yaw) - offsetZ * Math.sin(yaw);
        const rotatedOffsetZ =
          offsetX * Math.sin(yaw) + offsetZ * Math.cos(yaw);

        spawnX = baseX + rotatedOffsetX;
        spawnY = baseY + offsetY;
        spawnZ = baseZ + rotatedOffsetZ;

        dirX = playerForward.x;
        dirY = playerForward.y;
        dirZ = playerForward.z;
      }

      const teamId = state.hasComponent(player, Team) ? Team.id[player] : 0;

      spawnProjectile(
        state,
        spawnX,
        spawnY,
        spawnZ,
        dirX,
        dirY,
        dirZ,
        Weapon.projectileSpeed[entity],
        Weapon.damage[entity],
        Weapon.projectileColor[entity],
        teamId
      );
    }
  },
};
