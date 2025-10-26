import { defineQuery, type System } from '../../core';
import { Body, CharacterMovement } from '../physics';
import { Health, Team } from '../combat';
import { Player } from '../player';
import { AIAgent, Enemy, Zombie } from './components';
import { AIState, ZOMBIE_COLLIDER_DEFAULTS } from './constants';
import { WorldTransform } from '../transforms';
import { MainCamera } from '../rendering/components';
import { threeCameras } from '../rendering/utils';
import * as THREE from 'three';

const zombieAIQuery = defineQuery([
  Zombie,
  AIAgent,
  Enemy,
  Body,
  CharacterMovement,
]);
const playerQuery = defineQuery([Player, Body]);
const zombieAttackQuery = defineQuery([Zombie, AIAgent, Enemy, Body]);
const zombieHealthQuery = defineQuery([Zombie, Health, WorldTransform]);
const mainCameraQuery = defineQuery([MainCamera, WorldTransform]);

export const ZombieAISystem: System = {
  group: 'fixed',
  update: (state) => {
    const zombies = zombieAIQuery(state.world);
    const players = playerQuery(state.world);

    if (players.length === 0) {
      return;
    }

    const targetPlayer = players[0];
    const targetX = Body.posX[targetPlayer];
    const targetY = Body.posY[targetPlayer];
    const targetZ = Body.posZ[targetPlayer];

    for (const zombie of zombies) {
      AIAgent.targetEntity[zombie] = targetPlayer;

      const zombieX = Body.posX[zombie];
      const zombieY = Body.posY[zombie];
      const zombieZ = Body.posZ[zombie];

      const dx = targetX - zombieX;
      const dy = targetY - zombieY;
      const dz = targetZ - zombieZ;

      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const attackRange = Enemy.attackRange[zombie];

      if (distance <= attackRange) {
        AIAgent.state[zombie] = AIState.Attacking;
        CharacterMovement.desiredVelX[zombie] = 0;
        CharacterMovement.desiredVelZ[zombie] = 0;
      } else {
        AIAgent.state[zombie] = AIState.Chasing;

        const dirX = dx / distance;
        const dirZ = dz / distance;

        const moveSpeed = Enemy.moveSpeed[zombie];
        CharacterMovement.desiredVelX[zombie] = dirX * moveSpeed;
        CharacterMovement.desiredVelZ[zombie] = dirZ * moveSpeed;
        const horizontalDist = Math.sqrt(dx * dx + dz * dz);
        const targetPitch = Math.atan2(dy, horizontalDist);
        const targetYaw = Math.atan2(dirX, dirZ);

        const currentYaw = 2 * Math.atan2(Body.rotY[zombie], Body.rotW[zombie]);
        let yawDiff = targetYaw - currentYaw;
        if (yawDiff > Math.PI) yawDiff -= 2 * Math.PI;
        if (yawDiff < -Math.PI) yawDiff += 2 * Math.PI;

        const newYaw = currentYaw + yawDiff * 0.1;
        const halfYaw = newYaw / 2;
        const halfPitch = targetPitch / 2;

        const cy = Math.cos(halfYaw);
        const sy = Math.sin(halfYaw);
        const cp = Math.cos(halfPitch);
        const sp = Math.sin(halfPitch);

        Body.rotW[zombie] = cy * cp;
        Body.rotX[zombie] = cy * sp;
        Body.rotY[zombie] = sy * cp;
        Body.rotZ[zombie] = -sy * sp;
      }

      CharacterMovement.desiredVelY[zombie] = 0;
    }
  },
};

