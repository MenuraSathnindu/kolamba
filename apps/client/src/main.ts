import { ENGINE_VERSION } from '@kolamba/engine';
import { GAME_TITLE, type RendererBackend } from '@kolamba/shared';
import { WebGPURenderer } from 'three/webgpu';
import { requireElement } from './dom';
import { FpsCounter } from './fps-counter';
import './style.css';
import { createTestScene } from './test-scene';

const BOX_RADIANS_PER_MS = 0.001;

const canvas = requireElement('#game', HTMLCanvasElement);
const status = requireElement('#status', HTMLElement);
const fpsCounter = new FpsCounter(requireElement('#fps', HTMLElement));

async function start(): Promise<void> {
  // Falls back to WebGL 2 by itself when WebGPU is unavailable.
  const renderer = new WebGPURenderer({ canvas, antialias: true });
  await renderer.init();

  const backend: RendererBackend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2';
  canvas.dataset['backend'] = backend;
  status.textContent = `${GAME_TITLE} engine ${ENGINE_VERSION} · ${backend}`;

  const { scene, camera, box } = createTestScene();

  function resize(): void {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  let firstFrame = true;

  // Runs every frame: do not allocate in here.
  function frame(now: number): void {
    box.rotation.y = now * BOX_RADIANS_PER_MS;
    renderer.render(scene, camera);
    fpsCounter.tick(now);

    if (firstFrame) {
      firstFrame = false;
      canvas.dataset['ready'] = 'true';
    }
  }
  await renderer.setAnimationLoop(frame);
}

start().catch((error: unknown) => {
  status.textContent = 'Could not start the renderer. See the browser console.';
  console.error(error);
});
