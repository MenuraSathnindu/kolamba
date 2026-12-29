import {
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardNodeMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
} from 'three/webgpu';

export interface TestScene {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly box: Mesh;
}

/** Placeholder scene that proves the renderer works. */
export function createTestScene(): TestScene {
  const scene = new Scene();
  scene.background = new Color(0x87ceeb);

  const ground = new Mesh(
    new PlaneGeometry(100, 100),
    new MeshStandardNodeMaterial({ color: 0x5f8f4e }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const box = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardNodeMaterial({ color: 0xe07a2f }));
  box.position.y = 1.2;
  scene.add(box);

  const sun = new DirectionalLight(0xffffff, 3);
  sun.position.set(3, 6, 5);
  scene.add(sun);

  const camera = new PerspectiveCamera(60, 1, 0.1, 200);
  camera.position.set(0, 2.2, 4);
  camera.lookAt(box.position);

  return { scene, camera, box };
}
