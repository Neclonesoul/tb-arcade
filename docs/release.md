# Release v1.0.0

## Checklist

- Update the single product version in `package.json` (`src/config.ts` imports it).
- Run `npm ci` followed by `npm run qa`.
- Inspect `dist/` for all six game routes, manifest, icons, social image and generated service worker.
- Search output for localhost, CDN and `workers.dev` references.
- Complete the manual mobile and offline journey in `qa.md`.
- Commit, push and verify the Cloudflare production build.
- Attach `games.tysonbarnes.co.uk` and verify HTTPS/canonical metadata.
- Tag only the verified commit.

```sh
git tag -a v1.0.0 -m "TB-ARCADE v1.0.0"
git push origin v1.0.0
```

## Rollback

Redeploy the last known-good Git commit in Cloudflare. Its hashed assets and service-worker cache name remain immutable. A returning online client receives that release through the ordinary update path.
