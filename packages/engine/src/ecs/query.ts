import { entityIndex, type Entity } from './entity';

/**
 * The entities that have a set of components, kept up to date by the world.
 * Loop from `count - 1` down to 0 if the loop may destroy or change the current entity.
 */
export interface Query {
  readonly count: number;
  /** Only the first `count` items are valid. */
  readonly entities: Uint32Array;
}

/** The world's side of a query: a densely packed list with constant-time add and remove. */
export class EntityList implements Query {
  readonly mask: number;
  readonly entities: Uint32Array;
  /** Where each slot's entity sits in `entities`. */
  readonly #positions: Uint32Array;
  #count = 0;

  constructor(mask: number, capacity: number) {
    this.mask = mask;
    this.entities = new Uint32Array(capacity);
    this.#positions = new Uint32Array(capacity);
  }

  get count(): number {
    return this.#count;
  }

  /** Call after an entity's components change. */
  update(entity: Entity, oldMask: number, newMask: number): void {
    const did = (oldMask & this.mask) === this.mask;
    const does = (newMask & this.mask) === this.mask;
    if (did === does) return;
    if (does) this.#add(entity);
    else this.#remove(entity);
  }

  #add(entity: Entity): void {
    this.entities[this.#count] = entity;
    this.#positions[entityIndex(entity)] = this.#count;
    this.#count++;
  }

  #remove(entity: Entity): void {
    // Fill the gap with the last entity.
    this.#count--;
    const position = this.#positions[entityIndex(entity)] as number;
    const last = this.entities[this.#count] as Entity;
    this.entities[position] = last;
    this.#positions[entityIndex(last)] = position;
  }
}
