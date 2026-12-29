import { defineConfig, devices } from '@playwright/test';

// Separate from the normal dev port, so tests can run while `pnpm dev` is open.
const PORT = 5174;
const baseURL = `http://localhost:${String(PORT)}`;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env['CI']),
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm exec vite --mode e2e --port ${String(PORT)} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
