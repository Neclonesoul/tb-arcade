# Termux handoff

Install current Termux from F-Droid or its GitHub release, not the obsolete Play Store build.

```sh
pkg update
pkg upgrade
pkg install nodejs-lts git
termux-setup-storage
mkdir -p ~/projects
cd ~/projects
git clone https://github.com/Neclonesoul/tb-arcade.git
cd tb-arcade
npm ci
npm run qa
```

Development:

```sh
npm run dev -- --host 0.0.0.0
```

Routine Git workflow:

```sh
git status
git add .
git commit -m "fix: describe the production change"
git push
```

Cloudflare’s Git integration is the recommended Android deployment path. Wrangler bundles native `workerd` binaries which may not support Android ARM64; do not patch or emulate them. Use Termux to edit, test, build web output and push. Run D1 migrations and direct Wrangler deployment in Cloudflare CI, GitHub Actions or a supported Linux/macOS/Windows environment.

Release tagging after remote smoke testing:

```sh
git tag -a v2.0.0 -m "TB-ARCADE v2.0.0"
git push origin v2.0.0
```
