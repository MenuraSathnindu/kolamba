# Kolamba

Kolamba is a browser-based open-world game set in a fictionalised Colombo, Sri Lanka. It is a pnpm monorepo in TypeScript, rendered with three.js on WebGPU with a WebGL 2 fallback. It is at an early stage: a player capsule on a flat plane, with no physics, vehicles or gameplay yet.

## Folder map

- `apps/client` – Vite game client: rendering, page, debug overlay, browser tests in `e2e/`
- `packages/engine/src` – everything that runs without a renderer. It never imports three.js.
  - `loop/` – fixed 60 Hz simulation steps, interpolated rendering, pause, time scale
  - `ecs/` – world, queries, system phases, `Transform` and `Renderable`
  - `input/` – actions, bindings, and the keyboard, mouse, gamepad and touch sources
  - `player/` – player movement and the orbit camera angles
- `packages/shared` – shared types and constants
- `tools/osm`, `tools/assets` – map data and asset pipeline tools (empty)
- `art-source` – source art, tracked by Git LFS
- `docs/decisions` – architecture decision records
- `docs/deploy.md` – Cloudflare Workers hosting, previews and the GitHub ruleset
- `docs/later.md` – work put off on purpose, grouped by when it is due

`packages/*` export their TypeScript source directly, so they have no build step. Import them as `@kolamba/engine` and `@kolamba/shared`.

## Stack

- TypeScript (strict), Vite, pnpm workspaces
- three.js through `three/webgpu`, with shaders in TSL. Do not import from plain `three`.
- Our own small ECS. Its public API and the reasons for it are in `docs/decisions/0002-ecs.md`; update that file when the API changes.
- Later, not installed yet: Rapier physics in a Web Worker, React HUD, Colyseus multiplayer

TypeScript is held on 6.0.x because typescript-eslint does not support 7 yet. The reasons for the stack are in `docs/decisions/0001-tech-stack.md`.

## Commands

- `pnpm dev` – dev server at http://localhost:5173
- `pnpm build` – production build
- `pnpm test` – unit tests (Vitest)
- `pnpm test:e2e` – browser tests (Playwright). They print the active renderer backend, and can run while `pnpm dev` is open.
- `pnpm lint` – ESLint
- `pnpm typecheck` – type check every package
- `pnpm format` – Prettier

## CI and hosting

- `.github/workflows/ci.yml` runs two jobs, `checks` and `e2e`. The ruleset on `main` requires them by name.
- Cloudflare Workers builds and deploys each push, configured by `wrangler.jsonc`. Production headers are in `apps/client/public/_headers`; keep them in step with `vite.config.ts`.
- Only files with a content hash in their name go in `/assets/`, because browsers cache them for a year.

## Debugging

- F3 toggles the debug overlay.
- `?debug=1` opens the overlay and adds the read-only `window.__kolamba`, which the browser tests use.
- `?debug=1&timescale=0.25` runs the game in slow motion.

## Rules

- Strict types. No `any`.
- No allocations inside the per-frame loop: no new objects, arrays, closures or strings.
- Actions, not keys: game code asks `input.isPressed('Accelerate')` and never checks for a key, button or device. New controls go in `input/actions.ts` and `input/bindings.ts`.
- Read input in fixed systems only. It is sampled once per simulation step.
- Simulation goes in `fixed` systems and visuals in `render` systems. Systems run in the order they are added.
- Component data lives in typed arrays, indexed with `entityIndex(entity)`.
- Physics runs only in the worker.
- Game rules go in `packages/`, rendering in `apps/client`.
- Keep PRs small and focused.
- Write or update tests with every feature.
- Never commit generated assets, or files over 5 MB outside LFS.

## Performance budget

- 60 fps on a laptop with integrated graphics
- 25 MB or less for the first download
- 400 draw calls or fewer
