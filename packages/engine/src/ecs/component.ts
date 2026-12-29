/** Describes a component type. Each world creates its own store from it. */
export interface Component<Store> {
  readonly name: string;
  /** Allocates the arrays that hold this component for every entity slot. */
  create(capacity: number): Store;
  /** Puts one slot back to its default values. */
  reset(store: Store, index: number): void;
}

export function defineComponent<Store>(component: Component<Store>): Component<Store> {
  return component;
}

/**
 * Allocates component data. All of it goes through here, so that moving it to a
 * `SharedArrayBuffer` for the physics worker is a change in one place.
 */
export function allocateFloat32(length: number): Float32Array {
  return new Float32Array(length);
}
