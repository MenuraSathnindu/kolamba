# Kolamba

Kolamba is an open-world game that runs in the browser, set in a fictionalised Colombo, Sri Lanka. The goal is a dense, explorable city that opens from a link, with nothing to install, and runs smoothly on an ordinary laptop. The project is at the scaffold stage: it renders one test scene and has no game features yet.

## Setup

You need:

- Node.js 22.13 or newer
- pnpm, at the version in `packageManager` in `package.json`
- [Git LFS](https://git-lfs.com), for source art

```sh
git lfs install
pnpm install
pnpm --filter @kolamba/client exec playwright install chromium
pnpm dev
```

Then open http://localhost:5173.

## Scripts

Run these from the repo root.

| Script           | What it does                             |
| ---------------- | ---------------------------------------- |
| `pnpm dev`       | Start the client dev server              |
| `pnpm build`     | Build the client into `apps/client/dist` |
| `pnpm test`      | Run the unit tests (Vitest)              |
| `pnpm test:e2e`  | Run the browser smoke test (Playwright)  |
| `pnpm lint`      | Check the code with ESLint               |
| `pnpm typecheck` | Check types in every package             |
| `pnpm format`    | Format every file with Prettier          |

The smoke test saves its screenshot under `apps/client/test-results/`.

## Known limitations

Headless browser tests may run on the WebGL 2 fallback, so a passing smoke test does not prove that WebGPU works. Check WebGPU manually in a real browser: run `pnpm dev` and look at the label in the top-left corner, which names the active backend. The smoke test also prints the backend it used.

## Licence

The code is under the [MIT License](LICENSE).

The MIT License does not cover the game's art, audio, story or the Kolamba name. Those are all rights reserved, © 2026 Menura Sathnindu Gunasiri.
