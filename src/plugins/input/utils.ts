import { InputState } from './components';
import { INPUT_CONFIG } from './config';

interface InputData {
  keys: Set<string>;
  mouseButtons: Set<number>;
  mouseDeltaX: number;
  mouseDeltaY: number;
  scrollDelta: number;
}

interface BufferedAction {
  lastPressTime: number;
  lastReleaseTime: number;
  lastConsumeTime: number;
  isPressed: boolean;
}

const inputData: InputData = {
  keys: new Set(),
  mouseButtons: new Set(),
  mouseDeltaX: 0,
  mouseDeltaY: 0,
  scrollDelta: 0,
};

const bufferedActions = {
  jump: {
    lastPressTime: 0,
    lastReleaseTime: 0,
    lastConsumeTime: 0,
    isPressed: false,
  },
  primary: {
    lastPressTime: 0,
    lastReleaseTime: 0,
    lastConsumeTime: 0,
    isPressed: false,
  },
  secondary: {
    lastPressTime: 0,
    lastReleaseTime: 0,
    lastConsumeTime: 0,
    isPressed: false,
  },
};

let targetCanvas: HTMLCanvasElement | null = null;
let canvasHasFocus = false;

// External input injection (for touch, gamepad, VR, etc.)
let externalMovementX = 0;
let externalMovementY = 0;

export function handleKeyDown(event: KeyboardEvent): void {
  if (!canvasHasFocus) return;

  inputData.keys.add(event.code);

  if (event.code === 'Space') {
    event.preventDefault();
    if (!bufferedActions.jump.isPressed) {
      bufferedActions.jump.lastPressTime = performance.now();
      bufferedActions.jump.isPressed = true;
    }
  }
}

export function handleKeyUp(event: KeyboardEvent): void {
  if (!canvasHasFocus) return;

  inputData.keys.delete(event.code);

  if (event.code === 'Space') {
    bufferedActions.jump.lastReleaseTime = performance.now();
    bufferedActions.jump.isPressed = false;
  }
}

export function handleMouseDown(event: MouseEvent): void {
  inputData.mouseButtons.add(event.button);

  if (event.button === 0 && !bufferedActions.primary.isPressed) {
    bufferedActions.primary.lastPressTime = performance.now();
    bufferedActions.primary.isPressed = true;
  } else if (event.button === 2) {
    event.preventDefault();
    if (!bufferedActions.secondary.isPressed) {
      bufferedActions.secondary.lastPressTime = performance.now();
      bufferedActions.secondary.isPressed = true;
    }
  }
}

export function handleMouseUp(event: MouseEvent): void {
  inputData.mouseButtons.delete(event.button);

  if (event.button === 0) {
    bufferedActions.primary.lastReleaseTime = performance.now();
    bufferedActions.primary.isPressed = false;
  } else if (event.button === 2) {
    bufferedActions.secondary.lastReleaseTime = performance.now();
    bufferedActions.secondary.isPressed = false;
  }
}

export function handleMouseMove(event: MouseEvent): void {
  inputData.mouseDeltaX += event.movementX;
  inputData.mouseDeltaY += event.movementY;
}

export function handleWheel(event: WheelEvent): void {
  inputData.scrollDelta += event.deltaY * INPUT_CONFIG.mouseSensitivity.scroll;
  event.preventDefault();
}

export function handleContextMenu(event: Event): void {
  event.preventDefault();
}

function handleMouseDownDelegated(event: MouseEvent): void {
  if (
    event.target instanceof HTMLCanvasElement &&
    event.target === targetCanvas
  ) {
    handleMouseDown(event);
    if (document.activeElement !== targetCanvas) {
      targetCanvas.focus();
    }
  }
}

function handleMouseUpDelegated(event: MouseEvent): void {
  if (
    event.target instanceof HTMLCanvasElement &&
    event.target === targetCanvas
  ) {
    handleMouseUp(event);
  }
}

function handleMouseMoveDelegated(event: MouseEvent): void {
  if (
    event.target instanceof HTMLCanvasElement &&
    event.target === targetCanvas
  ) {
    handleMouseMove(event);
  }
}

function handleWheelDelegated(event: WheelEvent): void {
  if (
    event.target instanceof HTMLCanvasElement &&
    event.target === targetCanvas
  ) {
    handleWheel(event);
  }
}

function handleContextMenuDelegated(event: Event): void {
  if (
    event.target instanceof HTMLCanvasElement &&
    event.target === targetCanvas
  ) {
    handleContextMenu(event);
  }
}

