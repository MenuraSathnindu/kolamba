import { HeldControls, type InputSource } from './input-source';

export type TouchButton = 'jump' | 'sprint' | 'interact' | 'pause';
export type TouchControl = 'stickX' | 'stickY' | 'lookX' | 'lookY' | TouchButton;

/** How far the finger drags the joystick for full tilt. */
export const STICK_RADIUS_PX = 56;

const NO_POINTER = -1;

/** An on-screen joystick, buttons and a drag area. The page owns the elements and their looks. */
export class TouchSource implements InputSource {
  readonly #buttons = new HeldControls();
  #stickX = 0;
  #stickY = 0;
  #lookX = 0;
  #lookY = 0;

  /** `onMove` gets the tilt, -1 to 1 on each axis with down positive, to draw the knob. */
  attachStick(target: EventTarget, onMove: (x: number, y: number) => void): void {
    let pointer = NO_POINTER;
    let startX = 0;
    let startY = 0;
    const tilt = (x: number, y: number): void => {
      this.#stickX = x;
      this.#stickY = y;
      onMove(x, y);
    };
    const release = (event: Event): void => {
      if ((event as PointerEvent).pointerId !== pointer) return;
      pointer = NO_POINTER;
      tilt(0, 0);
    };

    target.addEventListener('pointerdown', (event) => {
      if (pointer !== NO_POINTER) return;
      const { pointerId, clientX, clientY } = event as PointerEvent;
      pointer = pointerId;
      startX = clientX;
      startY = clientY;
    });
    target.addEventListener('pointermove', (event) => {
      const { pointerId, clientX, clientY } = event as PointerEvent;
      if (pointerId !== pointer) return;
      const x = (clientX - startX) / STICK_RADIUS_PX;
      const y = (clientY - startY) / STICK_RADIUS_PX;
      const length = Math.max(Math.sqrt(x * x + y * y), 1);
      tilt(x / length, y / length);
    });
    target.addEventListener('pointerup', release);
    target.addEventListener('pointercancel', release);
  }

  /** Dragging a finger over `target` turns the camera. */
  attachLookArea(target: EventTarget): void {
    let pointer = NO_POINTER;
    let lastX = 0;
    let lastY = 0;
    const release = (event: Event): void => {
      if ((event as PointerEvent).pointerId === pointer) pointer = NO_POINTER;
    };

    target.addEventListener('pointerdown', (event) => {
      const { pointerId, pointerType, clientX, clientY } = event as PointerEvent;
      if (pointer !== NO_POINTER || pointerType === 'mouse') return;
      pointer = pointerId;
      lastX = clientX;
      lastY = clientY;
    });
    target.addEventListener('pointermove', (event) => {
      const { pointerId, clientX, clientY } = event as PointerEvent;
      if (pointerId !== pointer) return;
      this.#lookX += clientX - lastX;
      this.#lookY += clientY - lastY;
      lastX = clientX;
      lastY = clientY;
    });
    target.addEventListener('pointerup', release);
    target.addEventListener('pointercancel', release);
  }

  attachButton(target: EventTarget, button: TouchButton): void {
    const release = (): void => {
      this.#buttons.release(button);
    };
    target.addEventListener('pointerdown', () => {
      this.#buttons.press(button);
    });
    target.addEventListener('pointerup', release);
    target.addEventListener('pointercancel', release);
  }

  read(control: string): number {
    switch (control) {
      case 'stickX':
        return this.#stickX;
      case 'stickY':
        return this.#stickY;
      case 'lookX':
        return this.#lookX;
      case 'lookY':
        return this.#lookY;
      default:
        return this.#buttons.read(control);
    }
  }

  isDelta(control: string): boolean {
    return control === 'lookX' || control === 'lookY';
  }

  endSample(): void {
    this.#lookX = 0;
    this.#lookY = 0;
    this.#buttons.endSample();
  }

  reset(): void {
    this.endSample();
    this.#stickX = 0;
    this.#stickY = 0;
    this.#buttons.reset();
  }
}
