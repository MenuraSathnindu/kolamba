import { describe, expect, test } from 'vitest';
import { entityIndex, type Entity } from './entity';
import { Renderable, type RenderObject } from './renderable';
import {
  createSavePreviousTransformSystem,
  createSyncRenderablesSystem,
  setPosition,
  Transform,
} from './transform';
import { World } from './world';

class FakeObject implements RenderObject {
  readonly at: number[] = [];
  readonly turn: number[] = [];
  readonly position = { set: (...xyz: number[]): unknown => this.at.splice(0, 3, ...xyz) };
  readonly quaternion = { set: (...xyzw: number[]): unknown => this.turn.splice(0, 4, ...xyzw) };
}

function spawn(world: World, object?: RenderObject): Entity {
  const entity = world.createEntity();
  world.addComponent(entity, Transform);
  if (object) {
    world.addComponent(entity, Renderable);
    world.store(Renderable).object[entityIndex(entity)] = object;
  }
  return entity;
}

/** Sets the current rotation to an angle around the vertical axis. */
function turnTo(world: World, entity: Entity, angle: number): void {
  const { rotation } = world.store(Transform);
  rotation.set([0, Math.sin(angle / 2), 0, Math.cos(angle / 2)], entityIndex(entity) * 4);
}

const yawOf = (turn: readonly number[]): number => 2 * Math.atan2(turn[1] ?? 0, turn[3] ?? 0);

describe('Transform', () => {
  test('keeps its data in typed arrays, one run per entity', () => {
    const store = new World({ capacity: 10 }).store(Transform);
    expect(store.position).toBeInstanceOf(Float32Array);
    expect(store.position).toHaveLength(30);
    expect(store.previousPosition).toHaveLength(30);
    expect(store.rotation).toHaveLength(40);
    expect(store.previousRotation).toHaveLength(40);
  });

  test('starts at the origin without rotation', () => {
    const world = new World({ capacity: 2 });
    spawn(world);
    const i = entityIndex(spawn(world));
    const store = world.store(Transform);
    expect([...store.position.subarray(i * 3, i * 3 + 3)]).toEqual([0, 0, 0]);
    expect([...store.rotation.subarray(i * 4, i * 4 + 4)]).toEqual([0, 0, 0, 1]);
    expect([...store.previousRotation.subarray(i * 4, i * 4 + 4)]).toEqual([0, 0, 0, 1]);
  });

  test('setPosition moves without leaving a trail to interpolate', () => {
    const world = new World({ capacity: 2 });
    spawn(world);
    const entity = spawn(world);
    const store = world.store(Transform);
    setPosition(store, entity, 1, 2, 3);
    expect([...store.position]).toEqual([0, 0, 0, 1, 2, 3]);
    expect([...store.previousPosition]).toEqual([0, 0, 0, 1, 2, 3]);
  });
});

describe('interpolation between steps', () => {
  test('places the object between the previous and current position', () => {
    const world = new World({ capacity: 2 });
    const object = new FakeObject();
    spawn(world);
    const entity = spawn(world, object);
    const store = world.store(Transform);
    setPosition(store, entity, 10, 0, 0);

    createSavePreviousTransformSystem(world)(1 / 60);
    store.position.set([20, 4, -8], entityIndex(entity) * 3);
    createSyncRenderablesSystem(world)(0.25, 0);
    expect(object.at).toEqual([12.5, 1, -2]);
  });

  test('turns the object part of the way, keeping a unit quaternion', () => {
    const world = new World({ capacity: 1 });
    const object = new FakeObject();
    const entity = spawn(world, object);
    turnTo(world, entity, 1);
    createSyncRenderablesSystem(world)(0.5, 0);
    expect(yawOf(object.turn)).toBeCloseTo(0.5);
    expect(Math.hypot(...object.turn)).toBeCloseTo(1);
  });

  test('turns the short way round when the quaternions have opposite signs', () => {
    const world = new World({ capacity: 1 });
    const object = new FakeObject();
    const entity = spawn(world, object);
    const { rotation } = world.store(Transform);
    turnTo(world, entity, 0.2);
    // The same rotation, written with the opposite sign.
    for (let i = 0; i < 4; i++) rotation[i] = -(rotation[i] as number);
    createSyncRenderablesSystem(world)(0.5, 0);
    expect(Math.abs(yawOf(object.turn))).toBeCloseTo(0.1);
  });

  test('a recycled slot does not keep the old object', () => {
    const world = new World({ capacity: 1 });
    const old = new FakeObject();
    world.destroyEntity(spawn(world, old));
    const entity = world.createEntity();
    world.addComponent(entity, Transform);
    world.addComponent(entity, Renderable);
    createSyncRenderablesSystem(world)(1, 0);
    expect(old.at).toEqual([]);
  });
});
