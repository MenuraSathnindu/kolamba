import type { Input, PauseControl } from '@kolamba/engine';

/** Captures the mouse on click, and pauses when the page loses the mouse or is hidden. */
export function connectPageEvents(
  canvas: HTMLCanvasElement,
  input: Input,
  pauseControl: PauseControl,
  resume: () => void,
): void {
  function suspend(): void {
    pauseControl.suspend(performance.now());
    input.reset();
  }

  canvas.addEventListener('click', (event) => {
    resume();
    if (event instanceof PointerEvent && event.pointerType === 'touch') return;
    captureMouse(canvas).catch(() => {
      // Browsers refuse for about a second after Esc. The next click works.
    });
  });

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== canvas) suspend();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
  });
}

/** Async, so that a browser that throws and one that rejects look the same. */
async function captureMouse(canvas: HTMLCanvasElement): Promise<void> {
  if (document.pointerLockElement === canvas) return;
  await canvas.requestPointerLock();
}
