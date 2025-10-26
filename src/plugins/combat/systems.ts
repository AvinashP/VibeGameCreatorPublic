import { defineQuery, type System } from '../../core';
import { PhysicsStepSystem } from '../physics/systems';
import { CharacterMovement, TouchedEvent } from '../physics';
import { InputState } from '../input';
import { Player } from '../player';
import { DamageDealer, Health, Team } from './components';
import { OnDeathBehavior } from './constants';

const healthQuery = defineQuery([Health]);
const damageCollisionQuery = defineQuery([TouchedEvent, DamageDealer]);

export const HealthSystem: System = {
  group: 'fixed',
  update: (state) => {
    const entities = healthQuery(state.world);

    for (const entity of entities) {
      const current = Health.current[entity];
      const invulnerable = Health.invulnerable[entity];

      if (current <= 0 && invulnerable === 0) {
        if (state.hasComponent(entity, Player)) {
          Health.invulnerable[entity] = 1;
          Health.current[entity] = 0;

          if (state.hasComponent(entity, CharacterMovement)) {
            CharacterMovement.desiredVelX[entity] = 0;
            CharacterMovement.desiredVelY[entity] = 0;
            CharacterMovement.desiredVelZ[entity] = 0;
            CharacterMovement.velocityY[entity] = 0;
          }

          Player.canJump[entity] = 0;
          Player.isJumping[entity] = 0;

          if (state.hasComponent(entity, InputState)) {
            InputState.moveX[entity] = 0;
            InputState.moveY[entity] = 0;
            InputState.moveZ[entity] = 0;
            InputState.jump[entity] = 0;
            InputState.primaryAction[entity] = 0;
            InputState.secondaryAction[entity] = 0;
            InputState.leftMouse[entity] = 0;
            InputState.rightMouse[entity] = 0;
            InputState.middleMouse[entity] = 0;
          }

          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('vibegame:gameover', {
                detail: { entity },
              })
            );
          }

          continue;
        }

        const onDeath = Health.onDeath[entity];

        if (onDeath === OnDeathBehavior.Destroy) {
          state.destroyEntity(entity);
        } else if (onDeath === OnDeathBehavior.Respawn) {
          Health.current[entity] = Health.max[entity];
        }
      }
    }
  },
};

export const DamageSystem: System = {
  group: 'fixed',
  before: [HealthSystem],
  after: [PhysicsStepSystem],
  update: (state) => {
    const damageEntities = damageCollisionQuery(state.world);

    for (const damageEntity of damageEntities) {
      const otherEntity = TouchedEvent.other[damageEntity];

      if (!state.hasComponent(otherEntity, Health)) {
        continue;
      }

      if (Health.invulnerable[otherEntity] === 1) {
        continue;
      }

      const hasDamageTeam = state.hasComponent(damageEntity, Team);
      const hasTargetTeam = state.hasComponent(otherEntity, Team);

      if (hasDamageTeam && hasTargetTeam) {
        const damageTeam = Team.id[damageEntity];
        const targetTeam = Team.id[otherEntity];

        if (damageTeam === targetTeam) {
          continue;
        }
      }

      const damage = DamageDealer.damage[damageEntity];
      Health.current[otherEntity] = Math.max(
        0,
        Health.current[otherEntity] - damage
      );

      state.destroyEntity(damageEntity);
    }
  },
};
