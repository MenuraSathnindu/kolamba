import { entityIndex, Transform, type Entity, type FixedSystem, type World } from '../ecs';
import type { Input } from '../input';
import type { OrbitCamera } from './orbit-camera';

/** Metres per second. */
export const PLAYER_SPEED = 5;

/** How quickly the player turns to face the way they move. Higher is quicker. */
const TURN_RATE = 12;

/** Moves the player over flat ground, relative to the camera. A stand-in until there is physics. */
export function createPlayerMoveSystem(
  world: World,
  player: Entity,
  orbit: OrbitCamera,
  input: Input,
): FixedSystem {
  const { position, rotation } = world.store(Transform);
  const p = entityIndex(player) * 3;
  const r = entityIndex(player) * 4;

  return (dt) => {
    const moveX = input.value('MoveX');
    const moveY = input.value('MoveY');
    if (moveX === 0 && moveY === 0) return;

    // Two keys at once must not be faster than one.
    const scale = 1 / Math.max(Math.sqrt(moveX * moveX + moveY * moveY), 1);
    const sin = Math.sin(orbit.yaw);
    const cos = Math.cos(orbit.yaw);
    const directionX = (moveX * cos - moveY * sin) * scale;
    const directionZ = (-moveX * sin - moveY * cos) * scale;

    position[p] = (position[p] as number) + directionX * PLAYER_SPEED * dt;
    position[p + 2] = (position[p + 2] as number) + directionZ * PLAYER_SPEED * dt;

    const yaw = 2 * Math.atan2(rotation[r + 1] as number, rotation[r + 3] as number);
    const turn = shortestTurn(yaw, Math.atan2(-directionX, -directionZ));
    const halfYaw = (yaw + turn * (1 - Math.exp(-TURN_RATE * dt))) / 2;
    rotation[r + 1] = Math.sin(halfYaw);
    rotation[r + 3] = Math.cos(halfYaw);
  };
}

/** The angle from one heading to another, between -PI and PI. */
function shortestTurn(from: number, to: number): number {
  const difference = to - from;
  return difference - 2 * Math.PI * Math.round(difference / (2 * Math.PI));
}
