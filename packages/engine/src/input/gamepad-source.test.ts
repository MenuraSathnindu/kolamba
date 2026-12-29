import { describe, expect, test, vi } from 'vitest';
import { GamepadSource, type GamepadLike } from './gamepad-source';
import { createGamepad, send } from './test-helpers';

const DEAD_ZONES = { stick: 0.2, trigger: 0.1 };

/** A source with one connected gamepad, polled once. */
function poll(gamepad: GamepadLike): GamepadSource {
  const target = new EventTarget();
  const source = new GamepadSource(() => [null, gamepad]);
  source.deadZones = DEAD_ZONES;
  source.attach(target);
  send(target, 'gamepadconnected');
  source.poll();
  return source;
}

describe('stick dead zone', () => {
  test('hides drift near the centre', () => {
    const source = poll(createGamepad({ axes: [0.1, -0.1, 0, 0.19] }));
    expect(source.read('leftStickX')).toBe(0);
    expect(source.read('leftStickY')).toBe(0);
    expect(source.read('rightStickY')).toBe(0);
  });

  test('starts from 0 at its edge and still reaches 1', () => {
    expect(poll(createGamepad({ axes: [0.201, 0, 0, 0] })).read('leftStickX')).toBeCloseTo(0, 2);
    expect(poll(createGamepad({ axes: [0.6, 0, 0, 0] })).read('leftStickX')).toBeCloseTo(0.5);
    expect(poll(createGamepad({ axes: [-1, 0, 0, 0] })).read('leftStickX')).toBeCloseTo(-1);
  });

  test('is round, so a small sideways tilt survives while pushing forward', () => {
    const source = poll(createGamepad({ axes: [0.1, -0.9, 0, 0] }));
    expect(source.read('leftStickX')).toBeGreaterThan(0);
    expect(source.read('leftStickX') / source.read('leftStickY')).toBeCloseTo(0.1 / -0.9);
  });

  test('never reports a tilt longer than 1', () => {
    const source = poll(createGamepad({ axes: [0, 0, 1, 1] }));
    expect(Math.hypot(source.read('rightStickX'), source.read('rightStickY'))).toBeCloseTo(1);
  });
});

test('triggers have their own dead zone', () => {
  const source = poll(createGamepad({ buttons: { 6: 0.09, 7: 0.55 } }));
  expect(source.read('leftTrigger')).toBe(0);
  expect(source.read('rightTrigger')).toBeCloseTo(0.5);
});

test('buttons read by their place on the standard layout', () => {
  const source = poll(createGamepad({ buttons: { 0: 1, 9: 1 } }));
  expect(source.read('south')).toBe(1);
  expect(source.read('start')).toBe(1);
  expect(source.read('north')).toBe(0);
});

test('ignores gamepads without the standard mapping', () => {
  expect(poll(createGamepad({ buttons: { 0: 1 }, mapping: '' })).read('south')).toBe(0);
});

test('asks the browser for gamepads only while one is connected', () => {
  const getGamepads = vi.fn(() => [createGamepad({ buttons: { 0: 1 } })]);
  const target = new EventTarget();
  const source = new GamepadSource(getGamepads);
  source.attach(target);
  source.poll();
  expect(getGamepads).not.toHaveBeenCalled();

  send(target, 'gamepadconnected');
  source.poll();
  expect(source.read('south')).toBe(1);

  send(target, 'gamepaddisconnected');
  getGamepads.mockClear();
  source.poll();
  expect(source.read('south')).toBe(0);
  expect(getGamepads).not.toHaveBeenCalled();
});
