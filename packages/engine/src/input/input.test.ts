import { beforeEach, describe, expect, test } from 'vitest';
import { FIXED_DT } from '../loop';
import { ACTIONS, type Action } from './actions';
import { DEFAULT_INPUT_CONFIG, type InputConfig } from './bindings';
import type { GamepadLike } from './gamepad-source';
import { Input } from './input';
import { createGamepad, FakeDocument, send } from './test-helpers';

let page: EventTarget;
let doc: FakeDocument;
let gamepad: GamepadLike | null;
let input: Input;
const canvas = {} as Element;

beforeEach(() => {
  page = new EventTarget();
  doc = new FakeDocument();
  gamepad = null;
  input = new Input(() => [gamepad]);
  input.keyboard.attach(page);
  input.mouse.attach(doc, canvas);
  input.gamepad.attach(page);
});

const press = (code: string): void => {
  send(page, 'keydown', { code });
};
const release = (code: string): void => {
  send(page, 'keyup', { code });
};
const connect = (state: Parameters<typeof createGamepad>[0]): void => {
  gamepad = createGamepad(state);
  send(page, 'gamepadconnected');
};
const sample = (): void => {
  input.sample(FIXED_DT);
};

describe('keyboard', () => {
  test.each<[string, Action, number]>([
    ['KeyW', 'MoveY', 1],
    ['KeyS', 'MoveY', -1],
    ['KeyA', 'MoveX', -1],
    ['KeyD', 'MoveX', 1],
    ['KeyW', 'Accelerate', 1],
    ['KeyS', 'Brake', 1],
    ['KeyA', 'Steer', -1],
    ['KeyD', 'Steer', 1],
    ['Space', 'Handbrake', 1],
    ['Space', 'Jump', 1],
    ['ShiftLeft', 'Sprint', 1],
    ['KeyE', 'Interact', 1],
    ['Escape', 'Pause', 1],
    ['KeyP', 'Pause', 1],
  ])('%s sets %s to %d', (code, action, value) => {
    press(code);
    sample();
    expect(input.value(action)).toBe(value);
  });

  test('opposite keys cancel out', () => {
    press('KeyA');
    press('KeyD');
    sample();
    expect(input.value('MoveX')).toBe(0);
  });
});

describe('gamepad', () => {
  test('pushing the left stick up moves forward', () => {
    connect({ axes: [0, -1, 0, 0] });
    sample();
    expect(input.value('MoveY')).toBeCloseTo(1);
    expect(input.value('MoveX')).toBeCloseTo(0);
  });

  test('applies the dead zones from the config', () => {
    connect({ axes: [0.3, 0, 0, 0] });
    input.config = { ...DEFAULT_INPUT_CONFIG, deadZones: { stick: 0.5, trigger: 0 } };
    sample();
    expect(input.value('MoveX')).toBe(0);
    input.config = { ...DEFAULT_INPUT_CONFIG, deadZones: { stick: 0, trigger: 0 } };
    sample();
    expect(input.value('MoveX')).toBeCloseTo(0.3);
  });

  test('a trigger is analog, and counts as pressed from halfway', () => {
    connect({ buttons: { 7: 0.4 } });
    sample();
    expect(input.value('Accelerate')).toBeGreaterThan(0);
    expect(input.isPressed('Accelerate')).toBe(false);
    connect({ buttons: { 7: 0.9 } });
    sample();
    expect(input.isPressed('Accelerate')).toBe(true);
  });

  test('keyboard and stick together never exceed 1', () => {
    connect({ axes: [1, 0, 0, 0] });
    press('KeyD');
    sample();
    expect(input.value('MoveX')).toBe(1);
  });
});

describe('camera', () => {
  test('mouse movement counts once, however long the step is', () => {
    doc.pointerLockElement = canvas;
    send(doc, 'mousemove', { movementX: 100, movementY: 0 });
    sample();
    const turn = input.value('CameraX');
    expect(turn).toBeGreaterThan(0);
    sample();
    expect(input.value('CameraX')).toBe(0);

    send(doc, 'mousemove', { movementX: 100, movementY: 0 });
    input.sample(FIXED_DT * 2);
    expect(input.value('CameraX')).toBe(turn);
  });

  test('a held stick turns in proportion to time', () => {
    connect({ axes: [0, 0, 1, 0] });
    sample();
    const turn = input.value('CameraX');
    expect(turn).toBeGreaterThan(0);
    input.sample(FIXED_DT * 2);
    expect(input.value('CameraX')).toBeCloseTo(turn * 2);
  });

  test('moving the mouse up or pushing the stick up looks up', () => {
    doc.pointerLockElement = canvas;
    send(doc, 'mousemove', { movementX: 0, movementY: -10 });
    sample();
    expect(input.value('CameraY')).toBeGreaterThan(0);
    connect({ axes: [0, 0, 0, -1] });
    sample();
    expect(input.value('CameraY')).toBeGreaterThan(0);
  });
});

describe('sampling', () => {
  test('values only change when sampled', () => {
    press('KeyW');
    expect(input.value('MoveY')).toBe(0);
    sample();
    release('KeyW');
    expect(input.value('MoveY')).toBe(1);
  });

  test('a press and a release each show for exactly one sample', () => {
    press('Space');
    sample();
    expect(input.wasPressed('Jump')).toBe(true);
    sample();
    expect(input.wasPressed('Jump')).toBe(false);
    expect(input.isPressed('Jump')).toBe(true);
    release('Space');
    sample();
    expect(input.wasReleased('Jump')).toBe(true);
    expect(input.isPressed('Jump')).toBe(false);
    sample();
    expect(input.wasReleased('Jump')).toBe(false);
  });

  test('a tap between two samples is still seen', () => {
    press('Space');
    release('Space');
    sample();
    expect(input.wasPressed('Jump')).toBe(true);
    sample();
    expect(input.isPressed('Jump')).toBe(false);
  });

  test('reset releases everything', () => {
    press('KeyW');
    input.reset();
    sample();
    expect(input.value('MoveY')).toBe(0);
  });
});

describe('active device', () => {
  test('is the last one that did something', () => {
    expect(input.activeDevice).toBe('none');
    press('KeyW');
    sample();
    expect(input.activeDevice).toBe('keyboard');
    release('KeyW');
    connect({ axes: [1, 0, 0, 0] });
    sample();
    expect(input.activeDevice).toBe('gamepad');
    gamepad = createGamepad();
    sample();
    expect(input.activeDevice).toBe('gamepad');
  });
});

describe('bindings', () => {
  test('cover every action by default', () => {
    for (const action of ACTIONS) {
      expect(DEFAULT_INPUT_CONFIG.bindings[action].length, action).toBeGreaterThan(0);
    }
  });

  test('survive a trip through JSON', () => {
    const config = JSON.parse(JSON.stringify(DEFAULT_INPUT_CONFIG)) as InputConfig;
    expect(config).toEqual(DEFAULT_INPUT_CONFIG);
    input.config = config;
    press('KeyW');
    sample();
    expect(input.value('MoveY')).toBe(1);
  });

  test('can be changed while running', () => {
    input.config = {
      ...DEFAULT_INPUT_CONFIG,
      bindings: {
        ...DEFAULT_INPUT_CONFIG.bindings,
        Jump: [{ device: 'keyboard', control: 'KeyJ' }],
      },
    };
    press('Space');
    sample();
    expect(input.isPressed('Jump')).toBe(false);
    press('KeyJ');
    sample();
    expect(input.isPressed('Jump')).toBe(true);
  });
});
