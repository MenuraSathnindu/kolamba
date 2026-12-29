# 0001: Tech stack

- Status: accepted
- Date: 2026-12-29

## Context

Kolamba is an open-world game that has to open from a link and run at 60 fps on a laptop with integrated graphics. The first download has to stay at 25 MB or less, with 400 draw calls or fewer. The stack should suit a small team and leave room for multiplayer later.

## Decision

In use now:

- **TypeScript, strict.** One language for the client, the engine, the tools and a later server. Held on 6.0.x until typescript-eslint supports TypeScript 7.
- **pnpm workspaces.** Game rules and rendering live in separate packages. Packages export their TypeScript source, so there is no build order to manage.
- **Vite.** Fast dev server, and a static build that any web host can serve.
- **three.js through `three/webgpu`.** `WebGPURenderer` uses WebGPU where the browser has it and falls back to WebGL 2 elsewhere. Shaders are written in TSL, which compiles for both.
- **ECS architecture.** Game state is plain data processed by systems. This suits many similar entities, helps avoid per-frame allocations, and keeps rules testable without a renderer. The library, or our own implementation, is still to be chosen.
- **Vitest and Playwright.** Unit tests for the packages, and a smoke test in a real browser.

Planned, not installed yet:

- **Rapier in a Web Worker.** Physics stays off the main thread, so a slow step does not block rendering.
- **React for the HUD.** Menus and overlays are ordinary UI. React will not drive the 3D scene.
- **Colyseus for multiplayer.** An authoritative server in TypeScript that can share code with the client.

## Alternatives considered

- **Unity or Godot web export.** Mature editors, but the engine runtime takes up part of the download budget before any game content.
- **Babylon.js.** A capable engine with WebGPU support. We chose three.js because it is smaller in scope and leaves the engine structure to us.
- **`WebGLRenderer` only.** More battle-tested, but it would mean porting the shaders to reach WebGPU later.

## Consequences

- `three/webgpu` and TSL change between releases, so three.js is pinned to an exact version and upgraded on purpose.
- There are two graphics backends to test. Headless browsers may only cover WebGL 2, so WebGPU has to be checked by hand.
- With physics in a worker, the game can only talk to it through messages or shared memory.
- We have to build engine features that a full engine would include.
