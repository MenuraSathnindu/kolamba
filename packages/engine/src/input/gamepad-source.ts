import type { InputSource } from './input-source';

/** How far a control has to move before it counts, from 0 to 1. */
export interface DeadZones {
  readonly stick: number;
  readonly trigger: number;
}

/** The part of the browser's `Gamepad` that is used here. */
export interface GamepadLike {
  readonly connected: boolean;
  readonly mapping: string;
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly value: number }[];
}

const AXIS_COUNT = 4;
const LEFT_TRIGGER = 6;
const RIGHT_TRIGGER = 7;

/**
 * Where each control sits in the standard mapping: the four axes, then the buttons in order.
 * Face buttons are named by position, because A, B, X and Y differ between brands.
 */
const CONTROL_NAMES = [
  'leftStickX',
  'leftStickY',
  'rightStickX',
  'rightStickY',
  'south',
  'east',
  'west',
  'north',
  'leftShoulder',
  'rightShoulder',
  'leftTrigger',
  'rightTrigger',
  'select',
  'start',
  'leftStickPress',
  'rightStickPress',
  'dpadUp',
  'dpadDown',
  'dpadLeft',
  'dpadRight',
] as const;

export type GamepadControl = (typeof CONTROL_NAMES)[number];

const CONTROL_INDEX: ReadonlyMap<string, number> = new Map(
  CONTROL_NAMES.map((name, index) => [name, index]),
);

/** Reads the first connected gamepad that has the standard mapping. */
export class GamepadSource implements InputSource {
  deadZones: DeadZones = { stick: 0, trigger: 0 };

  readonly #getGamepads: () => readonly (GamepadLike | null)[];
  readonly #values = new Float64Array(CONTROL_NAMES.length);
  #connectedCount = 0;

  /** `getGamepads` is normally `() => navigator.getGamepads()`. */
  constructor(getGamepads: () => readonly (GamepadLike | null)[]) {
    this.#getGamepads = getGamepads;
  }

  /** `target` is normally the window. */
  attach(target: EventTarget): void {
    target.addEventListener('gamepadconnected', () => {
      this.#connectedCount++;
    });
    target.addEventListener('gamepaddisconnected', () => {
      this.#connectedCount = Math.max(this.#connectedCount - 1, 0);
    });
  }

  poll(): void {
    this.reset();
    // The browser allocates on every getGamepads call, so skip it when there is nothing to read.
    if (this.#connectedCount === 0) return;

    const gamepads = this.#getGamepads();
    for (let i = 0; i < gamepads.length; i++) {
      const gamepad = gamepads[i];
      if (gamepad?.connected && gamepad.mapping === 'standard') {
        this.#readGamepad(gamepad);
        return;
      }
    }
  }

  read(control: string): number {
    const index = CONTROL_INDEX.get(control);
    return index === undefined ? 0 : (this.#values[index] as number);
  }

  isDelta(): boolean {
    return false;
  }

  endSample(): void {
    // The next poll replaces everything.
  }

  reset(): void {
    this.#values.fill(0);
  }

  #readGamepad(gamepad: GamepadLike): void {
    this.#readStick(gamepad, 0);
    this.#readStick(gamepad, 2);
    for (let i = 0; i + AXIS_COUNT < this.#values.length; i++) {
      const value = gamepad.buttons[i]?.value ?? 0;
      const isTrigger = i === LEFT_TRIGGER || i === RIGHT_TRIGGER;
      this.#values[AXIS_COUNT + i] = isTrigger
        ? pastDeadZone(value, this.deadZones.trigger)
        : value;
    }
  }

  /** The dead zone is round: it goes by how far the stick is tilted, not by each axis. */
  #readStick(gamepad: GamepadLike, axis: number): void {
    const x = gamepad.axes[axis] ?? 0;
    const y = gamepad.axes[axis + 1] ?? 0;
    const tilt = Math.sqrt(x * x + y * y);
    if (tilt <= this.deadZones.stick) return;
    const scale = pastDeadZone(tilt, this.deadZones.stick) / tilt;
    this.#values[axis] = x * scale;
    this.#values[axis + 1] = y * scale;
  }
}

/** Stretches what lies past the dead zone back to 0 to 1, so there is no jump at its edge. */
function pastDeadZone(value: number, deadZone: number): number {
  if (value <= deadZone) return 0;
  return (Math.min(value, 1) - deadZone) / (1 - deadZone);
}
