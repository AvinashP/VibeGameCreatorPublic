import { defineQuery, type System } from '../../core';
import * as THREE from 'three';
import { InputState } from '../input';
import { OrbitCamera } from '../orbit-camera';
import { Body, CharacterController, CharacterMovement } from '../physics';
import { Transform, WorldTransform } from '../transforms';
import { Player } from './components';
import {
  getFacingRotationFromQuaternion,
  getFacingRotationFromYaw,
  handleJump,
  processInput,
  updateRotation,
} from './utils';
import { Health } from '../combat';

const playerMovementQuery = defineQuery([
  Player,
  CharacterMovement,
  Transform,
  Body,
  InputState,
]);
const orbitCameraQuery = defineQuery([OrbitCamera]);
const playerGroundedQuery = defineQuery([
  Player,
  CharacterMovement,
  CharacterController,
  InputState,
  Body,
]);
const playersQuery = defineQuery([Player]);
const playerCameraControlQuery = defineQuery([Player, InputState]);
const playerHealthQuery = defineQuery([Player, Health]);

const cameraQuaternion = new THREE.Quaternion();

export const PlayerMovementSystem: System = {
  group: 'fixed',
  update: (state) => {
    const playerEntities = playerMovementQuery(state.world);

    const cameraEntities = orbitCameraQuery(state.world);
    const cameraEntity = cameraEntities.length > 0 ? cameraEntities[0] : null;
    const cameraYaw =
      cameraEntity !== null ? OrbitCamera.currentYaw[cameraEntity] : 0;
    const deltaTime = state.time.fixedDeltaTime;

    for (const entity of playerEntities) {
      const inputVector = processInput(
        InputState.moveY[entity],
        InputState.moveX[entity],
        cameraYaw
      );

      const speed = Player.speed[entity];
      const horizontalVelX = inputVector.x * speed;
      const horizontalVelZ = inputVector.z * speed;

      const platform = state.hasComponent(entity, CharacterController)
        ? CharacterController.platform[entity]
        : null;
      const jumpVelocity = handleJump(
        entity,
        InputState.jump[entity],
        state.time.elapsed * 1000,
        platform
      );

      if (jumpVelocity > 0 && state.hasComponent(entity, CharacterController)) {
        const currentPlatform = CharacterController.platform[entity];
        if (currentPlatform > 0) {
          Player.inheritedVelX[entity] =
            CharacterController.platformVelX[entity];
          Player.inheritedVelZ[entity] =
            CharacterController.platformVelZ[entity];

          if (state.hasComponent(currentPlatform, Body)) {
            Player.inheritedAngVelX[entity] =
              Body.rotVelX[currentPlatform] || 0;
            Player.inheritedAngVelY[entity] =
              Body.rotVelY[currentPlatform] || 0;
            Player.inheritedAngVelZ[entity] =
              Body.rotVelZ[currentPlatform] || 0;

            Player.platformOffsetX[entity] =
              Body.posX[entity] - Body.posX[currentPlatform];
            Player.platformOffsetY[entity] =
              Body.posY[entity] - Body.posY[currentPlatform];
            Player.platformOffsetZ[entity] =
              Body.posZ[entity] - Body.posZ[currentPlatform];
          }
        }
      }

      const momentumFactor = Player.isJumping[entity] === 1 ? 0.85 : 0;
      CharacterMovement.desiredVelX[entity] =
        horizontalVelX + Player.inheritedVelX[entity] * momentumFactor;
      CharacterMovement.desiredVelZ[entity] =
        horizontalVelZ + Player.inheritedVelZ[entity] * momentumFactor;

      if (Player.isJumping[entity] === 1) {
        Player.inheritedVelX[entity] *= 0.98;
        Player.inheritedVelZ[entity] *= 0.98;
      }

      if (jumpVelocity > 0) {
        CharacterMovement.velocityY[entity] = jumpVelocity;
      }
      CharacterMovement.desiredVelY[entity] = 0;

      if (Player.jumpCooldown[entity] > 0) {
        Player.jumpCooldown[entity] -= deltaTime;
        if (Player.jumpCooldown[entity] <= 0) {
          Player.jumpCooldown[entity] = 0;
          Player.canJump[entity] = 1;
        }
      }

      const newRotation = updateRotation(entity, inputVector, deltaTime, {
        rotX: Body.rotX[entity],
        rotY: Body.rotY[entity],
        rotZ: Body.rotZ[entity],
        rotW: Body.rotW[entity],
      });

      Body.rotX[entity] = newRotation.x;
      Body.rotY[entity] = newRotation.y;
      Body.rotZ[entity] = newRotation.z;
      Body.rotW[entity] = newRotation.w;

      if (InputState.primaryAction[entity] === 1 && cameraEntity !== null) {
        let appliedFacing = false;

        if (state.hasComponent(cameraEntity, WorldTransform)) {
          cameraQuaternion.set(
            WorldTransform.rotX[cameraEntity],
            WorldTransform.rotY[cameraEntity],
            WorldTransform.rotZ[cameraEntity],
            WorldTransform.rotW[cameraEntity]
          );
          const alignedRotation =
            getFacingRotationFromQuaternion(cameraQuaternion);

          if (alignedRotation) {
            Body.rotX[entity] = alignedRotation.x;
            Body.rotY[entity] = alignedRotation.y;
            Body.rotZ[entity] = alignedRotation.z;
            Body.rotW[entity] = alignedRotation.w;
            appliedFacing = true;
          }
        }

        if (!appliedFacing && state.hasComponent(cameraEntity, Transform)) {
          cameraQuaternion.set(
            Transform.rotX[cameraEntity],
            Transform.rotY[cameraEntity],
            Transform.rotZ[cameraEntity],
            Transform.rotW[cameraEntity]
          );
          const alignedRotation =
            getFacingRotationFromQuaternion(cameraQuaternion);

          if (alignedRotation) {
            Body.rotX[entity] = alignedRotation.x;
            Body.rotY[entity] = alignedRotation.y;
            Body.rotZ[entity] = alignedRotation.z;
            Body.rotW[entity] = alignedRotation.w;
            appliedFacing = true;
          }
        }

        if (!appliedFacing) {
          const cameraAlignedRotation = getFacingRotationFromYaw(cameraYaw);
          Body.rotX[entity] = cameraAlignedRotation.x;
          Body.rotY[entity] = cameraAlignedRotation.y;
          Body.rotZ[entity] = cameraAlignedRotation.z;
          Body.rotW[entity] = cameraAlignedRotation.w;
        }
      }
    }
  },
};

