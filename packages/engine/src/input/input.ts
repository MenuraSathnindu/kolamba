import { ACTIONS, type Action } from './actions';
import { DEFAULT_INPUT_CONFIG, type Binding, type InputConfig, type InputDevice } from './bindings';
import { GamepadSource, type GamepadLike } from './gamepad-source';
import type { InputSource } from './input-source';
import { KeyboardSource, MouseSource } from './keyboard-mouse-source';
import { TouchSource } from './touch-source';

/** From this value on, an analog control counts as pressed. */
const PRESSED_AT = 0.5;

const ACTION_INDEX = Object.fromEntries(ACTIONS.map((action, index) => [action, index])) as Record<
  Action,
  number
>;

/**
 * Turns device state into actions. Nothing changes between two calls to `sample`, so a simulation
 * step always sees one consistent set of values.
 */
export class Input {
  readonly keyboard = new KeyboardSource();
  readonly mouse = new MouseSource();
  readonly touch = new TouchSource();
  readonly gamepad: GamepadSource;

  readonly #sources: Readonly<Record<InputDevice, InputSource>>;
  readonly #values = new Float64Array(ACTIONS.length);
  readonly #pressed = new Uint8Array(ACTIONS.length);
  readonly #wasDown = new Uint8Array(ACTIONS.length);
  #config: InputConfig = DEFAULT_INPUT_CONFIG;
  #activeDevice: InputDevice | 'none' = 'none';

  /** `getGamepads` is normally `() => navigator.getGamepads()`. */
  constructor(getGamepads: () => readonly (GamepadLike | null)[]) {
    this.gamepad = new GamepadSource(getGamepads);
    this.#sources = {
      keyboard: this.keyboard,
      mouse: this.mouse,
      gamepad: this.gamepad,
      touch: this.touch,
    };
    this.config = DEFAULT_INPUT_CONFIG;
  }

  get config(): InputConfig {
    return this.#config;
  }

  /** Takes effect from the next sample. */
  set config(config: InputConfig) {
    this.#config = config;
    this.gamepad.deadZones = config.deadZones;
  }

  /** The device that last had any effect. */
  get activeDevice(): InputDevice | 'none' {
    return this.#activeDevice;
  }

  /** The action's value, in the range described in `ACTIONS`. */
  value(action: Action): number {
    return this.#values[ACTION_INDEX[action]] as number;
  }

  isPressed(action: Action): boolean {
    return this.#pressed[ACTION_INDEX[action]] === 1;
  }

  /** True for the one sample in which the action goes down. */
  wasPressed(action: Action): boolean {
    const index = ACTION_INDEX[action];
    return this.#pressed[index] === 1 && this.#wasDown[index] === 0;
  }

  /** True for the one sample in which the action goes up. */
  wasReleased(action: Action): boolean {
    const index = ACTION_INDEX[action];
    return this.#pressed[index] === 0 && this.#wasDown[index] === 1;
  }

  /** Reads every device. Call once before each simulation step of `dt` seconds. */
  sample(dt: number): void {
    this.gamepad.poll();
    this.#wasDown.set(this.#pressed);

    for (let i = 0; i < ACTIONS.length; i++) {
      const action = ACTIONS[i] as Action;
      const value = this.#evaluate(action, dt);
      this.#values[i] = value;
      this.#pressed[i] = Math.abs(value) >= PRESSED_AT ? 1 : 0;
    }

    this.keyboard.endSample();
    this.mouse.endSample();
    this.touch.endSample();
  }

  /** Lets go of everything, for when the page may have missed events. */
  reset(): void {
    this.keyboard.reset();
    this.mouse.reset();
    this.touch.reset();
    this.gamepad.reset();
  }

  #evaluate(action: Action, dt: number): number {
    const isCamera = action === 'CameraX' || action === 'CameraY';
    const bindings = this.#config.bindings[action];
    let total = 0;

    for (let i = 0; i < bindings.length; i++) {
      const binding = bindings[i] as Binding;
      const source = this.#sources[binding.device];
      const raw = source.read(binding.control);
      if (raw === 0) continue;
      this.#activeDevice = binding.device;
      const value = raw * (binding.scale ?? 1);
      // A held stick turns the camera at a speed. Mouse movement already is a distance.
      total += isCamera && !source.isDelta(binding.control) ? value * dt : value;
    }

    return isCamera ? total : Math.min(Math.max(total, -1), 1);
  }
}
