import { expect, test } from '@playwright/test';
import { openGame, readState } from './helpers';

test('holding W for 2 seconds moves the player forward', async ({ page }, testInfo) => {
  await openGame(page);
  const before = await readState(page);

  await page.keyboard.down('KeyW');
  await page.waitForTimeout(2000);
  await page.keyboard.up('KeyW');

  const after = await readState(page);
  expect(after.player.z).toBeLessThan(before.player.z - 2);
  expect(after.player.x).toBeCloseTo(before.player.x);
  await page.screenshot({ path: testInfo.outputPath('walked.png') });
});

test('the debug hook is read-only', async ({ page }) => {
  await openGame(page);
  const changed = await page.evaluate(() => {
    const target = globalThis as unknown as { __kolamba: { paused: boolean } };
    const replaced = Reflect.set(target, '__kolamba', null);
    return replaced || Reflect.set(target.__kolamba, 'paused', true);
  });
  expect(changed).toBe(false);
});

test('the left stick of a gamepad moves the player', async ({ page }) => {
  await page.addInitScript(() => {
    const gamepad = {
      connected: true,
      mapping: 'standard',
      axes: [1, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ value: 0 })),
    };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [gamepad] });
  });
  await openGame(page);
  await page.evaluate(() => globalThis.dispatchEvent(new Event('gamepadconnected')));
  await expect.poll(async () => (await readState(page)).player.x).toBeGreaterThan(0.5);
  await expect(page.getByTestId('debug-overlay')).toContainText(/Input device +gamepad/);
});

test('clicking captures the mouse, which then turns the camera until it is released', async ({
  page,
}) => {
  await openGame(page);
  await page.locator('canvas').click();
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.id)).toBe('game');

  await page.mouse.move(700, 300);
  await page.mouse.move(900, 300);
  await expect.poll(async () => (await readState(page)).cameraYaw).not.toBe(0);

  await page.evaluate(() => {
    document.exitPointerLock();
  });
  await expect.poll(async () => (await readState(page)).paused).toBe(true);
});

test('hiding the tab pauses the game until the player resumes it', async ({ page }) => {
  await openGame(page);
  await page.keyboard.down('KeyW');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  const hidden = await readState(page);
  expect(hidden.paused).toBe(true);
  await expect(page.getByTestId('message')).toContainText('Paused');
  await page.waitForTimeout(400);
  expect((await readState(page)).player).toEqual(hidden.player);

  await page.keyboard.press('KeyP');
  await expect.poll(async () => (await readState(page)).paused).toBe(false);
  await expect(page.getByTestId('message')).toBeHidden();
});

test('touch controls stay hidden on a device with a mouse', async ({ page }) => {
  await openGame(page);
  await expect(page.getByTestId('touch-stick')).toBeAttached();
  await expect(page.getByTestId('touch-stick')).toBeHidden();
});

test.describe('on a touch device', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

  test('the joystick moves the player and dragging turns the camera', async ({
    page,
  }, testInfo) => {
    await openGame(page);
    await expect(page.getByTestId('touch-stick')).toBeVisible();

    const stick = page.getByTestId('touch-stick');
    const finger = { pointerId: 11, pointerType: 'touch', clientX: 90, clientY: 300 };
    await stick.dispatchEvent('pointerdown', finger);
    await stick.dispatchEvent('pointermove', { ...finger, clientX: 190 });
    await expect.poll(async () => (await readState(page)).player.x).toBeGreaterThan(0.5);
    await page.screenshot({ path: testInfo.outputPath('touch.png') });
    await stick.dispatchEvent('pointerup', finger);

    const canvas = page.locator('canvas');
    const look = { pointerId: 12, pointerType: 'touch', clientX: 600, clientY: 200 };
    await canvas.dispatchEvent('pointerdown', look);
    await canvas.dispatchEvent('pointermove', { ...look, clientX: 700 });
    await expect.poll(async () => (await readState(page)).cameraYaw).toBeLessThan(-0.1);
  });

  test('the pause button pauses, and tapping the game resumes', async ({ page }) => {
    await openGame(page);
    await page.getByRole('button', { name: 'Pause' }).tap();
    await expect.poll(async () => (await readState(page)).paused).toBe(true);
    await page.touchscreen.tap(420, 100);
    await expect.poll(async () => (await readState(page)).paused).toBe(false);
  });
});
