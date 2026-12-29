import { expect, test } from '@playwright/test';

test('client renders the test scene without console errors', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  // Set by the client once the first frame has been rendered.
  await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });

  // Either backend is fine: headless browsers often have no WebGPU adapter.
  const backend = await canvas.getAttribute('data-backend');
  expect(['WebGPU', 'WebGL 2']).toContain(backend);
  console.log(`Renderer backend: ${String(backend)}`);

  await expect(page.getByTestId('fps')).toHaveText(/^\d+ fps$/);

  await page.screenshot({ path: testInfo.outputPath('smoke.png') });
  expect(errors).toEqual([]);
});