export const PlayerGroundedSystem: System = {
  group: 'fixed',
  before: [PlayerMovementSystem],
  update: (state) => {
    const players = playerGroundedQuery(state.world);

    for (const entity of players) {
      const isGrounded = CharacterController.grounded[entity] === 1;
      const wasJumping = Player.isJumping[entity] === 1;
      const currentPlatform = CharacterController.platform[entity];

      if (currentPlatform !== Player.lastPlatform[entity]) {
        Player.lastPlatform[entity] = currentPlatform;

        if (currentPlatform > 0 && state.hasComponent(currentPlatform, Body)) {
          Player.platformOffsetX[entity] =
            Body.posX[entity] - Body.posX[currentPlatform];
          Player.platformOffsetY[entity] =
            Body.posY[entity] - Body.posY[currentPlatform];
          Player.platformOffsetZ[entity] =
            Body.posZ[entity] - Body.posZ[currentPlatform];
        }
      }

      if (isGrounded) {
        Player.lastGroundedTime[entity] = state.time.elapsed * 1000;

        if (wasJumping) {
          Player.isJumping[entity] = 0;
          Player.inheritedVelX[entity] = 0;
          Player.inheritedVelZ[entity] = 0;
          Player.inheritedAngVelX[entity] = 0;
          Player.inheritedAngVelY[entity] = 0;
          Player.inheritedAngVelZ[entity] = 0;
        }

        if (Player.canJump[entity] === 0 && Player.jumpCooldown[entity] <= 0) {
          Player.canJump[entity] = 1;
        }
      }
    }
  },
};

export const PlayerCameraLinkingSystem: System = {
  group: 'simulation',
  update: (state) => {
    const players = playersQuery(state.world);
    const cameras = orbitCameraQuery(state.world);

    for (const player of players) {
      if (Player.cameraEntity[player] === 0 && cameras.length > 0) {
        const camera = cameras[0];
        Player.cameraEntity[player] = camera;
        OrbitCamera.target[camera] = player;
      }
    }
  },
};

export const PlayerCameraControlSystem: System = {
  group: 'simulation',
  after: [PlayerCameraLinkingSystem],
  update: (state) => {
    const playerEntities = playerCameraControlQuery(state.world);

    for (const entity of playerEntities) {
      const cameraEntity = Player.cameraEntity[entity];
      if (!cameraEntity || !state.hasComponent(cameraEntity, OrbitCamera)) {
        continue;
      }

      const sensitivity = Player.cameraSensitivity[entity];
      const zoomSensitivity = Player.cameraZoomSensitivity[entity];
      const lookX = InputState.lookX[entity];
      const lookY = InputState.lookY[entity];
      const scrollDelta = InputState.scrollDelta[entity];
      const rightMouseHeld = InputState.rightMouse[entity] === 1;

      if (rightMouseHeld) {
        OrbitCamera.targetYaw[cameraEntity] -= lookX * sensitivity;

        const currentPitch = OrbitCamera.targetPitch[cameraEntity];
        const newPitch = currentPitch + lookY * sensitivity;
        const minPitch = OrbitCamera.minPitch[cameraEntity];
        const maxPitch = OrbitCamera.maxPitch[cameraEntity];

        OrbitCamera.targetPitch[cameraEntity] = Math.max(
          minPitch,
          Math.min(maxPitch, newPitch)
        );
      }

      if (scrollDelta !== 0) {
        const currentDistance = OrbitCamera.targetDistance[cameraEntity];
        const minDistance = OrbitCamera.minDistance[cameraEntity];
        const maxDistance = OrbitCamera.maxDistance[cameraEntity];

        const distanceScale = Math.max(0.3, currentDistance * 0.08);
        const zoomDelta = scrollDelta * zoomSensitivity * distanceScale;
        const newDistance = currentDistance + zoomDelta;

        OrbitCamera.targetDistance[cameraEntity] = Math.max(
          minDistance,
          Math.min(maxDistance, newDistance)
        );
      }
    }
  },
};

