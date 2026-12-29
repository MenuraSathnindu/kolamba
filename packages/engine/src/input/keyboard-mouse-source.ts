import { HeldControls, type InputSource } from './input-source';

/** Controls are `KeyboardEvent.code` values, such as `KeyW`. */
export class KeyboardSource implements InputSource {
  readonly #keys = new HeldControls();

  /** `target` is normally the window. */
  attach(target: EventTarget): void {
    target.addEventListener('keydown', (event) => {
      const { code, repeat } = event as KeyboardEvent;
      if (!repeat) this.#keys.press(code);
    });
    target.addEventListener('keyup', (event) => {
      const { code } = event as KeyboardEvent;
      // While Meta is down, macOS does not report other keys being released.
      if (code === 'MetaLeft' || code === 'MetaRight') this.reset();
      else this.#keys.release(code);
    });
    // Keys released in another window are never reported either.
    target.addEventListener('blur', () => {
      this.reset();
    });
  }

  read(control: string): number {
    return this.#keys.read(control);
  }

  isDelta(): boolean {
    return false;
  }

  endSample(): void {
    this.#keys.endSample();
  }

  reset(): void {
    this.#keys.reset();
  }
}

export type MouseControl = 'moveX' | 'moveY' | 'left' | 'middle' | 'right';

/** Indexed by `MouseEvent.button`. */
const MOUSE_BUTTONS: readonly MouseControl[] = ['left', 'middle', 'right'];

type PointerLockDocument = EventTarget & Pick<Document, 'pointerLockElement'>;

/** Only listens while the mouse is captured by the game. */
export class MouseSource implements InputSource {
  readonly #buttons = new HeldControls();
  #moveX = 0;
  #moveY = 0;

  /** `element` is the one that captures the mouse with pointer lock. */
  attach(doc: PointerLockDocument, element: Element): void {
    doc.addEventListener('mousemove', (event) => {
      if (doc.pointerLockElement !== element) return;
      const { movementX, movementY } = event as MouseEvent;
      this.#moveX += movementX;
      this.#moveY += movementY;
    });
    doc.addEventListener('mousedown', (event) => {
      if (doc.pointerLockElement !== element) return;
      const control = MOUSE_BUTTONS[(event as MouseEvent).button];
      if (control) this.#buttons.press(control);
    });
    doc.addEventListener('mouseup', (event) => {
      const control = MOUSE_BUTTONS[(event as MouseEvent).button];
      if (control) this.#buttons.release(control);
    });
  }

  read(control: string): number {
    if (control === 'moveX') return this.#moveX;
    if (control === 'moveY') return this.#moveY;
    return this.#buttons.read(control);
  }

  isDelta(control: string): boolean {
    return control === 'moveX' || control === 'moveY';
  }

  endSample(): void {
    this.#moveX = 0;
    this.#moveY = 0;
    this.#buttons.endSample();
  }

  reset(): void {
    this.endSample();
    this.#buttons.reset();
  }
}
