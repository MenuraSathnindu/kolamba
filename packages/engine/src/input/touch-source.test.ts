import { beforeEach, describe, expect, test } from 'vitest';
import { send } from './test-helpers';
import { STICK_RADIUS_PX, TouchSource } from './touch-source';

describe('TouchSource', () => {
  let touch: TouchSource;
  beforeEach(() => {
    touch = new TouchSource();
  });

  describe('joystick', () => {
    let stick: EventTarget;
    const moved: [number, number][] = [];
    beforeEach(() => {
      moved.length = 0;
      stick = new EventTarget();
      touch.attachStick(stick, (x, y) => moved.push([x, y]));
      send(stick, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    });

    test('reads the drag from where the finger landed', () => {
      send(stick, 'pointermove', {
        pointerId: 1,
        clientX: 100 + STICK_RADIUS_PX / 2,
        clientY: 100 - STICK_RADIUS_PX / 4,
      });
      expect(touch.read('stickX')).toBeCloseTo(0.5);
      expect(touch.read('stickY')).toBeCloseTo(-0.25);
      expect(moved.at(-1)).toEqual([0.5, -0.25]);
    });

    test('stops at the rim', () => {
      send(stick, 'pointermove', { pointerId: 1, clientX: 1100, clientY: 1100 });
      expect(Math.hypot(touch.read('stickX'), touch.read('stickY'))).toBeCloseTo(1);
    });

    test.each(['pointerup', 'pointercancel'])('returns to the centre on %s', (type) => {
      send(stick, 'pointermove', { pointerId: 1, clientX: 150, clientY: 100 });
      send(stick, type, { pointerId: 1 });
      expect(touch.read('stickX')).toBe(0);
      expect(moved.at(-1)).toEqual([0, 0]);
    });

    test('ignores a second finger', () => {
      send(stick, 'pointerdown', { pointerId: 2, clientX: 0, clientY: 0 });
      send(stick, 'pointermove', { pointerId: 2, clientX: 50, clientY: 0 });
      send(stick, 'pointerup', { pointerId: 2 });
      expect(touch.read('stickX')).toBe(0);
      send(stick, 'pointermove', { pointerId: 1, clientX: 100 + STICK_RADIUS_PX, clientY: 100 });
      expect(touch.read('stickX')).toBeCloseTo(1);
    });
  });

  test('dragging the look area adds up movement until the next sample', () => {
    const area = new EventTarget();
    touch.attachLookArea(area);
    send(area, 'pointerdown', { pointerId: 7, pointerType: 'touch', clientX: 10, clientY: 10 });
    send(area, 'pointermove', { pointerId: 7, pointerType: 'touch', clientX: 14, clientY: 10 });
    send(area, 'pointermove', { pointerId: 7, pointerType: 'touch', clientX: 20, clientY: 5 });
    expect(touch.read('lookX')).toBe(10);
    expect(touch.read('lookY')).toBe(-5);
    touch.endSample();
    expect(touch.read('lookX')).toBe(0);
  });

  test('the look area ignores the mouse', () => {
    const area = new EventTarget();
    touch.attachLookArea(area);
    send(area, 'pointerdown', { pointerId: 1, pointerType: 'mouse', clientX: 0, clientY: 0 });
    send(area, 'pointermove', { pointerId: 1, pointerType: 'mouse', clientX: 9, clientY: 0 });
    expect(touch.read('lookX')).toBe(0);
  });

  test('buttons read 1 while held, and keep short taps', () => {
    const button = new EventTarget();
    touch.attachButton(button, 'jump');
    send(button, 'pointerdown', { pointerId: 1 });
    send(button, 'pointerup', { pointerId: 1 });
    expect(touch.read('jump')).toBe(1);
    expect(touch.read('sprint')).toBe(0);
    touch.endSample();
    expect(touch.read('jump')).toBe(0);
  });

  test('reset lets go of everything', () => {
    const button = new EventTarget();
    touch.attachButton(button, 'sprint');
    send(button, 'pointerdown', { pointerId: 1 });
    touch.reset();
    expect(touch.read('sprint')).toBe(0);
  });
});
