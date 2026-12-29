import { allocateFloat32, defineComponent } from './component';
import { entityIndex, type Entity } from './entity';
import { Renderable } from './renderable';
import type { FixedSystem, RenderSystem } from './schedule';
import type { World } from './world';

/** Positions take 3 floats per entity (x, y, z), rotations 4 (quaternion x, y, z, w). */
export interface TransformStore {
  readonly position: Float32Array;
  readonly rotation: Float32Array;
  /** The state one step ago, to interpolate from. */
  readonly previousPosition: Float32Array;
  readonly previousRotation: Float32Array;
}

/** Where an entity is. */
export const Transform = defineComponent<TransformStore>({
  name: 'Transform',
  create: (capacity) => ({
    position: allocateFloat32(capacity * 3),
    rotation: allocateFloat32(capacity * 4),
    previousPosition: allocateFloat32(capacity * 3),
    previousRotation: allocateFloat32(capacity * 4),
  }),
  reset: (store, index) => {
    const p = index * 3;
    const r = index * 4;
    store.position.fill(0, p, p + 3);
    store.previousPosition.fill(0, p, p + 3);
    store.rotation.fill(0, r, r + 3);
    store.previousRotation.fill(0, r, r + 3);
    store.rotation[r + 3] = 1;
    store.previousRotation[r + 3] = 1;
  },
});

/** Places an entity at once, without interpolating from where it was. */
export function setPosition(
  store: TransformStore,
  entity: Entity,
  x: number,
  y: number,
  z: number,
): void {
  const p = entityIndex(entity) * 3;
  store.position[p] = store.previousPosition[p] = x;
  store.position[p + 1] = store.previousPosition[p + 1] = y;
  store.position[p + 2] = store.previousPosition[p + 2] = z;
}

/** Remembers every transform before the step changes it. Must be the first fixed system. */
export function createSavePreviousTransformSystem(world: World): FixedSystem {
  const { position, rotation, previousPosition, previousRotation } = world.store(Transform);
  return () => {
    previousPosition.set(position);
    previousRotation.set(rotation);
  };
}

/** Moves each entity's object to where the entity is between the last two steps. */
export function createSyncRenderablesSystem(world: World): RenderSystem {
  const { position, rotation, previousPosition, previousRotation } = world.store(Transform);
  const { object: objects } = world.store(Renderable);
  const query = world.query([Transform, Renderable]);

  return (alpha) => {
    for (let n = 0; n < query.count; n++) {
      const index = entityIndex(query.entities[n] as Entity);
      const object = objects[index];
      if (!object) continue;

      const p = index * 3;
      object.position.set(
        mix(previousPosition, position, p, alpha),
        mix(previousPosition, position, p + 1, alpha),
        mix(previousPosition, position, p + 2, alpha),
      );

      // Normalised lerp: indistinguishable from slerp over the small turn made in one step.
      const r = index * 4;
      const px = previousRotation[r] as number;
      const py = previousRotation[r + 1] as number;
      const pz = previousRotation[r + 2] as number;
      const pw = previousRotation[r + 3] as number;
      const cx = rotation[r] as number;
      const cy = rotation[r + 1] as number;
      const cz = rotation[r + 2] as number;
      const cw = rotation[r + 3] as number;
      // q and -q are the same rotation. Pick the sign that takes the short way round.
      const toWeight = px * cx + py * cy + pz * cz + pw * cw < 0 ? -alpha : alpha;
      const fromWeight = 1 - alpha;
      const x = px * fromWeight + cx * toWeight;
      const y = py * fromWeight + cy * toWeight;
      const z = pz * fromWeight + cz * toWeight;
      const w = pw * fromWeight + cw * toWeight;
      const scale = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
      object.quaternion.set(x * scale, y * scale, z * scale, w * scale);
    }
  };
}

function mix(from: Float32Array, to: Float32Array, i: number, alpha: number): number {
  const start = from[i] as number;
  return start + ((to[i] as number) - start) * alpha;
}
