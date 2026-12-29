/**
 * Everything the player can do. Gameplay asks for these and never for a key or button.
 *
 * - `MoveX`, `MoveY`, `Steer`: -1 to 1. Right and forward are positive.
 * - `CameraX`, `CameraY`: how far to turn the camera this step, in radians. Right and up are positive.
 * - The rest: 0 to 1. Triggers and pedals are analog, keys are 0 or 1.
 */
export const ACTIONS = [
  'MoveX',
  'MoveY',
  'Accelerate',
  'Brake',
  'Steer',
  'Handbrake',
  'Interact',
  'Sprint',
  'Jump',
  'CameraX',
  'CameraY',
  'Pause',
] as const;

export type Action = (typeof ACTIONS)[number];
