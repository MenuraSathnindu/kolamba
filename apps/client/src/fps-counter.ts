const UPDATE_INTERVAL_MS = 500;
const MAX_FPS = 999;

// Built once, so showing a new value does not allocate a string mid-frame.
const LABELS = Array.from({ length: MAX_FPS + 1 }, (_, fps) => `${String(fps)} fps`);

/** Shows the average frame rate, refreshed twice a second. */
export class FpsCounter {
  readonly #element: HTMLElement;
  #frames = 0;
  #windowStart = -1;

  constructor(element: HTMLElement) {
    this.#element = element;
  }

  /** Call once per frame with the frame's timestamp in milliseconds. */
  tick(now: number): void {
    if (this.#windowStart < 0) {
      this.#windowStart = now;
      return;
    }

    this.#frames++;
    const elapsed = now - this.#windowStart;
    if (elapsed < UPDATE_INTERVAL_MS) return;

    const fps = Math.min(Math.round((this.#frames * 1000) / elapsed), MAX_FPS);
    this.#element.textContent = LABELS[fps] ?? '';
    this.#frames = 0;
    this.#windowStart = now;
  }
}
