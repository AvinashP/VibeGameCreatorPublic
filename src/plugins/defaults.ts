import type { Plugin } from '../core';
import { TweenPlugin } from './tweening';
import { StartupPlugin } from './startup/plugin';
import { TransformsPlugin } from './transforms';
import { AnimationPlugin } from './animation/plugin';
import { InputPlugin } from './input/plugin';
import { PhysicsPlugin } from './physics/plugin';
import { RenderingPlugin } from './rendering/plugin';
import { OrbitCameraPlugin } from './orbit-camera/plugin';
import { PlayerPlugin } from './player/plugin';
import { RespawnPlugin } from './respawn/plugin';
import { CombatPlugin } from './combat/plugin';
import { ProjectilePlugin } from './projectile/plugin';
import { WeaponPlugin } from './weapon/plugin';
import { EnemyPlugin } from './enemy/plugin';
import { VisualAttachmentsPlugin } from './visual-attachments/plugin';

export const DefaultPlugins: Plugin[] = [
  TweenPlugin,
  TransformsPlugin,
  AnimationPlugin,
  InputPlugin,
  PhysicsPlugin,
  RenderingPlugin,
  OrbitCameraPlugin,
  PlayerPlugin,
  CombatPlugin,
  ProjectilePlugin,
  WeaponPlugin,
  EnemyPlugin,
  VisualAttachmentsPlugin,
  StartupPlugin,
  RespawnPlugin,
];
