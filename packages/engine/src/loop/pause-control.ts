import type { GameLoop } from './game-loop';

/** How long after a suspend a toggle is taken to be part of the same key press. */
const SUSPEND_GUARD_MS = 300;

/** Pauses the loop, either because the player asked or because the page lost their attention. */
export class PauseControl {
  readonly #loop: GameLoop;
  #suspendedAt = Number.NEGATIVE_INFINITY;

  constructor(loop: GameLoop) {
    this.#loop = loop;
  }

  /** The player pressed Pause. */
  toggle(nowMs: number): void {
    // Esc releases the mouse, which suspends. If the key press arrives as well, ignore it.
    if (nowMs - this.#suspendedAt < SUSPEND_GUARD_MS) return;

    if (this.#loop.isPaused) this.#loop.resume();
    else this.#loop.pause();
  }

  /** The page lost the mouse or was hidden. */
  suspend(nowMs: number): void {
    this.#suspendedAt = nowMs;
    this.#loop.pause();
  }
}
