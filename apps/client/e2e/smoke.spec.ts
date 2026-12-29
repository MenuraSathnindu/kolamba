import { expect, test } from '@playwright/test';
import { openGame } from './helpers';

test('renders without console errors, and shows debug tools only on request', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await openGame(page, '/');

  // Either backend is fine: headless browsers often have no WebGPU adapter.
  const backend = await page.locator('canvas').getAttribute('data-backend');
  expect(['WebGPU', 'WebGL 2']).toContain(backend);
  console.log(`Renderer backend: ${String(backend)}`);

  const overlay = page.getByTestId('debug-overlay');
  await expect(overlay).toBeHidden();
  expect(await page.evaluate(() => '__kolamba' in globalThis)).toBe(false);

  await page.keyboard.press('F3');
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText(String(backend));
  await page.screenshot({ path: testInfo.outputPath('smoke.png') });
  await page.keyboard.press('F3');
  await expect(overlay).toBeHidden();

  expect(errors).toEqual([]);
});

test('the debug overlay shows live numbers and cross-origin isolation', async ({ page }) => {
  await openGame(page);
  const overlay = page.getByTestId('debug-overlay');
  await expect(overlay).toContainText(/FPS +\d+/);
  await expect(overlay).toContainText(/Frame time +[\d.]+ ms/);
  await expect(overlay).toContainText(/Steps per frame +[\d.]+/);
  await expect(overlay).toContainText(/Draw calls +[1-9]\d*/);
  await expect(overlay).toContainText(/crossOriginIsolated +true/);

  await page.keyboard.down('KeyD');
  await expect(overlay).toContainText(/Input device +keyboard/);
  await expect(overlay).toContainText(/MoveX +1\.00/);
});
