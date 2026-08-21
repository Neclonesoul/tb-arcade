# QA

## Automated gate

```sh
npm run qa
```

This runs strict Astro/Svelte checking, Vitest and a production build. Tests cover versioned storage and fallback behaviour, deterministic seeds, difficulty floors, collision helpers and bounded math.

## Manual acceptance

For each game: start, use touch, lose, retry immediately, set a best, return to the launcher and confirm the card updates after reload. Test mute before and during a run. Background the app during play and require the paused overlay on return. Rotate to landscape and back without losing the run.

Install or cache once while online, close the browser, disable networking, relaunch and play all six games. Re-enable networking, publish a changed service-worker build and confirm the update prompt appears on the launcher without interrupting a game.

## Device matrix

| Target | Required checks |
| --- | --- |
| Android Chrome | Touch latency, install, offline, background/foreground, dynamic browser chrome |
| Samsung Internet | Touch, local scores, sound unlock, standalone launch |
| Desktop Chromium | Mouse, arrows/Space, focus rings, storage, resize |
| Desktop Firefox | Canvas, keyboard, audio fallback, storage |
| iOS Safari | Touch, safe areas, manual Add to Home Screen, audio restrictions; verify on hardware when available |

Also test 360×800 and 430×932 portrait viewports, a narrow 320 px viewport, high DPR, reduced-motion OS preference, blocked local storage and rapid repeated restart. Outside gameplay, every control must be keyboard reachable with a visible focus indication.
