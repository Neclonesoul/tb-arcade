# Native packaging preparation

The PWA is the v2 production target. `/downloads/` exposes only the real Web/PWA option.

For Android, a future Capacitor wrapper can use `dist/`, application ID `uk.co.tysonbarnes.tbarcade`, portrait orientation and the existing web lifecycle. Build and signing belong in GitHub Actions or an Android SDK environment, not the normal Termux path. The wrapper must preserve schema migration, offline assets, pause, safe areas and Web Audio unlock.

Windows/Linux may later use Tauri in a dedicated release workflow. Rust is intentionally absent from the base repository and Termux workflow. Example future artifacts such as `TB-ARCADE-v2.1.0.apk`, `TB-ARCADE-windows-x64.zip` and `TB-ARCADE-linux-x86_64.AppImage` are names only; v2.0.0 claims no native binaries.

When binaries exist, tagged Actions must produce `SHA256SUMS.txt` and attach checksums with the artifacts.
