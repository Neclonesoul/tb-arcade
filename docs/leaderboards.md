# Leaderboards

Per-game all-time, current daily and current weekly reads are bounded to 50 entries. Results are ordered by score descending, duration ascending, submission time ascending and public ID for deterministic ties. The response optionally includes the authenticated player’s rank and score plus a real distinct-player total.

D1 indexes cover `(game, status, score, duration)`, `(challenge_id, status, score, duration)` and player history. Personal responses are not shared-cacheable; anonymous bounded boards use short cache windows.

The browser is not authoritative. The server validates schema, current challenge, seed, mode, version, score ceiling, duration, plausible score rate, duplicate run ID and player-based submission rate. A determined attacker can still modify a client; suspicious scores may be soft-invalidated.
