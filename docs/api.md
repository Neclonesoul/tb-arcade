# API

Base path: `/api/v1`. JSON errors use `{ "error": { "code", "message" } }`; stack traces and SQL details are never returned.

| Method | Route                        | Purpose                                          |
| ------ | ---------------------------- | ------------------------------------------------ |
| GET    | `/bootstrap`                 | Server UTC, daily, weekly and release metadata   |
| GET    | `/challenge/today`           | Current official daily challenge                 |
| GET    | `/challenge/week`            | Current Arcade Six challenge                     |
| POST   | `/player`                    | Idempotently register a local anonymous identity |
| PATCH  | `/player`                    | Change the authenticated optional alias          |
| POST   | `/scores`                    | Validate and submit a daily/weekly ranked result |
| GET    | `/leaderboards/:game`        | Bounded all-time game results                    |
| GET    | `/leaderboards/:game/daily`  | Current daily result and player rank             |
| GET    | `/leaderboards/:game/weekly` | Current weekly per-game result                   |
| GET    | `/player/:publicId`          | Public alias/ID card fields                      |
| GET    | `/releases`                  | Latest stable release record                     |
| GET    | `/status`                    | Lightweight service status                       |

Authenticated requests send `X-Player-Id` and `X-Player-Credential` over HTTPS. D1 stores only the SHA-256 credential hash. Requests are same-origin in production.

The score envelope contains `runId`, `game`, `mode`, integer `score`, `durationMs`, `seed`, `challengeId`, `gameVersion`, `rulesVersion`, `createdAt` and `expiresAt`. The server regenerates the current challenge from UTC and rejects wrong seeds, versions, modes, expired challenges, impossible limits and excessive submission rates. This is proportional defence, not a claim of perfect browser anti-cheat.

Leaderboard responses contain bounded ranked `entries`, explicit `worldBest`, authenticated `playerRank`/`playerScore`, and `total`. D1 selects one coherent best run per player and scopes every board by game, mode, game version, rules version and, for daily/weekly boards, challenge ID. An empty board returns `worldBest: null`; transport or D1 failure returns the standard service error instead.