export const ZombieAttackSystem: System = {
  group: 'fixed',
  after: [ZombieAISystem],
  update: (state) => {
    const zombies = zombieAttackQuery(state.world);
    const currentTime = state.time.elapsed;

    for (const zombie of zombies) {
      const aiState = AIAgent.state[zombie];

      if (aiState !== AIState.Attacking) {
        continue;
      }

      const attackCooldown = Enemy.attackCooldown[zombie];
      const lastAttackTime = Enemy.lastAttackTime[zombie];

      if (currentTime - lastAttackTime < attackCooldown) {
        continue;
      }

      const targetEntity = AIAgent.targetEntity[zombie];

      if (!state.hasComponent(targetEntity, Health)) {
        continue;
      }

      if (Health.invulnerable[targetEntity] === 1) {
        continue;
      }

      const hasZombieTeam = state.hasComponent(zombie, Team);
      const hasTargetTeam = state.hasComponent(targetEntity, Team);

      if (hasZombieTeam && hasTargetTeam) {
        const zombieTeam = Team.id[zombie];
        const targetTeam = Team.id[targetEntity];

        if (zombieTeam === targetTeam) {
          continue;
        }
      }

      const damage = Enemy.attackDamage[zombie];
      Health.current[targetEntity] = Math.max(
        0,
        Health.current[targetEntity] - damage
      );

      Enemy.lastAttackTime[zombie] = currentTime;
    }
  },
};

export const ZombieAnimationSystem: System = {
  group: 'draw',
  update: (state) => {
    const zombies = zombieAIQuery(state.world);
    const deltaTime = state.time.deltaTime;

    for (const zombie of zombies) {
      const aiState = AIAgent.state[zombie];

      if (aiState === AIState.Chasing) {
        Zombie.armAnimPhase[zombie] += deltaTime * 3;
        if (Zombie.armAnimPhase[zombie] > Math.PI * 2) {
          Zombie.armAnimPhase[zombie] -= Math.PI * 2;
        }
      }
    }
  },
};

const victoryState = new WeakMap<object, { hadZombies: boolean; triggered: boolean }>();

function getVictoryRecord(state: object) {
  let record = victoryState.get(state);
  if (!record) {
    record = { hadZombies: false, triggered: false };
    victoryState.set(state, record);
  }
  return record;
}

export const ZombieVictorySystem: System = {
  group: 'fixed',
  after: [ZombieAttackSystem],
  update: (state) => {
    const record = getVictoryRecord(state);
    const zombies = zombieAIQuery(state.world);

    if (zombies.length > 0) {
      record.hadZombies = true;
      record.triggered = false;
      return;
    }

    if (!record.hadZombies || record.triggered) {
      return;
    }

    record.triggered = true;

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vibegame:win'));
    }
  },
};

const zombieHealthElements = new Map<
  number,
  { root: HTMLDivElement; fill: HTMLDivElement; label: HTMLSpanElement }
>();
let zombieHealthOverlay: HTMLDivElement | null = null;
const worldPosition = new THREE.Vector3();
const projectedPosition = new THREE.Vector3();

function ensureZombieOverlay(): HTMLDivElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  if (zombieHealthOverlay && zombieHealthOverlay.isConnected) {
    return zombieHealthOverlay;
  }

  const container = document.querySelector('.game-container');
  if (!(container instanceof HTMLElement)) {
    return null;
  }

  const overlay = document.createElement('div');
  overlay.className = 'vibegame-zombie-health-overlay';
  overlay.style.position = 'absolute';
  overlay.style.left = '0';
  overlay.style.top = '0';
  overlay.style.width = '100%';
  overlay.style.height = '100%';
  overlay.style.pointerEvents = 'none';
  overlay.style.zIndex = '18';

  container.style.position = container.style.position || 'relative';
  container.appendChild(overlay);
  zombieHealthOverlay = overlay;
  return overlay;
}

function createZombieHealthBar(
  container: HTMLDivElement,
  entity: number
): void {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'absolute';
  wrapper.style.left = '0';
  wrapper.style.top = '0';
  wrapper.style.width = '80px';
  wrapper.style.transform = 'translate(-50%, -100%)';
  wrapper.style.display = 'flex';
  wrapper.style.flexDirection = 'column';
  wrapper.style.alignItems = 'center';
  wrapper.style.gap = '4px';

  const track = document.createElement('div');
  track.style.width = '100%';
  track.style.height = '8px';
  track.style.background = 'rgba(11, 16, 29, 0.75)';
  track.style.borderRadius = '999px';
  track.style.border = '1px solid rgba(255, 255, 255, 0.18)';
  track.style.overflow = 'hidden';
  track.style.boxShadow = '0 4px 12px rgba(9, 13, 25, 0.35)';

  const fill = document.createElement('div');
  fill.style.height = '100%';
  fill.style.width = '100%';
  fill.style.background = '#facc15';
  fill.style.transition = 'width 100ms ease, background 120ms ease';

  const label = document.createElement('span');
  label.style.fontFamily =
    'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  label.style.fontSize = '11px';
  label.style.color = '#f9fafb';
  label.style.textShadow = '0 2px 6px rgba(0, 0, 0, 0.5)';

  track.appendChild(fill);
  wrapper.appendChild(track);
  wrapper.appendChild(label);
  container.appendChild(wrapper);

  zombieHealthElements.set(entity, { root: wrapper, fill, label });
}

