import { describe, expect, test } from 'vitest';
import { defineComponent } from './component';
import { entityIndex, MAX_GENERATION, NULL_ENTITY, type Entity } from './entity';
import { World } from './world';

const Health = defineComponent({
  name: 'Health',
  create: (capacity) => ({ value: new Float32Array(capacity) }),
  reset: (store, index) => {
    store.value[index] = 100;
  },
});
const Tag = defineComponent({ name: 'Tag', create: () => null, reset: () => undefined });

function matches(query: { count: number; entities: Uint32Array }): number[] {
  return [...query.entities.subarray(0, query.count)].sort((a, b) => a - b);
}

describe('entities', () => {
  test('are alive from creation until they are destroyed', () => {
    const world = new World({ capacity: 4 });
    const entity = world.createEntity();
    expect(world.isAlive(entity)).toBe(true);
    world.destroyEntity(entity);
    expect(world.isAlive(entity)).toBe(false);
  });

  test('the null entity is never alive or handed out', () => {
    const world = new World({ capacity: 4 });
    expect(world.isAlive(NULL_ENTITY)).toBe(false);
    expect(world.createEntity()).not.toBe(NULL_ENTITY);
  });

  test('a recycled slot gets a new ID, and the old ID stays dead', () => {
    const world = new World({ capacity: 1 });
    const old = world.createEntity();
    world.destroyEntity(old);
    const recycled = world.createEntity();
    expect(entityIndex(recycled)).toBe(entityIndex(old));
    expect(recycled).not.toBe(old);
    expect(world.isAlive(old)).toBe(false);
    expect(world.isAlive(recycled)).toBe(true);
  });

  test('an old ID cannot destroy or change the entity that took its slot', () => {
    const world = new World({ capacity: 1 });
    const old = world.createEntity();
    world.destroyEntity(old);
    const recycled = world.createEntity();
    world.addComponent(recycled, Tag);
    expect(() => {
      world.destroyEntity(old);
    }).toThrow(/not alive/);
    expect(() => {
      world.addComponent(old, Health);
    }).toThrow(/not alive/);
    expect(() => {
      world.removeComponent(old, Tag);
    }).toThrow(/not alive/);
    expect(world.hasComponent(old, Tag)).toBe(false);
    expect(world.hasComponent(recycled, Tag)).toBe(true);
  });

  test('a slot is retired after its last generation, so no ID is ever reused', () => {
    const world = new World({ capacity: 1 });
    const seen = new Set<Entity>();
    for (let i = 0; i < MAX_GENERATION; i++) {
      const entity = world.createEntity();
      seen.add(entity);
      world.destroyEntity(entity);
    }
    expect(seen.size).toBe(MAX_GENERATION);
    expect(() => world.createEntity()).toThrow(/full/);
  });

  test('a full world throws, and has room again after a destroy', () => {
    const world = new World({ capacity: 2 });
    const first = world.createEntity();
    world.createEntity();
    expect(() => world.createEntity()).toThrow(/full/);
    world.destroyEntity(first);
    expect(world.isAlive(world.createEntity())).toBe(true);
  });

  test('the highest slot of the largest world has a valid ID', () => {
    const world = new World({ capacity: 65_536 });
    let last = NULL_ENTITY;
    for (let i = 0; i < 65_536; i++) last = world.createEntity();
    expect(entityIndex(last)).toBe(65_535);
    expect(world.isAlive(last)).toBe(true);
  });

  test.each([0, -1, 1.5, 65_537])('rejects a capacity of %d', (capacity) => {
    expect(() => new World({ capacity })).toThrow(RangeError);
  });
});

