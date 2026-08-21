# D1 database

`migrations/001_players_scores.sql` creates anonymous players, idempotent score rows and rank/player indexes. `002_challenges_releases.sql` records frozen daily/weekly definitions and release metadata. Apply migrations in order; never edit the production schema manually.

```sh
npx wrangler d1 create tb-arcade
npm run db:migrate:remote
```

The Wrangler config binds the database name as `DB`. If Cloudflare returns a database UUID, retain it in the generated binding configuration for that account.

Scores support `valid` and `invalid` status. Minimal moderation is a parameterised D1 update to mark a suspicious row invalid, followed by recording the run ID and reason in the operator incident log. Do not delete the player or score unless legally required.

Back up before destructive schema changes:

```sh
npx wrangler d1 export tb-arcade --remote --output tb-arcade-backup.sql
```
