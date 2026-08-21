# Deployment

## Cloudflare Git deployment

1. Create D1 database `tb-arcade` and apply `migrations/`.
2. Import the GitHub repository in Cloudflare Workers & Pages; production branch is `main`.
3. Use build command `npm ci && npm run qa`.
4. Do not add another framework build step or change the asset directory from `./dist`.
5. Bind D1 as `DB` if the Git integration does not import the Wrangler binding automatically.
6. Attach `games.tysonbarnes.co.uk` as the custom domain. The parent zone is already Cloudflare-managed.

`wrangler.jsonc` supplies `main`, D1 migrations and an `ASSETS` binding for the completed static output. Worker-first routing is limited to `/api/*` and `/challenge/*`; static game requests do not execute backend logic.

## Direct deployment

On a Wrangler-supported Node environment:

```sh
npm ci
npm run qa
npx wrangler login
npm run db:migrate:remote
npm run deploy
```

Termux remains the editing/test/build environment. If Android ARM64 cannot run Wrangler’s native `workerd`, push to GitHub and let Cloudflare run the same build.

## Verification

Check `/`, six game routes, daily dated rewrite, `/weekly/`, `/player/`, `/manifest.webmanifest`, `/sw.js`, `/api/v1/status` and a full create-player → challenge → score → leaderboard workflow. Confirm canonical URLs use `https://games.tysonbarnes.co.uk` and no `workers.dev`, localhost or CDN reference exists in `dist`.
