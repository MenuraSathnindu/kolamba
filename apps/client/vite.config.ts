import { defineConfig } from 'vite';

// Make the page cross-origin isolated, which SharedArrayBuffer needs. The production host has to
// send these too.
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig(({ mode }) => ({
  // Vite allows one dev server per cache folder. With their own, the browser tests can run while
  // `pnpm dev` is open.
  cacheDir: mode === 'e2e' ? 'node_modules/.vite-e2e' : 'node_modules/.vite',
  server: { port: 5173, headers },
  preview: { headers },
  build: { target: 'es2023' },
}));
