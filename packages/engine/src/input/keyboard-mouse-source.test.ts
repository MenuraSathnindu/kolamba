import { beforeEach, describe, expect, test } from 'vitest';
import { KeyboardSource, MouseSource } from './keyboard-mouse-source';
import { FakeDocument, send } from './test-helpers';

describe('KeyboardSource', () => {
  let target: EventTarget;
  let keyboard: KeyboardSource;

  beforeEach(() => {
    target = new EventTarget();
    keyboard = new KeyboardSource();
    keyboard.attach(target);
  });

  test('reads 1 while a key is held and 0 after it is released', () => {
    expect(keyboard.read('KeyW')).toBe(0);
    send(target, 'keydown', { code: 'KeyW' });
    keyboard.endSample();
    expect(keyboard.read('KeyW')).toBe(1);
    send(target, 'keyup', { code: 'KeyW' });
    expect(keyboard.read('KeyW')).toBe(0);
  });

  test('keeps a tap that starts and ends between two samples', () => {
    send(target, 'keydown', { code: 'Space' });
    send(target, 'keyup', { code: 'Space' });
    expect(keyboard.read('Space')).toBe(1);
    keyboard.endSample();
    expect(keyboard.read('Space')).toBe(0);
  });

  test('ignores key repeat, so a reset key stays released', () => {
    send(target, 'keydown', { code: 'KeyW' });
    keyboard.reset();
    send(target, 'keydown', { code: 'KeyW', repeat: true });
    expect(keyboard.read('KeyW')).toBe(0);
  });

  test('releases every key when the window loses focus', () => {
    send(target, 'keydown', { code: 'KeyW' });
    send(target, 'blur');
    expect(keyboard.read('KeyW')).toBe(0);
  });

  test('releases every key with Meta, because macOS does not report their keyup', () => {
    send(target, 'keydown', { code: 'MetaLeft' });
    send(target, 'keydown', { code: 'KeyW' });
    send(target, 'keyup', { code: 'MetaLeft' });
    expect(keyboard.read('KeyW')).toBe(0);
  });
});

describe('MouseSource', () => {
  let doc: FakeDocument;
  let mouse: MouseSource;
  const element = {} as Element;

  beforeEach(() => {
    doc = new FakeDocument();
    mouse = new MouseSource();
    mouse.attach(doc, element);
  });

  test('ignores the mouse until it is captured', () => {
    send(doc, 'mousemove', { movementX: 5, movementY: 5 });
    send(doc, 'mousedown', { button: 0 });
    expect(mouse.read('moveX')).toBe(0);
    expect(mouse.read('left')).toBe(0);
  });

  test('adds up movement until the next sample', () => {
    doc.pointerLockElement = element;
    send(doc, 'mousemove', { movementX: 5, movementY: -2 });
    send(doc, 'mousemove', { movementX: 3, movementY: -1 });
    expect(mouse.read('moveX')).toBe(8);
    expect(mouse.read('moveY')).toBe(-3);
    mouse.endSample();
    expect(mouse.read('moveX')).toBe(0);
  });

  test('reads buttons, including short clicks', () => {
    doc.pointerLockElement = element;
    send(doc, 'mousedown', { button: 2 });
    send(doc, 'mouseup', { button: 2 });
    expect(mouse.read('right')).toBe(1);
    expect(mouse.read('left')).toBe(0);
    mouse.endSample();
    expect(mouse.read('right')).toBe(0);
  });
});
