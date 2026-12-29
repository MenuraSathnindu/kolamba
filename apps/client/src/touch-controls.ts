import { STICK_RADIUS_PX, type Input, type TouchButton } from '@kolamba/engine';
import { requireElement } from './dom';

const BUTTONS: readonly TouchButton[] = ['interact', 'sprint', 'jump', 'pause'];

/** Shows the on-screen controls if a finger is the main way to point at things on this device. */
export function connectTouchControls(canvas: HTMLCanvasElement, input: Input): void {
  if (!window.matchMedia('(pointer: coarse)').matches) return;

  const knob = requireElement('#touch-knob', HTMLElement);
  input.touch.attachStick(requireElement('#touch-stick', HTMLElement), (x, y) => {
    knob.style.transform = `translate(${String(x * STICK_RADIUS_PX)}px, ${String(y * STICK_RADIUS_PX)}px)`;
  });
  for (const button of BUTTONS) {
    input.touch.attachButton(requireElement(`[data-touch="${button}"]`, HTMLElement), button);
  }
  input.touch.attachLookArea(canvas);

  requireElement('#touch-controls', HTMLElement).hidden = false;
}
