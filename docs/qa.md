# QA

## Automated gate

```sh
npm run qa
```

Coverage includes v1 migration, corrupt/failed storage, identity and alias constraints, deterministic RNG, challenge rotation/UTC rollover, weekly normalisation, ranking, impossible score rejection, wrong seed/version, duplicate run handling, achievements, ARC/mastery, launch rules, queue expiry/retry and in-memory connected integration.

## Manual regression matrix

Test fresh v2, representative migrated v1 and corrupt storage on Android Chrome, Samsung Internet, desktop Chromium/Firefox and iOS Safari hardware when available. At 320 px, 360×800 and 430×932: open each classic game, play, lose, instant retry, set best, background/foreground, rotate, mute, reload and confirm persistence. Repeat with reduced effects and keyboard navigation outside Canvas.

Install/cache online, close, disable network and play all six classic games plus advanced practice. Reconnect and verify a queued active score becomes submitted, while an expired score remains local and marked expired. Update the service worker during a queued result and verify identity/history/queue survive.

## Failure injection

| Fault                       | Expected containment                                         |
| --------------------------- | ------------------------------------------------------------ |
| Worker 500 / timeout        | Dashboard shows offline; gameplay and local state remain     |
| D1 unavailable              | API returns stable 503 error; static assets remain available |
| offline during submit       | run stays queued and retry-safe                              |
| duplicate run               | one database row and successful duplicate response           |
| challenge rollover          | old submission expires; never enters new challenge           |
| sleep during ranked run     | game pauses; simulation does not jump                        |
| storage quota/write failure | current session continues in memory                          |
| service-worker update       | waits for launcher reload; local state untouched             |

The final human journey must cover home → classic run → retry → new best → daily run → submission → rank → achievement/ARC → player history → all six weekly games → share → install → offline all-six replay.
