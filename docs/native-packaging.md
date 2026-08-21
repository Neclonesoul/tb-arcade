# Future native packaging

The PWA is the V1 production application. Do not add native wrappers to the base dependency tree.

For Android, Capacitor can later wrap the existing `dist/` build, define a single application ID and produce a signed APK/AAB through an Android build environment. For Windows and Linux, Tauri can load the same static assets into a small system-webview shell. Native wrappers must preserve local storage migration, pause lifecycle, sound controls and offline operation.

A later GitHub release may attach files such as `void-drop-v1.1.0.apk`, `void-drop-v1.1.0-windows-x64.zip` or `void-drop-v1.1.0-linux.AppImage`. These names are examples only; no native binaries exist in V1, so the site exposes no dead download actions.
