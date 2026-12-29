import {
  entityIndex,
  Transform,
  type Entity,
  type GameLoop,
  type OrbitCamera,
  type World,
} from '@kolamba/engine';

/** Read-only view of the running game, for browser tests and the console. */
export interface DebugHook {
  readonly player: { readonly x: number; readonly y: number; readonly z: number };
  readonly cameraYaw: number;
  readonly paused: boolean;
  readonly totalSteps: number;
}

export interface DebugHookOptions {
  readonly loop: GameLoop;
  readonly orbit: OrbitCamera;
  readonly player: Entity;
  readonly world: World;
}

/** Adds `window.__kolamba`. */
export function installDebugHook({ loop, orbit, player, world }: DebugHookOptions): void {
  const { position } = world.store(Transform);
  const start = entityIndex(player) * 3;

  const hook: DebugHook = Object.freeze({
    get player() {
      const [x = 0, y = 0, z = 0] = position.subarray(start, start + 3);
      return { x, y, z };
    },
    get cameraYaw() {
      return orbit.yaw;
    },
    get paused() {
      return loop.isPaused;
    },
    get totalSteps() {
      return loop.totalSteps;
    },
  });
  Object.defineProperty(window, '__kolamba', { value: hook });
}