function handleFocus(): void {
  canvasHasFocus = true;
}

function handleBlur(): void {
  canvasHasFocus = false;
  clearAllInput();
}

export function setTargetCanvas(canvas: HTMLCanvasElement | null): void {
  if (targetCanvas) {
    targetCanvas.removeEventListener('focus', handleFocus);
    targetCanvas.removeEventListener('blur', handleBlur);
  }

  targetCanvas = canvas;

  if (targetCanvas) {
    targetCanvas.tabIndex =
      targetCanvas.tabIndex === -1 ? 0 : targetCanvas.tabIndex;
    targetCanvas.addEventListener('focus', handleFocus);
    targetCanvas.addEventListener('blur', handleBlur);

    if (document.activeElement === targetCanvas) {
      canvasHasFocus = true;
    }
  } else {
    canvasHasFocus = false;
  }
}

export function setupEventListeners(): void {
  if (typeof window === 'undefined') return;

  document.addEventListener('mousedown', handleMouseDownDelegated, true);
  document.addEventListener('mouseup', handleMouseUpDelegated, true);
  document.addEventListener('mousemove', handleMouseMoveDelegated, true);
  document.addEventListener('wheel', handleWheelDelegated, {
    passive: false,
    capture: true,
  });
  document.addEventListener('contextmenu', handleContextMenuDelegated, true);

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
}

export function cleanupEventListeners(): void {
  if (typeof window === 'undefined') return;

  document.removeEventListener('mousedown', handleMouseDownDelegated, true);
  document.removeEventListener('mouseup', handleMouseUpDelegated, true);
  document.removeEventListener('mousemove', handleMouseMoveDelegated, true);
  document.removeEventListener('wheel', handleWheelDelegated, true);
  document.removeEventListener('contextmenu', handleContextMenuDelegated, true);

  window.removeEventListener('keydown', handleKeyDown);
  window.removeEventListener('keyup', handleKeyUp);

  setTargetCanvas(null);
}

export function getMovementAxis(
  positiveKeys: readonly string[],
  negativeKeys: readonly string[]
): number {
  let value = 0;

  for (const key of positiveKeys) {
    if (inputData.keys.has(key)) value += 1;
  }
  for (const key of negativeKeys) {
    if (inputData.keys.has(key)) value -= 1;
  }

  return value;
}

export function canConsumeAction(
  action: BufferedAction,
  bufferWindow: number
): boolean {
  const currentTime = performance.now();

  if (action.lastPressTime <= action.lastConsumeTime) {
    return false;
  }
  const timeSincePress = currentTime - action.lastPressTime;
  return timeSincePress <= bufferWindow;
}

export function consumeAction(action: BufferedAction): boolean {
  if (canConsumeAction(action, INPUT_CONFIG.bufferWindow)) {
    action.lastConsumeTime = performance.now();
    return true;
  }
  return false;
}

export function updateInputState(eid: number): void {
  const sensitivity = INPUT_CONFIG.mouseSensitivity;

  // Blend keyboard and external input
  const keyboardMoveX = getMovementAxis(
    INPUT_CONFIG.mappings.moveRight,
    INPUT_CONFIG.mappings.moveLeft
  );
  const keyboardMoveY = getMovementAxis(
    INPUT_CONFIG.mappings.moveForward,
    INPUT_CONFIG.mappings.moveBackward
  );

  // Combine keyboard + external input (external takes priority if non-zero)
  InputState.moveX[eid] = externalMovementX !== 0 ? externalMovementX : keyboardMoveX;
  InputState.moveY[eid] = externalMovementY !== 0 ? externalMovementY : keyboardMoveY;

  InputState.moveZ[eid] = getMovementAxis(
    INPUT_CONFIG.mappings.moveUp,
    INPUT_CONFIG.mappings.moveDown
  );

  InputState.lookX[eid] = inputData.mouseDeltaX * sensitivity.look;
  InputState.lookY[eid] = inputData.mouseDeltaY * sensitivity.look;
  InputState.scrollDelta[eid] = inputData.scrollDelta;

  InputState.jump[eid] = canConsumeAction(
    bufferedActions.jump,
    INPUT_CONFIG.bufferWindow
  )
    ? 1
    : 0;
  InputState.primaryAction[eid] = canConsumeAction(
    bufferedActions.primary,
    INPUT_CONFIG.bufferWindow
  )
    ? 1
    : bufferedActions.primary.isPressed
    ? 1
    : 0;
  InputState.secondaryAction[eid] = canConsumeAction(
    bufferedActions.secondary,
    INPUT_CONFIG.bufferWindow
  )
    ? 1
    : 0;

  InputState.leftMouse[eid] = inputData.mouseButtons.has(0) ? 1 : 0;
  InputState.rightMouse[eid] = inputData.mouseButtons.has(2) ? 1 : 0;
  InputState.middleMouse[eid] = inputData.mouseButtons.has(1) ? 1 : 0;

  InputState.jumpBufferTime[eid] = bufferedActions.jump.lastPressTime;
  InputState.primaryBufferTime[eid] = bufferedActions.primary.lastPressTime;
  InputState.secondaryBufferTime[eid] = bufferedActions.secondary.lastPressTime;
}

