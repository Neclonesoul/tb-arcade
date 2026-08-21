# Deployment

## Cloudflare Git deployment

1. Push the repository to GitHub.
2. In Cloudflare Workers & Pages, import the GitHub repository.
3. Set the production branch to `main`.
4. Set build command to `npm ci && npm run build`.
5. Set build output directory to `dist`.
6. Do not add required environment variables; V1 has none.
7. After the first successful deployment, attach `games.tysonbarnes.co.uk` as a custom domain in the Cloudflare project.

Because the parent zone is already on Cloudflare, the custom-domain workflow creates the required record. Do not create a separate subdomain at the former hosting provider.

## Wrangler deployment

From a platform supported by Wrangler:

```sh
npm ci
npm run qa
npx wrangler login
npm run deploy
```

`wrangler.jsonc` contains only the Worker name, compatibility date and `assets.directory: "./dist"`. It points at the already-built files and does not ask Cloudflare to detect or rebuild Astro.

## Production verification

Check `/`, all six `/games/.../` routes, `/manifest.webmanifest`, `/sw.js`, `/sitemap.xml`, `/robots.txt`, `/404.html` and the social image. Confirm canonical and Open Graph URLs use `https://games.tysonbarnes.co.uk` and that no `workers.dev` URL remains.
