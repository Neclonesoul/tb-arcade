# TB–ARCADE

Six tiny games. No account. No ads. Built for dead time.

TB–ARCADE is a portrait-first offline browser arcade for `games.tysonbarnes.co.uk`. It contains six complete Canvas 2D microgames behind a fast Astro launcher, with Svelte islands only where live client state is useful.

## Games

| No. | Game | Control |
| --- | --- | --- |
| 01 | VOID DROP | Hold the left or right half; avoid the structure. |
| 02 | REACTOR | Tap an instrument while its indicator is safe. |
| 03 | SIGNAL | Watch and reproduce the transmission. |
| 04 | STACK//01 | Tap to place the moving section. |
| 05 | LANE/90 | Tap left or right to change lane. |
| 06 | ORBIT | Tap to thrust and hold the safe orbital band. |

Every game supports touch, a desktop keyboard equivalent, local personal bests, pause on backgrounding, instant retry, synthesised sound and optional haptics.

## Stack

- Astro static output
- Svelte islands
- strict TypeScript
- HTML5 Canvas 2D
- Web Audio and optional vibration
- versioned local storage
- generated offline service worker
- npm, Vitest and Wrangler

No game engine, backend, account system, analytics script, remote font, CDN or runtime API is required.

## Start

```sh
npm ci
npm run dev
```

Production verification:

```sh
npm run qa
```

That command type-checks the project, runs the automated tests and creates the deployable `dist/` directory. The build step then generates a versioned service worker containing the complete output manifest.

## Deploy

Git-connected Cloudflare builds should use:

```text
Build command: npm ci && npm run build
Output directory: dist
```

Direct deployment from a supported Node environment:

```sh
npm run deploy
```

`wrangler.jsonc` explicitly serves `./dist`, so Wrangler deploys the completed Astro output and does not start a second framework build.

See [Termux](docs/termux.md), [deployment](docs/deployment.md), [QA](docs/qa.md) and [release](docs/release.md) for the full handoff.

## Structure

```text
src/components/       Launcher, game shell, settings and PWA islands
src/games/            Typed registry and six independent game modules
src/lib/game/         Runtime, input, timing, maths, RNG and difficulty
src/lib/storage/      Versioned resilient local data
src/lib/audio/        Original Web Audio feedback
src/pages/            Static application routes
public/               Manifest, icons, social image and web metadata
scripts/              Build-time service-worker generation
tests/                Pure shared-logic tests
docs/                 Operations and architecture notes
```

## Offline behaviour

The production build enumerates and precaches the complete `dist/` output. A new release installs beside the current cache and presents a restrained update action on the launcher; it does not interrupt an active run. Navigation falls back to cached pages and then `/offline/` when necessary.

## License

Application source is released under the [MIT License](LICENSE). The TB–ARCADE name, brand identity and original art assets are © Tyson Barnes and are not granted as trademarks by the code license.
