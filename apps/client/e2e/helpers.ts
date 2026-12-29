import { expect, type Page } from '@playwright/test';

/** What `?debug=1` exposes. Mirrors DebugHook in src/debug-hook.ts. */
interface DebugHook {
  readonly player: { readonly x: number; readonly y: number; readonly z: number };
  readonly cameraYaw: number;
  readonly paused: boolean;
}

/** Opens the game and waits for the first frame. */
export async function openGame(page: Page, path = '/?debug=1'): Promise<void> {
  await page.goto(path);
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
}

export function readState(page: Page): Promise<DebugHook> {
  return page.evaluate(() => {
    const hook = (globalThis as unknown as { __kolamba: DebugHook }).__kolamba;
    return { player: hook.player, cameraYaw: hook.cameraYaw, paused: hook.paused };
  });
}
