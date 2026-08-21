# Performance audit

Measured from the clean v2.0.0 production build on 21 August 2026. These are build output sizes, not Lighthouse estimates.

- Static `dist/`: 464,409 bytes across 66 files after build-only server modules are removed.
- Precached assets: 64; the excluded files are `sw.js` and Cloudflare `_headers`.
- Largest asset: `og/tb-arcade-og.png`, 84,861 bytes.
- Largest JS chunk: Svelte template runtime, 26.53 kB raw / 10.44 kB gzip.
- Shared game shell: 16.09 kB raw / 6.03 kB gzip.
- Individual game chunks: 2.72–4.48 kB raw / 1.23–1.63 kB gzip.
- Main CSS bundles: 11.20 kB / 2.38 kB gzip and 4.16 kB / 1.25 kB gzip.
- Connected dashboard chunks are lazy islands; no game module is imported by the launcher.
- Production source maps and server `.mjs` files are rejected by the audit.

V1 baseline was 354,860 bytes across 47 files, with 45 precached assets and 13.37 kB raw shared game shell. V2 adds 109,549 bytes total, including the 1.97 kB production QR, while preserving per-game lazy loading.

Reproduce with `npm run qa`, `du -sb dist` and `find dist -type f -printf '%s %p\n' | sort -n | tail`. Run Lighthouse against deployed HTTPS in desktop Chrome; no Lighthouse score is claimed here.
