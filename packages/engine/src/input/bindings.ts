import type { Action } from './actions';
import type { DeadZones, GamepadControl } from './gamepad-source';
import type { MouseControl } from './keyboard-mouse-source';
import type { TouchControl } from './touch-source';

/**
 * Connects one physical control to an action. `scale` defaults to 1, and -1 reverses the direction.
 * On the camera actions it is radians per pixel for mouse and touch, and radians per second for
 * controls that are held.
 */
export type Binding = { readonly scale?: number } & (
  | {
      readonly device: 'keyboard';
      /** A `KeyboardEvent.code`: the key's place on the keyboard, whatever the layout prints on it. */
      readonly control: string;
    }
  | { readonly device: 'mouse'; readonly control: MouseControl }
  | { readonly device: 'gamepad'; readonly control: GamepadControl }
  | { readonly device: 'touch'; readonly control: TouchControl }
);

export type InputDevice = Binding['device'];

/** Plain data, so a settings menu can edit it and store it as JSON. */
export interface InputConfig {
  readonly deadZones: DeadZones;
  readonly bindings: Readonly<Record<Action, readonly Binding[]>>;
}

const MOUSE_LOOK = 0.0025;
const TOUCH_LOOK = 0.005;
const STICK_LOOK = 2.5;

/** One control may drive several actions: W walks on foot and accelerates in a vehicle. */
export const DEFAULT_INPUT_CONFIG: InputConfig = {
  deadZones: { stick: 0.15, trigger: 0.05 },
  bindings: {
    MoveX: [
      { device: 'keyboard', control: 'KeyA', scale: -1 },
      { device: 'keyboard', control: 'KeyD' },
      { device: 'gamepad', control: 'leftStickX' },
      { device: 'touch', control: 'stickX' },
    ],
    MoveY: [
      { device: 'keyboard', control: 'KeyW' },
      { device: 'keyboard', control: 'KeyS', scale: -1 },
      { device: 'gamepad', control: 'leftStickY', scale: -1 },
      { device: 'touch', control: 'stickY', scale: -1 },
    ],
    Accelerate: [
      { device: 'keyboard', control: 'KeyW' },
      { device: 'gamepad', control: 'rightTrigger' },
    ],
    Brake: [
      { device: 'keyboard', control: 'KeyS' },
      { device: 'gamepad', control: 'leftTrigger' },
    ],
    Steer: [
      { device: 'keyboard', control: 'KeyA', scale: -1 },
      { device: 'keyboard', control: 'KeyD' },
      { device: 'gamepad', control: 'leftStickX' },
      { device: 'touch', control: 'stickX' },
    ],
    Handbrake: [
      { device: 'keyboard', control: 'Space' },
      { device: 'gamepad', control: 'rightShoulder' },
    ],
    Interact: [
      { device: 'keyboard', control: 'KeyE' },
      { device: 'gamepad', control: 'north' },
      { device: 'touch', control: 'interact' },
    ],
    Sprint: [
      { device: 'keyboard', control: 'ShiftLeft' },
      { device: 'gamepad', control: 'leftStickPress' },
      { device: 'touch', control: 'sprint' },
    ],
    Jump: [
      { device: 'keyboard', control: 'Space' },
      { device: 'gamepad', control: 'south' },
      { device: 'touch', control: 'jump' },
    ],
    CameraX: [
      { device: 'mouse', control: 'moveX', scale: MOUSE_LOOK },
      { device: 'gamepad', control: 'rightStickX', scale: STICK_LOOK },
      { device: 'touch', control: 'lookX', scale: TOUCH_LOOK },
    ],
    CameraY: [
      { device: 'mouse', control: 'moveY', scale: -MOUSE_LOOK },
      { device: 'gamepad', control: 'rightStickY', scale: -STICK_LOOK },
      { device: 'touch', control: 'lookY', scale: -TOUCH_LOOK },
    ],
    Pause: [
      { device: 'keyboard', control: 'Escape' },
      { device: 'keyboard', control: 'KeyP' },
      { device: 'gamepad', control: 'start' },
      { device: 'touch', control: 'pause' },
    ],
  },
};
