import { addEntity } from '../../core';
import type { State } from '../../core/ecs/state';
import {
  Body,
  Collider,
  ColliderShape,
  CollisionEvents,
  SetLinearVelocity,
} from '../physics';
import { Transform } from '../transforms';
import { DamageDealer, Team } from '../combat';
import { Projectile } from '../projectile';
import { Renderer } from '../rendering';

export function spawnProjectile(
  state: State,
  posX: number,
  posY: number,
  posZ: number,
  dirX: number,
  dirY: number,
  dirZ: number,
  speed: number,
  damage: number,
  color: number,
  teamId: number
): number {
  const projectileEntity = addEntity(state.world);

  state.addComponent(projectileEntity, Transform);
  Transform.posX[projectileEntity] = posX;
  Transform.posY[projectileEntity] = posY;
  Transform.posZ[projectileEntity] = posZ;
  Transform.rotX[projectileEntity] = 0;
  Transform.rotY[projectileEntity] = 0;
  Transform.rotZ[projectileEntity] = 0;
  Transform.rotW[projectileEntity] = 1;
  Transform.scaleX[projectileEntity] = 1;
  Transform.scaleY[projectileEntity] = 1;
  Transform.scaleZ[projectileEntity] = 1;

  state.addComponent(projectileEntity, Body);
  Body.posX[projectileEntity] = posX;
  Body.posY[projectileEntity] = posY;
  Body.posZ[projectileEntity] = posZ;
  Body.mass[projectileEntity] = 0.1;
  Body.rotX[projectileEntity] = 0;
  Body.rotY[projectileEntity] = 0;
  Body.rotZ[projectileEntity] = 0;
  Body.rotW[projectileEntity] = 1;
  Body.eulerX[projectileEntity] = 0;
  Body.eulerY[projectileEntity] = 0;
  Body.eulerZ[projectileEntity] = 0;
  Body.type[projectileEntity] = 0;
  Body.ccd[projectileEntity] = 1;
  Body.gravityScale[projectileEntity] = 0;
  Body.linearDamping[projectileEntity] = 0;
  Body.angularDamping[projectileEntity] = 0;

  state.addComponent(projectileEntity, Collider);
  Collider.shape[projectileEntity] = ColliderShape.Sphere;
  Collider.radius[projectileEntity] = 0.1;
  Collider.height[projectileEntity] = 0.2;
  Collider.sizeX[projectileEntity] = 0.2;
  Collider.sizeY[projectileEntity] = 0.2;
  Collider.sizeZ[projectileEntity] = 0.2;
  Collider.friction[projectileEntity] = 0;
  Collider.restitution[projectileEntity] = 0;
  Collider.density[projectileEntity] = 1;
  Collider.isSensor[projectileEntity] = 0;
  Collider.membershipGroups[projectileEntity] = 0b0001;
  Collider.filterGroups[projectileEntity] = 0b1111;
  Collider.posOffsetX[projectileEntity] = 0;
  Collider.posOffsetY[projectileEntity] = 0;
  Collider.posOffsetZ[projectileEntity] = 0;
  Collider.rotOffsetX[projectileEntity] = 0;
  Collider.rotOffsetY[projectileEntity] = 0;
  Collider.rotOffsetZ[projectileEntity] = 0;
  Collider.rotOffsetW[projectileEntity] = 1;

  state.addComponent(projectileEntity, CollisionEvents);
  CollisionEvents.activeEvents[projectileEntity] = 1;

  const velX = dirX * speed;
  const velY = dirY * speed;
  const velZ = dirZ * speed;
  Body.velX[projectileEntity] = velX;
  Body.velY[projectileEntity] = velY;
  Body.velZ[projectileEntity] = velZ;

  state.addComponent(projectileEntity, SetLinearVelocity);
  SetLinearVelocity.x[projectileEntity] = velX;
  SetLinearVelocity.y[projectileEntity] = velY;
  SetLinearVelocity.z[projectileEntity] = velZ;

  state.addComponent(projectileEntity, Projectile);
  Projectile.speed[projectileEntity] = speed;
  Projectile.lifetime[projectileEntity] = 5;
  Projectile.createdAt[projectileEntity] = state.time.elapsed;
  Projectile.directionX[projectileEntity] = dirX;
  Projectile.directionY[projectileEntity] = dirY;
  Projectile.directionZ[projectileEntity] = dirZ;

  state.addComponent(projectileEntity, DamageDealer);
  DamageDealer.damage[projectileEntity] = damage;
  DamageDealer.damageType[projectileEntity] = 0;
  DamageDealer.ownerEntity[projectileEntity] = 0;

  state.addComponent(projectileEntity, Team);
  Team.id[projectileEntity] = teamId;

  state.addComponent(projectileEntity, Renderer);
  Renderer.shape[projectileEntity] = ColliderShape.Sphere;
  Renderer.sizeX[projectileEntity] = 0.2;
  Renderer.sizeY[projectileEntity] = 0.2;
  Renderer.sizeZ[projectileEntity] = 0.2;
  Renderer.color[projectileEntity] = color;
  Renderer.visible[projectileEntity] = 1;

  return projectileEntity;
}
