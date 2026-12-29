import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardNodeMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
} from 'three/webgpu';

const GROUND_SIZE = 200;
const PLAYER_RADIUS = 0.35;
const PLAYER_HEIGHT = 1.7;

export interface GameScene {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
}

/** Flat ground with a grid on it, so that movement is visible. */
export function createScene(): GameScene {
  const scene = new Scene();
  scene.background = new Color(0x87ceeb);

  const ground = new Mesh(
    new PlaneGeometry(GROUND_SIZE, GROUND_SIZE),
    new MeshStandardNodeMaterial({ color: 0x5f8f4e }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const grid = new GridHelper(GROUND_SIZE, GROUND_SIZE / 2, 0x2f4f27, 0x4a7340);
  grid.position.y = 0.02;
  scene.add(grid);

  const sun = new DirectionalLight(0xffffff, 2.5);
  sun.position.set(3, 6, 5);
  scene.add(sun, new HemisphereLight(0xbfdfff, 0x5f8f4e, 1));

  const camera = new PerspectiveCamera(60, 1, 0.1, 300);
  return { scene, camera };
}

/** A capsule standing on its origin, with a visor that shows which way (-Z) it faces. */
export function createPlayerModel(): Group {
  const model = new Group();

  const body = new Mesh(
    new CapsuleGeometry(PLAYER_RADIUS, PLAYER_HEIGHT - 2 * PLAYER_RADIUS),
    new MeshStandardNodeMaterial({ color: 0xe07a2f }),
  );
  body.position.y = PLAYER_HEIGHT / 2;

  const visor = new Mesh(
    new BoxGeometry(0.4, 0.14, 0.2),
    new MeshStandardNodeMaterial({ color: 0x22303c }),
  );
  visor.position.set(0, PLAYER_HEIGHT - 0.35, -PLAYER_RADIUS + 0.03);

  model.add(body, visor);
  return model;
}
