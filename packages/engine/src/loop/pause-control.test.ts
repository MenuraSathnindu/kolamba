import { expect, test } from 'vitest';
import { GameLoop } from './game-loop';
import { PauseControl } from './pause-control';

function createPauseControl() {
  const noop = (): void => undefined;
  const loop = new GameLoop({ sampleInput: noop, fixedUpdate: noop, render: noop });
  return { control: new PauseControl(loop), loop };
}

test('toggle pauses and resumes', () => {
  const { control, loop } = createPauseControl();
  control.toggle(0);
  expect(loop.isPaused).toBe(true);
  control.toggle(10);
  expect(loop.isPaused).toBe(false);
});

test('suspend pauses, and stays paused when it happens twice', () => {
  const { control, loop } = createPauseControl();
  control.suspend(0);
  control.suspend(5);
  expect(loop.isPaused).toBe(true);
});

test('a toggle right after a suspend does not undo it', () => {
  const { control, loop } = createPauseControl();
  // Esc releases the mouse, and some browsers then also report the Esc key press.
  control.suspend(1000);
  control.toggle(1020);
  expect(loop.isPaused).toBe(true);
});

test('a later toggle resumes after a suspend', () => {
  const { control, loop } = createPauseControl();
  control.suspend(1000);
  control.toggle(2000);
  expect(loop.isPaused).toBe(false);
});