describe('components', () => {
  test('can be added and removed', () => {
    const world = new World({ capacity: 4 });
    const entity = world.createEntity();
    expect(world.hasComponent(entity, Health)).toBe(false);
    world.addComponent(entity, Health);
    expect(world.hasComponent(entity, Health)).toBe(true);
    world.removeComponent(entity, Health);
    expect(world.hasComponent(entity, Health)).toBe(false);
  });

  test('start from default values, even in a recycled slot', () => {
    const world = new World({ capacity: 1 });
    const { value } = world.store(Health);
    const first = world.createEntity();
    world.addComponent(first, Health);
    value[entityIndex(first)] = 5;
    world.destroyEntity(first);

    const second = world.createEntity();
    world.addComponent(second, Health);
    expect(value[entityIndex(second)]).toBe(100);
  });

  test('adding one twice keeps its data', () => {
    const world = new World({ capacity: 1 });
    const entity = world.createEntity();
    world.addComponent(entity, Health);
    world.store(Health).value[entityIndex(entity)] = 5;
    world.addComponent(entity, Health);
    expect(world.store(Health).value[entityIndex(entity)]).toBe(5);
  });

  test('are gone after their entity is destroyed', () => {
    const world = new World({ capacity: 1 });
    const first = world.createEntity();
    world.addComponent(first, Health);
    world.destroyEntity(first);
    expect(world.hasComponent(world.createEntity(), Health)).toBe(false);
  });

  test('each world has its own data', () => {
    const a = new World({ capacity: 1 });
    const b = new World({ capacity: 1 });
    expect(a.store(Health)).not.toBe(b.store(Health));
    expect(a.store(Health)).toBe(a.store(Health));
  });

  test('more than 32 types are rejected', () => {
    const world = new World({ capacity: 1 });
    const define = (n: number) =>
      defineComponent({ name: `C${String(n)}`, create: () => null, reset: () => undefined });
    const entity = world.createEntity();
    const components = Array.from({ length: 32 }, (_, n) => define(n));
    for (const component of components) world.addComponent(entity, component);
    for (const component of components) expect(world.hasComponent(entity, component)).toBe(true);
    expect(world.query(components).count).toBe(1);
    expect(() => {
      world.addComponent(entity, define(32));
    }).toThrow(/32/);
  });
});

describe('queries', () => {
  test('match entities that have every component', () => {
    const world = new World({ capacity: 4 });
    const query = world.query([Health, Tag]);
    const both = world.createEntity();
    const one = world.createEntity();
    world.addComponent(both, Health);
    world.addComponent(both, Tag);
    world.addComponent(one, Health);
    expect(matches(query)).toEqual([both]);
  });

  test('include entities that existed before the query', () => {
    const world = new World({ capacity: 4 });
    const entity = world.createEntity();
    world.addComponent(entity, Health);
    expect(matches(world.query([Health]))).toEqual([entity]);
  });

  test('drop entities that lose a component or are destroyed', () => {
    const world = new World({ capacity: 4 });
    const query = world.query([Health]);
    const [a, b, c] = [world.createEntity(), world.createEntity(), world.createEntity()];
    for (const entity of [a, b, c]) world.addComponent(entity, Health);
    world.removeComponent(a, Health);
    expect(matches(query)).toEqual([b, c]);
    world.destroyEntity(c);
    expect(matches(query)).toEqual([b]);
  });

  test('visit every entity once when looping backwards and destroying the current one', () => {
    const world = new World({ capacity: 8 });
    const query = world.query([Health]);
    const created = Array.from({ length: 8 }, () => world.createEntity());
    for (const entity of created) world.addComponent(entity, Health);

    const visited: number[] = [];
    for (let n = query.count - 1; n >= 0; n--) {
      const entity = query.entities[n] as Entity;
      visited.push(entity);
      if (n % 2 === 0) world.destroyEntity(entity);
    }
    expect(visited.sort((a, b) => a - b)).toEqual(created.sort((a, b) => a - b));
    expect(query.count).toBe(4);
  });

  test('are shared when they ask for the same components in another order', () => {
    const world = new World({ capacity: 1 });
    expect(world.query([Health, Tag])).toBe(world.query([Tag, Health]));
  });

  test('need at least one component', () => {
    expect(() => new World({ capacity: 1 }).query([])).toThrow(/at least one/);
  });
});
