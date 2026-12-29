/** A device that input is read from. Events update it at any time; `Input` reads it when sampling. */
export interface InputSource {
  /** Fetches the current state, for devices that do not send events. */
  poll?(): void;
  /** The control's value now, or 0 if this device does not have it. */
  read(control: string): number;
  /** Whether the control reports movement since the last sample, instead of a held position. */
  isDelta(control: string): boolean;
  /** Forgets what only counts once: movement and short taps. */
  endSample(): void;
  /** Lets go of everything, for when events may have been missed. */
  reset(): void;
}

/** Tracks what is held down, and keeps presses that end before anyone looks. */
export class HeldControls {
  readonly #held = new Set<string>();
  readonly #tapped = new Set<string>();

  press(control: string): void {
    this.#held.add(control);
    this.#tapped.add(control);
  }

  release(control: string): void {
    this.#held.delete(control);
  }

  read(control: string): number {
    return this.#held.has(control) || this.#tapped.has(control) ? 1 : 0;
  }

  endSample(): void {
    // Clearing a Set allocates even when it is empty, and this runs every step.
    if (this.#tapped.size > 0) this.#tapped.clear();
  }

  reset(): void {
    this.#held.clear();
    this.#tapped.clear();
  }
}
