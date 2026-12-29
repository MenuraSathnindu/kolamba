import { expect, test } from 'vitest';
import { Schedule } from './schedule';

test('runs fixed systems in the order they were added, with the step length', () => {
  const schedule = new Schedule();
  const calls: [string, number][] = [];
  schedule.add('fixed', (dt) => calls.push(['input', dt]));
  schedule.add('fixed', (dt) => calls.push(['move', dt]));
  schedule.add('fixed', (dt) => calls.push(['camera', dt]));
  schedule.runFixed(0.5);
  expect(calls).toEqual([
    ['input', 0.5],
    ['move', 0.5],
    ['camera', 0.5],
  ]);
});

test('runs render systems in the order they were added, with alpha and frame time', () => {
  const schedule = new Schedule();
  const calls: [string, number, number][] = [];
  schedule.add('render', (alpha, frameDt) => calls.push(['sync', alpha, frameDt]));
  schedule.add('render', (alpha, frameDt) => calls.push(['draw', alpha, frameDt]));
  schedule.runRender(0.25, 0.016);
  expect(calls).toEqual([
    ['sync', 0.25, 0.016],
    ['draw', 0.25, 0.016],
  ]);
});

test('keeps the phases apart, whatever order systems were added in', () => {
  const schedule = new Schedule();
  const calls: string[] = [];
  schedule.add('render', () => calls.push('render'));
  schedule.add('fixed', () => calls.push('fixed'));
  schedule.runFixed(1);
  expect(calls).toEqual(['fixed']);
  schedule.runRender(0, 0);
  expect(calls).toEqual(['fixed', 'render']);
});