const healthBarElements = new Map<
  number,
  {
    root: HTMLDivElement;
    fill: HTMLDivElement;
    label: HTMLSpanElement;
  }
>();

let healthOverlay: HTMLDivElement | null = null;

function ensureHealthOverlay(): HTMLDivElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  if (healthOverlay && healthOverlay.isConnected) {
    return healthOverlay;
  }

  const container = document.createElement('div');
  container.className = 'vibegame-player-health-overlay';
  container.style.position = 'absolute';
  container.style.top = '64px';
  container.style.right = '16px';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.gap = '8px';
  container.style.pointerEvents = 'none';
  container.style.zIndex = '20';

  const gameContainer = document.querySelector('.game-container');
  if (gameContainer instanceof HTMLElement) {
    if (!gameContainer.style.position) {
      gameContainer.style.position = 'relative';
    }
    gameContainer.appendChild(container);
  } else if (document.body) {
    document.body.appendChild(container);
  }

  healthOverlay = container;
  return container;
}

function createHealthBar(container: HTMLElement, entity: number) {
  const wrapper = document.createElement('div');
  wrapper.style.width = '200px';
  wrapper.style.maxWidth = '60vw';
  wrapper.style.background = 'rgba(11, 16, 29, 0.78)';
  wrapper.style.borderRadius = '12px';
  wrapper.style.padding = '10px 12px';
  wrapper.style.display = 'flex';
  wrapper.style.flexDirection = 'column';
  wrapper.style.gap = '6px';
  wrapper.style.boxShadow = '0 12px 24px rgba(9, 13, 25, 0.35)';
  wrapper.style.backdropFilter = 'blur(8px)';

  const label = document.createElement('span');
  label.style.fontFamily =
    'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  label.style.fontSize = '13px';
  label.style.letterSpacing = '0.08em';
  label.style.textTransform = 'uppercase';
  label.style.color = '#a7b4d8';
  label.style.display = 'flex';
  label.style.justifyContent = 'space-between';
  label.style.alignItems = 'center';

  const labelText = document.createElement('span');
  labelText.textContent = 'Health';
  const labelValue = document.createElement('span');
  label.appendChild(labelText);
  label.appendChild(labelValue);

  const track = document.createElement('div');
  track.style.width = '100%';
  track.style.height = '10px';
  track.style.borderRadius = '999px';
  track.style.background = 'rgba(255, 255, 255, 0.12)';
  track.style.overflow = 'hidden';

  const fill = document.createElement('div');
  fill.style.height = '100%';
  fill.style.width = '100%';
  fill.style.borderRadius = '999px';
  fill.style.transition = 'width 120ms ease, background 120ms ease';

  track.appendChild(fill);
  wrapper.appendChild(label);
  wrapper.appendChild(track);
  container.appendChild(wrapper);

  healthBarElements.set(entity, { root: wrapper, fill, label: labelValue });
}

function removeHealthBar(entity: number) {
  const bar = healthBarElements.get(entity);
  if (!bar) return;
  bar.root.remove();
  healthBarElements.delete(entity);
}

export const PlayerHealthBarSystem: System = {
  group: 'draw',
  update: (state) => {
    if (typeof document === 'undefined') {
      return;
    }

    const container = ensureHealthOverlay();
    if (!container) return;

    const active = new Set<number>();
    const playerEntities = playerHealthQuery(state.world);

    for (const entity of playerEntities) {
      active.add(entity);

      const shouldShow = Player.showHealthBar[entity] === 1;
      if (!shouldShow) {
        removeHealthBar(entity);
        continue;
      }

      if (!healthBarElements.has(entity)) {
        createHealthBar(container, entity);
      }

      const bar = healthBarElements.get(entity);
      if (!bar) continue;

      const maxHealth = Health.max[entity] || 1;
      const currentHealth = Math.max(0, Math.min(maxHealth, Health.current[entity]));
      const percent = Math.min(1, Math.max(0, currentHealth / maxHealth));
      const percentDisplay = `${Math.round(percent * 100)}%`;

      bar.fill.style.width = `${percent * 100}%`;
      bar.fill.style.background = percent <= 0.2 ? '#ef4444' : '#22c55e';
      bar.label.textContent = percentDisplay;
    }

    for (const [entity] of healthBarElements) {
      if (!active.has(entity)) {
        removeHealthBar(entity);
      }
    }

    if (healthBarElements.size === 0 && healthOverlay) {
      healthOverlay.remove();
      healthOverlay = null;
    }
  },
};
