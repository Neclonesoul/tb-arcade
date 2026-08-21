# Architecture

## Delivery model

Astro produces static HTML and hashed assets in `dist/`. The launcher hydrates only three small Svelte islands: local game records, settings and PWA lifecycle UI. It does not import the game runtime. A game route hydrates the shared game shell, which dynamically imports the selected game module; Vite therefore emits each game as a separate chunk.

## Sources of truth

- `src/config.ts`: production URL and product name; it reads the package version.
- `src/games/registry.ts`: game IDs, routes, launcher copy, scoring units and accents.
- `package.json`: the release-version source of truth and dependency versions.
- `src/lib/storage/store.ts`: `tb_arcade:v1` persisted schema.

## Runtime

`GameRuntime` owns the animation frame, DPR-aware canvas transform, logical coordinate system, pointer and keyboard listeners, delta clamping, visibility pause, audio/haptic feedback, run timing and persistence. Games implement the small `GameLogic` contract and receive a `GameHost`; they cannot write storage or operate the page directly.

The logical viewport is 360 units wide with a height derived from the real viewport and clamped from 540 to 760 units. Canvas backing resolution is capped at 2.5 device-pixel-ratio to remain sharp without unbounded GPU memory.

## Failure boundaries

- Missing Canvas 2D produces a human-readable screen.
- Web Audio and vibration failures are ignored.
- Invalid or unavailable local storage falls back to in-memory data.
- A hidden document pauses the run and clamps the next frame delta.
- Service-worker registration failure never blocks online play.

## Future daily and leaderboard work

Seed utilities already accept a date-derived deterministic seed. A future Cloudflare Worker may add `POST /api/score` with `{ game, score, dailySeed, alias, timestamp }`, but it must add validation, rate limiting, replay protection and moderation before public scores are trusted. V1 sends nothing over the network.
