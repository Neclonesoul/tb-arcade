# Termux handoff

Use the current Termux build from F-Droid or GitHub releases; the outdated Play Store build is unsuitable.

## Fresh device

```sh
pkg update
pkg upgrade
pkg install nodejs-lts git
termux-setup-storage
```

Clone and verify:

```sh
mkdir -p ~/projects
cd ~/projects
git clone https://github.com/Neclonesoul/tb-arcade.git
cd tb-arcade
npm ci
npm run qa
```

Local development:

```sh
npm run dev -- --host 0.0.0.0
```

Open the LAN URL Astro prints. Stop the server with `Ctrl+C`.

## Routine publishing

```sh
cd ~/projects/tb-arcade
git pull --rebase
npm ci
npm run qa
git status
git add .
git commit -m "Update TB-ARCADE"
git push
```

The recommended Android deployment is Git-connected Cloudflare: pushing `main` triggers the documented Cloudflare build. Wrangler includes native `workerd` binaries that may be unavailable on Android ARM64. If `npx wrangler deploy` reports an unsupported Android platform, do not patch or emulate it; deploy from Cloudflare's Git build or a supported Linux/macOS/Windows environment.

For the initial release:

```sh
git tag v1.0.0
git push origin v1.0.0
```
