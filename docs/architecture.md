# Architecture

## Delivery model

Astro prerenders static HTML and hashed assets to `dist/`. The launcher does not import game modules. Each game route hydrates the shared `GameCanvas` shell and dynamically imports only the selected game. `worker/index.ts` runs first for `/api/*` and dated challenge rewrites; every other request is served by the static `ASSETS` binding.

## Pure core and imperative shell

`src/lib/v2/` contains serialisable values and pure transformations for challenge rotation, weekly normalisation, score validation, ranking, achievements, ARC, mastery, aliases, queue transitions and storage normalisation. It performs no D1, HTTP, LocalStorage, DOM, audio or Canvas work. `ArcadeStore`, the browser API client and Worker repository are the effectful edges.

## Sources of truth

- `package.json`: application release version.
- `src/games/registry.ts`: six game identities, metadata and game versions.
- `src/lib/v2/rules.ts`: six advanced modes, limits and rules versions.
- `src/lib/v2/achievements.ts`: bounded achievement definitions.
- `src/lib/v2/progression.ts`: level and mastery thresholds.
- `src/lib/storage/store.ts`: schema 2, migration and persistence boundary.
- `migrations/`: authoritative D1 schema history.

## State model

Local schema 2 stores settings, opaque player identity, per-game records/history, ARC/level, unlocked achievement IDs, daily/weekly completions, per-week scores and queued submissions. Local state is authoritative for the personal experience; remote responses never replace local bests.

Ranked configuration is `game + mode + seed + rulesVersion + gameVersion`. The runtime injects the seed and mode once. Classic mode stays a standalone path; the six engines inspect one bounded mode value only where behaviour differs.

## Failure boundaries

- Worker or D1 outage: static arcade and local state continue.
- Network loss: ranked result remains queued or expires into a visible terminal state.
- LocalStorage failure/corruption: an ephemeral validated state is used.
- duplicate run ID: server returns the existing accepted result.
- background/sleep: runtime pauses and clamps resumed frame delta.
- service-worker update: waits for explicit reload outside active gameplay.