function removeZombieHealthBar(entity: number): void {
  const entry = zombieHealthElements.get(entity);
  if (!entry) return;
  entry.root.remove();
  zombieHealthElements.delete(entity);
}

export const ZombieHealthBarSystem: System = {
  group: 'draw',
  after: [ZombieAnimationSystem],
  update: (state) => {
    if (typeof document === 'undefined') return;

    const zombies = zombieHealthQuery(state.world);
    if (zombies.length === 0) {
      if (zombieHealthOverlay) {
        zombieHealthOverlay.remove();
        zombieHealthOverlay = null;
      }
      zombieHealthElements.clear();
      return;
    }

    const overlay = ensureZombieOverlay();
    const canvas = document.getElementById('game-canvas') as
      | HTMLCanvasElement
      | null;

    const cameraEntities = mainCameraQuery(state.world);
    const activeCameraEntity = cameraEntities.length > 0 ? cameraEntities[0] : null;
    const camera =
      activeCameraEntity !== null
        ? threeCameras.get(activeCameraEntity)
        : undefined;

    if (!overlay || !canvas || !camera) {
      for (const entity of zombieHealthElements.keys()) {
        removeZombieHealthBar(entity);
      }
      if (overlay) {
        overlay.innerHTML = '';
      }
      return;
    }

    const containerRect = overlay.parentElement
      ? overlay.parentElement.getBoundingClientRect()
      : overlay.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const offsetX = canvasRect.left - containerRect.left;
    const offsetY = canvasRect.top - containerRect.top;
    const canvasWidth = canvasRect.width;
    const canvasHeight = canvasRect.height;

    const active = new Set<number>();

    for (const entity of zombies) {
      active.add(entity);
      if (Zombie.showHealthBar[entity] !== 1) {
        removeZombieHealthBar(entity);
        continue;
      }

      if (!zombieHealthElements.has(entity)) {
        createZombieHealthBar(overlay, entity);
      }

      const entry = zombieHealthElements.get(entity);
      if (!entry) continue;

      const maxHealth = Health.max[entity] || 1;
      const currentHealth = Math.max(
        0,
        Math.min(maxHealth, Health.current[entity])
      );
      const percent = currentHealth / maxHealth;
      entry.fill.style.width = `${percent * 100}%`;
      entry.fill.style.background = percent <= 0.2 ? '#ef4444' : '#facc15';
      entry.label.textContent = `${Math.round(percent * 100)}%`;

      worldPosition.set(
        WorldTransform.posX[entity],
        WorldTransform.posY[entity] + ZOMBIE_COLLIDER_DEFAULTS.height + 0.3,
        WorldTransform.posZ[entity]
      );
      projectedPosition.copy(worldPosition);
      projectedPosition.project(camera);

      if (projectedPosition.z < -1 || projectedPosition.z > 1) {
        entry.root.style.display = 'none';
        continue;
      }

      entry.root.style.display = 'flex';

      const screenX =
        (projectedPosition.x * 0.5 + 0.5) * canvasWidth + offsetX;
      const screenY =
        (-projectedPosition.y * 0.5 + 0.5) * canvasHeight + offsetY;

      entry.root.style.left = `${Math.round(screenX)}px`;
      entry.root.style.top = `${Math.round(screenY)}px`;
    }

    for (const entity of Array.from(zombieHealthElements.keys())) {
      if (!active.has(entity)) {
        removeZombieHealthBar(entity);
      }
    }

    if (zombieHealthElements.size === 0 && zombieHealthOverlay) {
      zombieHealthOverlay.remove();
      zombieHealthOverlay = null;
    }
  },
};
