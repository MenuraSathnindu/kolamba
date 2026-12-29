# Kolamba

Kolamba is a browser-based open-world game set in a fictionalised Colombo, Sri Lanka. It is a pnpm monorepo in TypeScript, rendered with three.js on WebGPU with a WebGL 2 fallback. It is at the scaffold stage: one test scene, no game features yet.

## Folder map

- `apps/client` – Vite game client: rendering, page, browser tests in `e2e/`
- `packages/engine` – game loop, ECS and input (placeholder for now)
- `packages/shared` – shared types and constants
- `tools/osm`, `tools/assets` – map data and asset pipeline tools (empty)
- `art-source` – source art, tracked by Git LFS
- `docs/decisions` – architecture decision records

`packages/*` export their TypeScript source directly, so they have no build step. Import them as `@kolamba/engine` and `@kolamba/shared`.

## Stack

- TypeScript (strict), Vite, pnpm workspaces
- three.js through `three/webgpu`, with shaders in TSL. Do not import from plain `three`.
- ECS architecture
- Later, not installed yet: Rapier physics in a Web Worker, React HUD, Colyseus multiplayer

TypeScript is held on 6.0.x because typescript-eslint does not support 7 yet. The reasons for the stack are in `docs/decisions/0001-tech-stack.md`.

## Commands

- `pnpm dev` – dev server at http://localhost:5173
- `pnpm build` – production build
- `pnpm test` – unit tests (Vitest)
- `pnpm test:e2e` – browser smoke test (Playwright). It prints the active renderer backend.
- `pnpm lint` – ESLint
- `pnpm typecheck` – type check every package
- `pnpm format` – Prettier

## Rules

- Strict types. No `any`.
- No allocations inside the per-frame loop: no new objects, arrays, closures or strings.
- Physics runs only in the worker.
- Game rules go in `packages/`, rendering in `apps/client`.
- Keep PRs small and focused.
- Write or update tests with every feature.
- Never commit generated assets, or files over 5 MB outside LFS.

## Performance budget

- 60 fps on a laptop with integrated graphics
- 25 MB or less for the first download
- 400 draw calls or fewer
