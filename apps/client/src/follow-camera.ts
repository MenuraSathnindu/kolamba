import type { OrbitCamera, RenderSystem } from '@kolamba/engine';
import type { Object3D, PerspectiveCamera } from 'three/webgpu';

const DISTANCE = 6;
/** The height on the target that the camera looks at. */
const LOOK_HEIGHT = 1.4;

/** Keeps the camera behind `target`. Add it after the system that places `target`. */
export function createFollowCameraSystem(
  camera: PerspectiveCamera,
  target: Object3D,
  orbit: OrbitCamera,
): RenderSystem {
  return (alpha) => {
    const yaw = orbit.yawAt(alpha);
    const pitch = orbit.pitchAt(alpha);
    const { x, y, z } = target.position;
    const back = Math.cos(pitch) * DISTANCE;
    const lookY = y + LOOK_HEIGHT;
    camera.position.set(
      x + Math.sin(yaw) * back,
      lookY + Math.sin(pitch) * DISTANCE,
      z + Math.cos(yaw) * back,
    );
    camera.lookAt(x, lookY, z);
  };
}
