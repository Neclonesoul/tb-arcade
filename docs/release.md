# Release v2.0.0

## Release candidate

Set `package.json` to `2.0.0-rc.1`, run `npm ci && npm run qa`, inspect measured output, apply D1 migrations to staging and complete `docs/qa.md`. Deploy RC without adding unrelated features. Fix regressions with tests; use `rc.2` only if another candidate is required.

## Stable checkpoint

1. Change only the release version and changelog/release record from RC to `2.0.0`.
2. Run `npm run qa` from a clean dependency install.
3. Verify `git status` is clean and record `git log --oneline -1`.
4. Apply remote D1 migrations, deploy that exact commit and complete connected/offline smoke tests.
5. Tag only the verified commit.

```sh
git tag -a v2.0.0 -m "TB-ARCADE v2.0.0"
git push origin v2.0.0
```

Rollback by redeploying the last known-good tagged Worker/static commit. D1 migrations in v2 are additive; do not reverse them during a static rollback. Patch releases are limited to defects, compatibility, security, operations and documentation.
