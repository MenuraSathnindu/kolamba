import type { Component } from './component';
import {
  entityGeneration,
  entityIndex,
  MAX_ENTITIES,
  MAX_GENERATION,
  packEntity,
  type Entity,
} from './entity';
import { EntityList, type Query } from './query';

const MAX_COMPONENTS = 32;

interface Registration {
  readonly bit: number;
  readonly component: Component<unknown>;
  readonly store: unknown;
}

export interface WorldOptions {
  /** The most entities that can be alive at once. Fixed, because the arrays never grow. */
  readonly capacity: number;
}

/** Holds entities and their components. The public API is described in docs/decisions/0002-ecs.md. */
export class World {
  readonly capacity: number;

  readonly #generations: Uint16Array;
  readonly #alive: Uint8Array;
  readonly #masks: Int32Array;

  /** Slots waiting to be reused, as a ring buffer: oldest first. */
  readonly #freeSlots: Uint16Array;
  #freeStart = 0;
  #freeCount = 0;
  #slotsUsed = 0;

  readonly #registry = new Map<Component<unknown>, Registration>();
  readonly #registrations: Registration[] = [];
  readonly #queries: EntityList[] = [];

  constructor({ capacity }: WorldOptions) {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > MAX_ENTITIES) {
      throw new RangeError(
        `World capacity must be a whole number from 1 to ${String(MAX_ENTITIES)}, got ${String(capacity)}`,
      );
    }
    this.capacity = capacity;
    this.#generations = new Uint16Array(capacity).fill(1);
    this.#alive = new Uint8Array(capacity);
    this.#masks = new Int32Array(capacity);
    this.#freeSlots = new Uint16Array(capacity);
  }

  createEntity(): Entity {
    const index = this.#takeSlot();
    this.#alive[index] = 1;
    return packEntity(index, this.#generations[index] as number);
  }

  /** Removes the entity and its components. Its ID stays dead for good. */
  destroyEntity(entity: Entity): void {
    this.#assertAlive(entity);
    const index = entityIndex(entity);
    const mask = this.#masks[index] as number;

    for (let i = 0; i < this.#registrations.length; i++) {
      const registration = this.#registrations[i] as Registration;
      if ((mask & registration.bit) !== 0) {
        registration.component.reset(registration.store, index);
      }
    }
    this.#setMask(entity, 0);
    this.#alive[index] = 0;

    // A slot with no generations left is retired, so that no ID is handed out twice.
    const generation = this.#generations[index] as number;
    if (generation === MAX_GENERATION) return;
    this.#generations[index] = generation + 1;
    this.#freeSlots[(this.#freeStart + this.#freeCount) % this.capacity] = index;
    this.#freeCount++;
  }

  isAlive(entity: Entity): boolean {
    const index = entityIndex(entity);
    return this.#alive[index] === 1 && this.#generations[index] === entityGeneration(entity);
  }

  /** Gives the entity a component with default values. Does nothing if it already has one. */
  addComponent<Store>(entity: Entity, component: Component<Store>): void {
    this.#assertAlive(entity);
    const index = entityIndex(entity);
    const { bit, store } = this.#register(component);
    const mask = this.#masks[index] as number;
    if ((mask & bit) !== 0) return;
    component.reset(store as Store, index);
    this.#setMask(entity, mask | bit);
  }

  removeComponent<Store>(entity: Entity, component: Component<Store>): void {
    this.#assertAlive(entity);
    const index = entityIndex(entity);
    const { bit, store } = this.#register(component);
    const mask = this.#masks[index] as number;
    if ((mask & bit) === 0) return;
    component.reset(store as Store, index);
    this.#setMask(entity, mask & ~bit);
  }

  hasComponent(entity: Entity, component: Component<unknown>): boolean {
    if (!this.isAlive(entity)) return false;
    const mask = this.#masks[entityIndex(entity)] as number;
    return (mask & this.#register(component).bit) !== 0;
  }

  /** The component's data for every entity, indexed by `entityIndex(entity)`. */
  store<Store>(component: Component<Store>): Store {
    return this.#register(component).store as Store;
  }

  /** Allocates, so call it during setup and keep the result. */
  query(components: readonly Component<unknown>[]): Query {
    if (components.length === 0) throw new Error('A query needs at least one component');

    let mask = 0;
    for (const component of components) mask |= this.#register(component).bit;

    const existing = this.#queries.find((query) => query.mask === mask);
    if (existing) return existing;

    const query = new EntityList(mask, this.capacity);
    for (let index = 0; index < this.#slotsUsed; index++) {
      if (this.#alive[index] !== 1) continue;
      const entity = packEntity(index, this.#generations[index] as number);
      query.update(entity, 0, this.#masks[index] as number);
    }
    this.#queries.push(query);
    return query;
  }

  #takeSlot(): number {
    if (this.#freeCount > 0) {
      const index = this.#freeSlots[this.#freeStart] as number;
      this.#freeStart = (this.#freeStart + 1) % this.capacity;
      this.#freeCount--;
      return index;
    }
    if (this.#slotsUsed === this.capacity) {
      throw new Error(`The world is full (${String(this.capacity)} entities)`);
    }
    return this.#slotsUsed++;
  }

  #setMask(entity: Entity, newMask: number): void {
    const index = entityIndex(entity);
    const oldMask = this.#masks[index] as number;
    this.#masks[index] = newMask;
    for (let i = 0; i < this.#queries.length; i++) {
      (this.#queries[i] as EntityList).update(entity, oldMask, newMask);
    }
  }

  #register(component: Component<unknown>): Registration {
    const existing = this.#registry.get(component);
    if (existing) return existing;

    if (this.#registrations.length === MAX_COMPONENTS) {
      throw new Error(`A world supports at most ${String(MAX_COMPONENTS)} component types`);
    }
    const registration: Registration = {
      bit: 1 << this.#registrations.length,
      component,
      store: component.create(this.capacity),
    };
    this.#registry.set(component, registration);
    this.#registrations.push(registration);
    return registration;
  }

  #assertAlive(entity: Entity): void {
    if (!this.isAlive(entity)) throw new Error(`Entity ${String(entity)} is not alive`);
  }
}
