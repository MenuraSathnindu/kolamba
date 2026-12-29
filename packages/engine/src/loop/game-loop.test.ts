import { describe, expect, test } from 'vitest';
import { FIXED_DT, GameLoop, MAX_FRAME_GAP_MS, MAX_STEPS_PER_FRAME } from './game-loop';

function createHarness() {
  const calls: string[] = [];
  const alphas: number[] = [];
  const dts: number[] = [];
  const hooks = {
    sampleInput(): void {
      calls.push('input');
    },
    fixedUpdate(dt: number): void {
      calls.push('fixed');
      dts.push(dt);
    },
    render(alpha: number): void {
      calls.push('render');
      alphas.push(alpha);
    },
  };
  const loop = new GameLoop(hooks);
  const count = (name: string): number => calls.filter((call) => call === name).length;
  return { alphas, calls, count, dts, hooks, loop };
}

/** Drives the loop at a steady render rate, starting at time 0. */
function runFrames(loop: GameLoop, hz: number, seconds: number): void {
  for (let frame = 0; frame <= hz * seconds; frame++) loop.tick((frame * 1000) / hz);
}

describe('fixed steps', () => {
  test.each([30, 60, 144])('runs 60 steps per second when rendering at %i Hz', (hz) => {
    const { count, loop } = createHarness();
    runFrames(loop, hz, 10);
    expect(count('fixed')).toBe(600);
    expect(count('render')).toBe(hz * 10 + 1);
  });

  test('always passes the same step length', () => {
    const { dts, loop } = createHarness();
    runFrames(loop, 144, 1);
    expect(new Set(dts)).toEqual(new Set([FIXED_DT]));
  });

  test('samples input once before every step, and renders last', () => {
    const { calls, loop } = createHarness();
    loop.tick(0);
    calls.length = 0;
    loop.tick(1000 / 30);
    expect(calls).toEqual(['input', 'fixed', 'input', 'fixed', 'render']);
  });

  test('ignores a timestamp that goes backwards', () => {
    const { count, loop } = createHarness();
    loop.tick(1000);
    loop.tick(500);
    expect(count('fixed')).toBe(0);
  });
});

describe('interpolation', () => {
  test('alpha is how far the frame is into the next step', () => {
    const { alphas, loop } = createHarness();
    loop.tick(0);
    loop.tick(25); // one and a half steps
    expect(alphas.at(-1)).toBeCloseTo(0.5);
  });

  test('alpha stays between 0 and 1', () => {
    const { alphas, loop } = createHarness();
    runFrames(loop, 60, 10);
    runFrames(loop, 144, 10);
    expect(Math.min(...alphas)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...alphas)).toBeLessThan(1);
  });
});

describe('large gaps', () => {
  test('never runs more than the maximum steps in one frame', () => {
    const { count, loop } = createHarness();
    loop.tick(0);
    loop.tick(60_000);
    expect(count('fixed')).toBe(MAX_STEPS_PER_FRAME);
    expect(loop.stepsLastFrame).toBe(MAX_STEPS_PER_FRAME);
  });

  test('drops the backlog instead of catching up later', () => {
    const { count, loop } = createHarness();
    loop.tick(0);
    loop.tick(60_000);
    loop.tick(60_000 + 1000 / 60);
    expect(count('fixed')).toBe(MAX_STEPS_PER_FRAME + 1);
  });

  test('clamps the gap before applying the time scale', () => {
    const { count, loop } = createHarness();
    loop.timeScale = 0.1;
    loop.tick(0);
    loop.tick(60_000);
    expect(count('fixed')).toBe(Math.floor((MAX_FRAME_GAP_MS / 1000) * 0.1 * 60 + 1e-9));
  });
});

describe('pause and resume', () => {
  test('while paused, samples input and renders once per frame without stepping', () => {
    const { calls, loop } = createHarness();
    loop.tick(0);
    loop.pause();
    calls.length = 0;
    loop.tick(100);
    expect(calls).toEqual(['input', 'render']);
    expect(loop.stepsLastFrame).toBe(0);
  });

  test('holds alpha still while paused', () => {
    const { alphas, loop } = createHarness();
    loop.tick(0);
    loop.tick(25);
    loop.pause();
    loop.tick(40);
    loop.tick(47);
    expect(alphas.at(-1)).toBe(alphas.at(-3));
  });

  test('does not simulate the time spent paused', () => {
    const { count, loop } = createHarness();
    loop.tick(0);
    loop.pause();
    loop.tick(5000);
    loop.resume();
    loop.tick(5000 + 1000 / 60);
    expect(count('fixed')).toBe(1);
  });

  test('pausing while input is sampled stops the simulation before the next step', () => {
    const { count, hooks, loop } = createHarness();
    hooks.sampleInput = () => {
      loop.pause();
    };
    loop.tick(0);
    loop.tick(1000 / 30);
    expect(count('fixed')).toBe(0);
    expect(count('render')).toBe(2);
  });
});

describe('time scale', () => {
  test('half speed runs half as many steps of the same length', () => {
    const { count, dts, loop } = createHarness();
    loop.timeScale = 0.5;
    runFrames(loop, 60, 10);
    expect(count('fixed')).toBe(300);
    expect(dts[0]).toBe(FIXED_DT);
  });

  test.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('rejects %d', (scale) => {
    const { loop } = createHarness();
    expect(() => {
      loop.timeScale = scale;
    }).toThrow(RangeError);
  });
});

test('counts the steps it has run and reports the unclamped frame time', () => {
  const { loop } = createHarness();
  loop.tick(0);
  loop.tick(1000 / 30);
  loop.tick(1000 / 30 + 400);
  expect(loop.totalSteps).toBe(2 + MAX_STEPS_PER_FRAME);
  expect(loop.frameTimeMs).toBeCloseTo(400);
});
