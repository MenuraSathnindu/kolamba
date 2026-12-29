import { defineComponent } from './component';

/** The part of a three.js `Object3D` that the engine uses, so it needs no three.js import. */
export interface RenderObject {
  readonly position: { set(x: number, y: number, z: number): unknown };
  readonly quaternion: { set(x: number, y: number, z: number, w: number): unknown };
}

export interface RenderableStore {
  /** An ordinary array, because object references cannot live in a typed one. */
  readonly object: (RenderObject | null)[];
}

/** Links an entity to the object that draws it. */
export const Renderable = defineComponent<RenderableStore>({
  name: 'Renderable',
  create: (capacity) => ({ object: new Array<RenderObject | null>(capacity).fill(null) }),
  reset: (store, index) => {
    store.object[index] = null;
  },
});