export function resetFrameDeltas(): void {
  inputData.mouseDeltaX = 0;
  inputData.mouseDeltaY = 0;
  inputData.scrollDelta = 0;
}

export function clearAllInput(): void {
  inputData.keys.clear();
  inputData.mouseButtons.clear();
  resetFrameDeltas();

  const now = performance.now();
  bufferedActions.jump = {
    lastPressTime: 0,
    lastReleaseTime: now,
    lastConsumeTime: now,
    isPressed: false,
  };
  bufferedActions.primary = {
    lastPressTime: 0,
    lastReleaseTime: now,
    lastConsumeTime: now,
    isPressed: false,
  };
  bufferedActions.secondary = {
    lastPressTime: 0,
    lastReleaseTime: now,
    lastConsumeTime: now,
    isPressed: false,
  };
}

export function consumeJump(): boolean {
  return consumeAction(bufferedActions.jump);
}

export function consumePrimary(): boolean {
  return consumeAction(bufferedActions.primary);
}

export function consumeSecondary(): boolean {
  return consumeAction(bufferedActions.secondary);
}

/**
 * External Input Injection API
 * For touch controls, gamepad, VR, or custom input sources
 */

/**
 * Inject movement input from external sources (e.g., virtual joystick)
 * @param x Horizontal movement (-1 = left, 1 = right, 0 = neutral)
 * @param y Vertical movement (-1 = backward, 1 = forward, 0 = neutral)
 */
export function injectMovementInput(x: number, y: number): void {
  externalMovementX = Math.max(-1, Math.min(1, x));
  externalMovementY = Math.max(-1, Math.min(1, y));
}

/**
 * Inject jump input from external sources (e.g., touch button)
 * @param pressed Whether jump is pressed
 */
export function injectJumpInput(pressed: boolean): void {
  if (pressed && !bufferedActions.jump.isPressed) {
    bufferedActions.jump.lastPressTime = performance.now();
    bufferedActions.jump.isPressed = true;
  } else if (!pressed && bufferedActions.jump.isPressed) {
    bufferedActions.jump.lastReleaseTime = performance.now();
    bufferedActions.jump.isPressed = false;
  }
}

/**
 * Inject camera look input from external sources (e.g., touch drag)
 * @param deltaX Horizontal look delta
 * @param deltaY Vertical look delta
 */
export function injectLookInput(deltaX: number, deltaY: number): void {
  inputData.mouseDeltaX += deltaX;
  inputData.mouseDeltaY += deltaY;
}

/**
 * Inject primary action from external sources (e.g., touch button)
 * @param pressed Whether primary action is pressed
 */
export function injectPrimaryAction(pressed: boolean): void {
  if (pressed && !bufferedActions.primary.isPressed) {
    bufferedActions.primary.lastPressTime = performance.now();
    bufferedActions.primary.isPressed = true;
  } else if (!pressed && bufferedActions.primary.isPressed) {
    bufferedActions.primary.lastReleaseTime = performance.now();
    bufferedActions.primary.isPressed = false;
  }
}

/**
 * Inject secondary action from external sources (e.g., touch button)
 * @param pressed Whether secondary action is pressed
 */
export function injectSecondaryAction(pressed: boolean): void {
  if (pressed && !bufferedActions.secondary.isPressed) {
    bufferedActions.secondary.lastPressTime = performance.now();
    bufferedActions.secondary.isPressed = true;
    inputData.mouseButtons.add(2);
  } else if (!pressed && bufferedActions.secondary.isPressed) {
    bufferedActions.secondary.lastReleaseTime = performance.now();
    bufferedActions.secondary.isPressed = false;
    inputData.mouseButtons.delete(2);
  }
}

/**
 * Clear all external input (useful for cleanup or reset)
 */
export function clearExternalInput(): void {
  externalMovementX = 0;
  externalMovementY = 0;
}
