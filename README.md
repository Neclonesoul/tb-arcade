# TB–ARCADE

Six microgames for dead time. One deterministic challenge every day.

TB–ARCADE v2 is a portrait-first, offline-first browser arcade for `games.tysonbarnes.co.uk`. Six Canvas 2D games remain fully local and instantly playable; connected daily and weekly challenges add anonymous global ranking without an account, ads, tracking or a gameplay dependency on the backend.

## Games and v2 modes

| No. | Game      | Classic                 | Advanced                              |
| --- | --------- | ----------------------- | ------------------------------------- |
| 01  | VOID DROP | Endless descent         | DAILY DESCENT — fixed 60-second world |
| 02  | REACTOR   | Precision stabilisation | MELTDOWN — simultaneous system health |
| 03  | SIGNAL    | Growing memory sequence | BURST — rapid 90-second decoding      |
| 04  | STACK//01 | Endless overlap tower   | PRECISION — exactly 25 blocks         |
| 05  | LANE/90   | Endless road            | TIME TRIAL — fixed seeded route       |
| 06  | ORBIT     | Maintain the safe band  | RENDEZVOUS — intersect three targets  |

All modes support touch, keyboard equivalents, pause on backgrounding, instant retry, persistent local history, synthesised sound, optional haptics and reduced effects.

## Stack

- Astro static output and Svelte islands
- strict TypeScript and Canvas 2D
- deterministic injected random generation
- versioned local state with v1 migration
- Cloudflare Worker, D1 and static Assets binding
- generated offline service worker
- npm, Vitest and Wrangler

## Develop and verify

```sh
npm ci
npm run dev
npm run qa
```

`npm run qa` performs strict Astro/Svelte checking, unit and integration tests, a clean production build, service-worker generation and an output audit. Deployable static output is always `dist/`.

For local D1 migrations on a Wrangler-supported platform:

```sh
npm run db:migrate:local
```

## Cloudflare

`wrangler.jsonc` binds the already-generated `./dist` directory as `ASSETS`, runs the Worker first only for `/api/*` and stable `/challenge/*` routes, and binds D1 as `DB`. It never performs a second Astro build.

Git-connected build command:

```text
npm ci && npm run qa
```

Direct deployment after the one-time D1 setup:

```sh
npm run db:migrate:remote
npm run deploy
```

See [deployment](docs/deployment.md), [Termux](docs/termux.md), [API](docs/api.md), [QA](docs/qa.md), [security](docs/security.md) and [release](docs/release.md).

The production QR asset for cards, stickers and print is [`public/qr-games-tysonbarnes.svg`](public/qr-games-tysonbarnes.svg). It encodes only `https://games.tysonbarnes.co.uk` at high error correction.

## Structure

```text
src/components/       Arcade, game-shell, profile, settings and PWA islands
src/games/            Six classic engines plus six bounded advanced modes
src/lib/game/         Runtime, input, timing, maths, RNG and feedback boundary
src/lib/v2/           Pure challenge, ranking, validation, identity and progression core
src/lib/storage/      Schema-2 local state and v1 migration
worker/               HTTP shell, D1 adapter and connected service layer
migrations/           Recorded D1 schema migrations
public/               Manifest, icons, QR, social image and security headers
tests/                Pure core and in-memory connected integration tests
docs/                 Product, operations, privacy and release handoff
```

## Privacy and offline behaviour

Classic gameplay never calls the network. Local identity, settings, history, achievements, ARC and mastery remain on the device. Ranked submissions contain only the anonymous identity credential, run ID, game/mode, score, duration, seed, challenge ID and compatible versions. Queued results survive offline use and retry idempotently before expiry.

The production service worker precaches the application shell and all six games. API requests are never cached as game assets, and a new worker waits for the launcher’s explicit reload action.

## License

Application source is [MIT licensed](LICENSE). The TB–ARCADE name, brand identity and original art assets are © Tyson Barnes and are not granted as trademarks by the code license.
