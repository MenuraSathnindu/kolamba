/** Advances the simulation by one step of `dt` seconds. */
export type FixedSystem = (dt: number) => void;

/** Updates visuals once per frame. See `GameLoopHooks.render` for the arguments. */
export type RenderSystem = (alpha: number, frameDt: number) => void;

/** Runs systems in the order they were added, in two separate phases. */
export class Schedule {
  readonly #fixed: FixedSystem[] = [];
  readonly #render: RenderSystem[] = [];

  add(phase: 'fixed', system: FixedSystem): void;
  add(phase: 'render', system: RenderSystem): void;
  add(phase: 'fixed' | 'render', system: FixedSystem & RenderSystem): void {
    if (phase === 'fixed') this.#fixed.push(system);
    else this.#render.push(system);
  }

  runFixed(dt: number): void {
    for (let i = 0; i < this.#fixed.length; i++) (this.#fixed[i] as FixedSystem)(dt);
  }

  runRender(alpha: number, frameDt: number): void {
    for (let i = 0; i < this.#render.length; i++) {
      (this.#render[i] as RenderSystem)(alpha, frameDt);
    }
  }
}
