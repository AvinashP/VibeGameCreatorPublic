import { defineQuery, type System } from '../../core';
import { Body, SetLinearVelocity } from '../physics';
import { Projectile } from './components';

const projectileQuery = defineQuery([Projectile, Body]);

export const ProjectileMovementSystem: System = {
  group: 'fixed',
  update: (state) => {
    const entities = projectileQuery(state.world);

    for (const entity of entities) {
      const speed = Projectile.speed[entity];
      const dirX = Projectile.directionX[entity];
      const dirY = Projectile.directionY[entity];
      const dirZ = Projectile.directionZ[entity];

      const velX = dirX * speed;
      const velY = dirY * speed;
      const velZ = dirZ * speed;

      Body.velX[entity] = velX;
      Body.velY[entity] = velY;
      Body.velZ[entity] = velZ;

      state.addComponent(entity, SetLinearVelocity);
      SetLinearVelocity.x[entity] = velX;
      SetLinearVelocity.y[entity] = velY;
      SetLinearVelocity.z[entity] = velZ;
    }
  },
};

export const ProjectileLifetimeSystem: System = {
  group: 'fixed',
  update: (state) => {
    const entities = projectileQuery(state.world);
    const currentTime = state.time.elapsed;

    for (const entity of entities) {
      const createdAt = Projectile.createdAt[entity];
      const lifetime = Projectile.lifetime[entity];

      if (currentTime - createdAt >= lifetime) {
        state.destroyEntity(entity);
      }
    }
  },
};
