# Changelog

## 2.0.0 — 2026-08-21

- Added deterministic UTC daily challenges and Arcade Six weekly challenges.
- Added anonymous device identity, optional restricted alias, D1-backed score submission and bounded leaderboards.
- Added persistent retry-safe offline score queue with expiry and duplicate handling.
- Added 45 data-only achievements, ARC levels, per-game mastery and last-10 run history.
- Added DAILY DESCENT, MELTDOWN, BURST, PRECISION, TIME TRIAL and RENDEZVOUS modes.
- Added player, achievement, weekly, challenge, downloads and what’s-new routes.
- Repaired authoritative WORLD BEST display, strict leaderboard version boundaries and automatic connected-data recovery.
- Retuned REACTOR / MELTDOWN with a protected one-gauge opening, smooth seeded pressure and performance-gated gauge activation (`reactor/3`).
- Migrated `tb_arcade:v1` data non-destructively into schema 2.
- Preserved the six v1 classic modes and complete offline cache.

## 1.0.0 — 2026-08-21

- Initial production release with six offline-capable microgames.
