# Offline and update behaviour

The build enumerates the final static output and precaches the launcher, all routes, six game chunks, local assets, icons and manifest. API routes are explicitly excluded from service-worker handling. Dated challenge navigation falls back to the cached generic challenge shell; otherwise navigation falls back to the requested cached route and `/offline/`.

Ranked runs completed without connectivity are stored in schema 2 with `queued` status, expiry, attempts and last-attempt time. Reconnection first registers the anonymous identity idempotently, then retries each active run. Accepted, expired and rejected states are terminal; network failures remain queued. Local history is never deleted by submission failure.

A new service worker installs beside the active one. It does not call `skipWaiting()` automatically. The launcher presents UPDATE AVAILABLE / RELOAD, so an active game is never interrupted. LocalStorage is independent of Cache Storage and is not cleared during activation.
