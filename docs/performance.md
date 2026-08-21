# Performance audit

Measured from the production build on 21 August 2026. Values below are build output, not Lighthouse estimates.

- Complete static `dist/`: 354,860 bytes across 47 files.
- Precached files: 45; the two excluded files are the service worker itself and Cloudflare's `_headers` configuration.
- Largest asset: `og/tb-arcade-og.png`, 84,861 bytes.
- Largest JavaScript chunk: shared Svelte template runtime, 25.73 kB raw / 10.15 kB gzip.
- Shared game shell: 13.37 kB raw / 5.08 kB gzip.
- Individual game chunks: 2.53–3.29 kB raw / 1.12–1.46 kB gzip.
- Main generated CSS bundle: 8.90 kB raw / 1.97 kB gzip.
- Launcher HTML references launcher/settings/PWA islands and no game module chunk; game logic is dynamically loaded only on game routes.
- Production source maps are disabled.

Reproduce the size audit after `npm run build`:

```sh
du -ah dist | sort -h | tail -20
find dist -type f -printf '%s %p\n' | sort -n | tail
rg -o '/_astro/[A-Za-z0-9._-]+' dist/index.html | sort -u
```

Run Lighthouse from desktop Chrome against the deployed HTTPS origin for installability, offline and main-thread measurements. Do not use a Termux-only Lighthouse result as a cross-device performance claim.
