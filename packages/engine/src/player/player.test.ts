import { beforeEach, describe, expect, test } from 'vitest';
import {
  createSavePreviousTransformSystem,
  entityIndex,
  Schedule,
  setPosition,
  Transform,
  World,
  type Entity,
} from '../ecs';
import { Input } from '../input';
import { send } from '../input/test-helpers';
import { FIXED_DT, GameLoop } from '../loop';
import { createOrbitCameraSystem, MAX_PITCH, MIN_PITCH, OrbitCamera } from './orbit-camera';
import { createPlayerMoveSystem, PLAYER_SPEED } from './player-move';

let page: EventTarget;
let input: Input;
let world: World;
let orbit: OrbitCamera;
let player: Entity;
let schedule: Schedule;

beforeEach(() => {
  page = new EventTarget();
  input = new Input(() => []);
  input.keyboard.attach(page);
  world = new World({ capacity: 4 });
  world.createEntity();
  player = world.createEntity();
  world.addComponent(player, Transform);
  orbit = new OrbitCamera();
  schedule = new Schedule();
  schedule.add('fixed', createSavePreviousTransformSystem(world));
  schedule.add('fixed', createOrbitCameraSystem(orbit, input));
  schedule.add('fixed', createPlayerMoveSystem(world, player, orbit, input));
});

const hold = (...codes: string[]): void => {
  for (const code of codes) send(page, 'keydown', { code });
};
const letGo = (code: string): void => {
  send(page, 'keyup', { code });
};
function run(steps: number): void {
  for (let i = 0; i < steps; i++) {
    input.sample(FIXED_DT);
    schedule.runFixed(FIXED_DT);
  }
}
function playerPosition(): number[] {
  const start = entityIndex(player) * 3;
  return [...world.store(Transform).position.subarray(start, start + 3)];
}
/** Which way the player's front (-Z) points, as [x, z]. */
function playerFacing(): [number, number] {
  const start = entityIndex(player) * 4;
  const [, y = 0, , w = 0] = world.store(Transform).rotation.subarray(start, start + 4);
  const yaw = 2 * Math.atan2(y, w);
  return [-Math.sin(yaw), -Math.cos(yaw)];
}

describe('player movement', () => {
  test('stands still without input', () => {
    run(60);
    expect(playerPosition()).toEqual([0, 0, 0]);
  });

  test.each([
    ['KeyW', 0, -PLAYER_SPEED],
    ['KeyS', 0, PLAYER_SPEED],
    ['KeyA', -PLAYER_SPEED, 0],
    ['KeyD', PLAYER_SPEED, 0],
  ])('%s moves by the player speed in one second', (code, x, z) => {
    hold(code);
    run(60);
    const position = playerPosition();
    expect(position[0]).toBeCloseTo(x, 3);
    expect(position[1]).toBe(0);
    expect(position[2]).toBeCloseTo(z, 3);
  });

  test('is no faster diagonally', () => {
    hold('KeyW', 'KeyD');
    run(60);
    expect(Math.hypot(...playerPosition())).toBeCloseTo(PLAYER_SPEED, 3);
  });

  test('goes where the camera looks', () => {
    orbit.yaw = Math.PI / 2; // looking along -X
    hold('KeyW');
    run(60);
    const [x, , z] = playerPosition();
    expect(x).toBeCloseTo(-PLAYER_SPEED, 3);
    expect(z).toBeCloseTo(0, 3);
  });

  test('turns to face the way it moves, and keeps facing it after stopping', () => {
    hold('KeyD');
    run(1);
    expect(playerFacing()[0]).toBeLessThan(0.9); // turning takes time
    run(60);
    letGo('KeyD');
    run(10);
    expect(playerFacing()[0]).toBeCloseTo(1, 2);
    expect(playerFacing()[1]).toBeCloseTo(0, 2);
  });

  test('ends up in the same place at every render rate', () => {
    const positions = [30, 60, 144].map((hz) => {
      setPosition(world.store(Transform), player, 0, 0, 0);
      input.reset();
      hold('KeyW');
      const loop = new GameLoop({
        sampleInput: () => {
          input.sample(FIXED_DT);
        },
        fixedUpdate: (dt) => {
          schedule.runFixed(dt);
        },
        render: () => undefined,
      });
      for (let frame = 0; frame <= hz * 2; frame++) loop.tick((frame * 1000) / hz);
      return playerPosition();
    });
    expect(positions[0]?.[2]).toBeCloseTo(-2 * PLAYER_SPEED, 3);
    expect(positions[1]).toEqual(positions[0]);
    expect(positions[2]).toEqual(positions[0]);
  });
});

describe('orbit camera', () => {
  const canvas = {} as Element;
  let doc: EventTarget & { pointerLockElement: Element | null };
  const moveMouse = (movementX: number, movementY: number): void => {
    send(doc, 'mousemove', { movementX, movementY });
    run(1);
  };
  beforeEach(() => {
    doc = Object.assign(new EventTarget(), { pointerLockElement: canvas });
    input.mouse.attach(doc, canvas);
  });

  test('moving the mouse right turns right, so forward swings towards +X', () => {
    moveMouse(100, 0);
    expect(-Math.sin(orbit.yaw)).toBeGreaterThan(0);
  });

  test('looking up lowers the camera, and pitch stops at its limits', () => {
    const before = orbit.pitch;
    moveMouse(0, -10);
    expect(orbit.pitch).toBeLessThan(before);
    moveMouse(0, -100_000);
    expect(orbit.pitch).toBe(MIN_PITCH);
    moveMouse(0, 100_000);
    expect(orbit.pitch).toBe(MAX_PITCH);
  });

  test('interpolates between the last two steps', () => {
    const startYaw = orbit.yaw;
    moveMouse(100, 0);
    expect(orbit.yawAt(0)).toBe(startYaw);
    expect(orbit.yawAt(1)).toBe(orbit.yaw);
    expect(orbit.yawAt(0.5)).toBeCloseTo((startYaw + orbit.yaw) / 2);
    run(1);
    expect(orbit.yawAt(0)).toBe(orbit.yaw);
  });
});
