import type { FixedSystem } from '../ecs';
import type { Input } from '../input';

/** Low enough to look up a little, high enough to stay above the ground. */
export const MIN_PITCH = -0.1;
export const MAX_PITCH = 1.3;

const START_PITCH = 0.35;

/** The angles of a camera that circles the player. The client works out where that puts it. */
export class OrbitCamera {
  /** Turn around the vertical axis in radians. 0 looks along -Z, and positive turns left. */
  yaw = 0;
  /** Height above the player as an angle. Looking up lowers the camera. */
  pitch = START_PITCH;

  #previousYaw = this.yaw;
  #previousPitch = this.pitch;

  turn(right: number, up: number): void {
    this.#previousYaw = this.yaw;
    this.#previousPitch = this.pitch;
    this.yaw -= right;
    this.pitch = Math.min(Math.max(this.pitch - up, MIN_PITCH), MAX_PITCH);
  }

  /** The yaw to draw, `alpha` of the way through the last step. */
  yawAt(alpha: number): number {
    return this.#previousYaw + (this.yaw - this.#previousYaw) * alpha;
  }

  /** The pitch to draw, `alpha` of the way through the last step. */
  pitchAt(alpha: number): number {
    return this.#previousPitch + (this.pitch - this.#previousPitch) * alpha;
  }
}

export function createOrbitCameraSystem(orbit: OrbitCamera, input: Input): FixedSystem {
  return () => {
    orbit.turn(input.value('CameraX'), input.value('CameraY'));
  };
}
