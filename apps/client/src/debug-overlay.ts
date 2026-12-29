import { ACTIONS, type GameLoop, type Input } from '@kolamba/engine';
import type { RendererBackend } from '@kolamba/shared';
import type { WebGPURenderer } from 'three/webgpu';

const REFRESH_MS = 250;
const LABEL_WIDTH = 20;

export interface DebugOverlayOptions {
  readonly element: HTMLElement;
  readonly loop: GameLoop;
  readonly input: Input;
  readonly renderer: WebGPURenderer;
  readonly backend: RendererBackend;
}

/**
 * Live numbers for development, toggled with F3. Building its text allocates, so it only does that
 * a few times a second and never while hidden.
 */
export class DebugOverlay {
  readonly #options: DebugOverlayOptions;
  #frames = 0;
  #elapsedMs = 0;
  #worstFrameMs = 0;
  #steps = 0;
  #mostSteps = 0;

  constructor(options: DebugOverlayOptions) {
    this.#options = options;
    window.addEventListener('keydown', (event) => {
      if (event.code !== 'F3') return;
      event.preventDefault(); // F3 is "find next" in most browsers.
      if (!event.repeat) this.setVisible(Boolean(options.element.hidden));
    });
  }

  setVisible(visible: boolean): void {
    this.#startWindow();
    this.#options.element.textContent = '';
    this.#options.element.hidden = !visible;
  }

  /** Call at the end of every frame. */
  update(): void {
    const { element, loop } = this.#options;
    if (element.hidden) return;

    this.#frames++;
    this.#elapsedMs += loop.frameTimeMs;
    this.#worstFrameMs = Math.max(this.#worstFrameMs, loop.frameTimeMs);
    this.#steps += loop.stepsLastFrame;
    this.#mostSteps = Math.max(this.#mostSteps, loop.stepsLastFrame);
    if (this.#elapsedMs < REFRESH_MS) return;

    element.textContent = this.#describe();
    this.#startWindow();
  }

  #startWindow(): void {
    this.#frames = 0;
    this.#elapsedMs = 0;
    this.#worstFrameMs = 0;
    this.#steps = 0;
    this.#mostSteps = 0;
  }

  #describe(): string {
    const { backend, input, loop, renderer } = this.#options;
    const frameMs = this.#elapsedMs / this.#frames;
    const steps = this.#steps / this.#frames;
    return [
      line('FPS', (1000 / frameMs).toFixed(0)),
      line('Frame time', `${frameMs.toFixed(1)} ms (worst ${this.#worstFrameMs.toFixed(1)})`),
      line('Steps per frame', `${steps.toFixed(2)} (most ${String(this.#mostSteps)})`),
      line('Game speed', loop.isPaused ? 'paused' : `${String(loop.timeScale)}x`),
      line('Renderer', backend),
      line('Draw calls', String(renderer.info.render.drawCalls)),
      line('crossOriginIsolated', String(window.crossOriginIsolated)),
      line('Input device', input.activeDevice),
      '',
      ...ACTIONS.map((action) =>
        line(
          action,
          `${input.value(action).toFixed(2)}${input.isPressed(action) ? ' pressed' : ''}`,
        ),
      ),
    ].join('\n');
  }
}

function line(label: string, value: string): string {
  return `${label.padEnd(LABEL_WIDTH)} ${value}`;
}
