/** Simulation steps per second. */
export const FIXED_HZ = 60;

/** Length of one simulation step, in seconds. */
export const FIXED_DT = 1 / FIXED_HZ;

/** Longer gaps between frames, such as after switching tabs, are cut to this. */
export const MAX_FRAME_GAP_MS = 250;

/** If the machine cannot keep up, the game slows down instead of stepping more than this. */
export const MAX_STEPS_PER_FRAME = 5;

/** Absorbs rounding, so a frame that lands exactly on a step boundary does not miss it. */
const STEP_EPSILON = 1e-9;

export interface GameLoopHooks {
  /** Runs once before each step. While paused, once per frame, so that unpausing works. */
  sampleInput(): void;
  /** Advances the simulation by one step of `dt` seconds. */
  fixedUpdate(dt: number): void;
  /**
   * Draws one frame. `alpha` is how far the frame lies between the previous simulation state (0)
   * and the current one (1). `frameDt` is the real time since the last frame in seconds, clamped.
   */
  render(alpha: number, frameDt: number): void;
}

/**
 * Runs the simulation at a fixed rate and renders at whatever rate the display has.
 * Call `tick` with the timestamp of every animation frame.
 */
export class GameLoop {
  readonly #hooks: GameLoopHooks;
  #accumulator = 0;
  #lastTime = -1;
  #timeScale = 1;
  #paused = false;
  #stepsLastFrame = 0;
  #totalSteps = 0;
  #frameTimeMs = 0;

  constructor(hooks: GameLoopHooks) {
    this.#hooks = hooks;
  }

  get isPaused(): boolean {
    return this.#paused;
  }

  /** Simulation steps run by the last frame. */
  get stepsLastFrame(): number {
    return this.#stepsLastFrame;
  }

  /** Simulation steps run since the start. */
  get totalSteps(): number {
    return this.#totalSteps;
  }

  /** Time between the last two frames, before clamping. */
  get frameTimeMs(): number {
    return this.#frameTimeMs;
  }

  get timeScale(): number {
    return this.#timeScale;
  }

  /** Game speed for debugging: 0.5 is half speed. To stop the game, pause it. */
  set timeScale(scale: number) {
    if (!Number.isFinite(scale) || scale <= 0) {
      throw new RangeError(`Time scale must be a positive number, got ${String(scale)}`);
    }
    this.#timeScale = scale;
  }

  pause(): void {
    this.#paused = true;
  }

  resume(): void {
    this.#paused = false;
  }

  /** Runs every frame: do not allocate in here. A property, so it can be passed as a callback. */
  readonly tick = (nowMs: number): void => {
    this.#frameTimeMs = this.#lastTime < 0 ? 0 : Math.max(nowMs - this.#lastTime, 0);
    this.#lastTime = nowMs;
    this.#stepsLastFrame = 0;
    const frameDt = Math.min(this.#frameTimeMs, MAX_FRAME_GAP_MS) / 1000;

    if (this.#paused) {
      this.#hooks.sampleInput();
    } else {
      this.#accumulator += frameDt * this.#timeScale;
      this.#runSteps();
    }

    const alpha = Math.min(Math.max(this.#accumulator / FIXED_DT, 0), 1);
    this.#hooks.render(alpha, frameDt);
  };

  #runSteps(): void {
    while (this.#accumulator + STEP_EPSILON >= FIXED_DT) {
      if (this.#stepsLastFrame === MAX_STEPS_PER_FRAME) {
        this.#accumulator %= FIXED_DT;
        return;
      }

      this.#hooks.sampleInput();
      // Sampling may have paused the game.
      if (this.#paused) {
        this.#accumulator %= FIXED_DT;
        return;
      }

      this.#hooks.fixedUpdate(FIXED_DT);
      this.#accumulator -= FIXED_DT;
      this.#stepsLastFrame++;
      this.#totalSteps++;
    }
  }
}
