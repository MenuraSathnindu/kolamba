import type { GamepadLike } from './gamepad-source';

/** Node has no KeyboardEvent, MouseEvent or PointerEvent, so tests put the fields on an Event. */
export function send(target: EventTarget, type: string, fields: object = {}): void {
  target.dispatchEvent(Object.assign(new Event(type), fields));
}

export class FakeDocument extends EventTarget {
  pointerLockElement: Element | null = null;
}

export function createGamepad(
  state: { axes?: number[]; buttons?: Record<number, number>; mapping?: string } = {},
): GamepadLike {
  return {
    connected: true,
    mapping: state.mapping ?? 'standard',
    axes: state.axes ?? [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ value: state.buttons?.[i] ?? 0 })),
  };
}
