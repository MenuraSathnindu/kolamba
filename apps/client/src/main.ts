import {
  createOrbitCameraSystem,
  createPlayerMoveSystem,
  createSavePreviousTransformSystem,
  createSyncRenderablesSystem,
  entityIndex,
  FIXED_DT,
  GameLoop,
  Input,
  OrbitCamera,
  PauseControl,
  Renderable,
  Schedule,
  Transform,
  World,
} from '@kolamba/engine';
import type { RendererBackend } from '@kolamba/shared';
import { WebGPURenderer } from 'three/webgpu';
import { installDebugHook } from './debug-hook';
import { DebugOverlay } from './debug-overlay';
import { requireElement } from './dom';
import { createFollowCameraSystem } from './follow-camera';
import { connectPageEvents } from './page-events';
import { createPlayerModel, createScene } from './scene';
import './style.css';
import { connectTouchControls } from './touch-controls';

const WORLD_CAPACITY = 4096;

const canvas = requireElement('#game', HTMLCanvasElement);
const message = requireElement('#message', HTMLElement);

async function start(): Promise<void> {
  // Falls back to WebGL 2 by itself when WebGPU is unavailable.
  const renderer = new WebGPURenderer({ canvas, antialias: true });
  await renderer.init();
  const backend: RendererBackend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2';
  canvas.dataset['backend'] = backend;

  const { scene, camera } = createScene();
  const world = new World({ capacity: WORLD_CAPACITY });
  const orbit = new OrbitCamera();
  const input = new Input(() => navigator.getGamepads());

  const player = world.createEntity();
  const playerModel = createPlayerModel();
  scene.add(playerModel);
  world.addComponent(player, Transform);
  world.addComponent(player, Renderable);
  world.store(Renderable).object[entityIndex(player)] = playerModel;

  // Systems run in this order. Everything in here runs every frame: do not allocate.
  const schedule = new Schedule();
  schedule.add('fixed', createSavePreviousTransformSystem(world));
  schedule.add('fixed', createOrbitCameraSystem(orbit, input));
  schedule.add('fixed', createPlayerMoveSystem(world, player, orbit, input));
  schedule.add('render', createSyncRenderablesSystem(world));
  schedule.add('render', createFollowCameraSystem(camera, playerModel, orbit));
  schedule.add('render', () => {
    renderer.render(scene, camera);
  });

  const loop = new GameLoop({
    sampleInput() {
      input.sample(FIXED_DT);
      if (input.wasPressed('Pause')) pauseControl.toggle(performance.now());
    },
    fixedUpdate(dt) {
      schedule.runFixed(dt);
    },
    render(alpha, frameDt) {
      schedule.runRender(alpha, frameDt);
      if (message.hidden === loop.isPaused) message.hidden = !loop.isPaused;
      overlay.update();
    },
  });
  const pauseControl = new PauseControl(loop);
  const overlay = new DebugOverlay({
    element: requireElement('#debug-overlay', HTMLElement),
    loop,
    input,
    renderer,
    backend,
  });

  input.keyboard.attach(window);
  input.mouse.attach(document, canvas);
  input.gamepad.attach(window);
  connectTouchControls(canvas, input);
  connectPageEvents(canvas, input, pauseControl, () => {
    loop.resume();
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('debug') === '1') {
    overlay.setVisible(true);
    installDebugHook({ loop, orbit, player, world });
    // Slow motion, for example ?debug=1&timescale=0.25
    loop.timeScale = Number(params.get('timescale') ?? 1);
  }

  function resize(): void {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // The renderer already runs a requestAnimationFrame loop of its own, so join that one.
  await renderer.setAnimationLoop(loop.tick);
  message.textContent = 'Paused. Press P, or click or tap the game, to resume.';
  requestAnimationFrame(() => {
    canvas.dataset['ready'] = 'true';
  });
}

start().catch((error: unknown) => {
  message.textContent = 'Could not start the game. See the browser console.';
  message.hidden = false;
  console.error(error);
});
