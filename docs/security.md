# Security

The Worker accepts only a small explicit route set, uses parameter binding for every D1 value, normalises aliases and returns stable errors. Identity uses cryptographically random opaque values; D1 stores only a SHA-256 credential hash. Same-origin deployment avoids permissive CORS.

Score writes require identity headers, a unique run ID and current deterministic challenge values. Limits combine identity-based recent-write count, schema bounds, server UTC, game/mode compatibility, score ceilings, duration and plausible rates. IP addresses are not used as permanent identity or the sole rate limit.

Static headers enforce `nosniff`, no referrer, no camera/microphone/geolocation/payment, frame denial and a self-only CSP with no runtime CDN. Secrets and API keys do not belong in the repository. Cloudflare credentials remain deployment-environment secrets.

The browser remains modifiable, so the project does not claim perfect anti-cheat. Suspicious scores can be marked `invalid`; leaderboards query only `valid` rows.
