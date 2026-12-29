declare const entityBrand: unique symbol;

/**
 * Identifies an entity: a slot index in the low 16 bits and that slot's generation in the high 16.
 * The generation tells an entity apart from earlier ones that used the same slot.
 */
export type Entity = number & { readonly [entityBrand]: true };

/** Never a valid entity, because generations start at 1. */
export const NULL_ENTITY = 0 as Entity;

export const MAX_ENTITIES = 0x1_0000;
export const MAX_GENERATION = 0xffff;

const INDEX_BITS = 16;
const INDEX_MASK = 0xffff;

export function packEntity(index: number, generation: number): Entity {
  return (((generation << INDEX_BITS) | index) >>> 0) as Entity;
}

/** Where the entity's data sits in component arrays. */
export function entityIndex(entity: Entity): number {
  return entity & INDEX_MASK;
}

export function entityGeneration(entity: Entity): number {
  return entity >>> INDEX_BITS;
}
