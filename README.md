# Kolamba

[![CI](https://github.com/MenuraSathnindu/kolamba/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/MenuraSathnindu/kolamba/actions/workflows/ci.yml)

Kolamba is an open-world game that runs in the browser, set in a fictionalised Colombo, Sri Lanka. The goal is a dense, explorable city that opens from a link, with nothing to install, and runs smoothly on an ordinary laptop. The project is at an early stage: you can walk a capsule around a flat plane, and there is no gameplay yet.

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

## Controls

| Action     | Keyboard and mouse                                | Gamepad     | Touch        |
| ---------- | ------------------------------------------------- | ----------- | ------------ |
| Move       | WASD                                              | Left stick  | Joystick     |
| Camera     | Click the game, then move the mouse. Esc lets go. | Right stick | Drag         |
| Pause      | P or Esc                                          | Start       | Pause button |
| Debug info | F3, or open the page with `?debug=1`              |             |              |

The other actions (jump, sprint, interact and driving) are mapped, but do nothing yet.

## Scripts

Run these from the repo root.

| Script           | What it does                             |
| ---------------- | ---------------------------------------- |
| `pnpm dev`       | Start the client dev server              |
| `pnpm build`     | Build the client into `apps/client/dist` |
| `pnpm test`      | Run the unit tests (Vitest)              |
| `pnpm test:e2e`  | Run the browser tests (Playwright)       |
| `pnpm lint`      | Check the code with ESLint               |
| `pnpm typecheck` | Check types in every package             |
| `pnpm format`    | Format every file with Prettier          |

The browser tests save screenshots under `apps/client/test-results/`.

## Hosting

The page has to be cross-origin isolated, so that the physics worker can use `SharedArrayBuffer`. The dev and preview servers already send the headers for this. In production they come from `apps/client/public/_headers`.

The game is hosted on Cloudflare Workers, which builds and deploys each push. [docs/deploy.md](docs/deploy.md) covers the setup, branch previews and requiring CI on `main`.

## Known limitations

Headless browser tests may run on the WebGL 2 fallback, so passing tests do not prove that WebGPU works. Check WebGPU manually in a real browser: run `pnpm dev`, press F3 and look at the Renderer line. The tests also print the backend they used.

## Licence

The code is under the [MIT License](LICENSE).

The MIT License does not cover the game's art, audio, story or the Kolamba name. Those are all rights reserved, © 2026 Menura Sathnindu Gunasiri.
