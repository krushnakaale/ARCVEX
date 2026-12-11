# Build guide

## Browser platform

Use Node.js 24 LTS or newer.

```sh
npm ci
npm run build
npm run preview
```

Serve `dist/` from HTTPS in deployment. Keep the app at the domain root or configure all asset URLs and routing for the target mount point. Use SPA navigation fallback for app pages and preserve direct asset routes. Game files under `game-assets/` are installed on demand and excluded from the shell precache.

## Standalone web

```sh
npm run build:games
```

Serve the desired folder on a local HTTP server. Snake is in `dist-snake/`. The other games are in `dist-games/<id>/`. Each build contains its own runtime and styles. The standalone games use their own origin-scoped progress keys. See [GAME-CATALOG.md](GAME-CATALOG.md) for IDs and controls.

## Windows x64

The Win32 wrapper builds with Visual Studio C++ Build Tools, Windows SDK, and the Microsoft WebView2 SDK. The executable embeds the standalone web files and requires Microsoft Edge WebView2 Runtime on the target system. The current builds are unsigned.

```powershell
powershell -NoProfile -File scripts/build-snake-windows.ps1 -GameId tictactoe -WebViewSdk .snake-native/webview2
powershell -NoProfile -File scripts/check-windows.ps1 -GameId tictactoe
node scripts/publish-windows-local.mjs tictactoe
npm run build
```

Use the actual game ID for each game. The packaging script defaults to Snake if a game ID is omitted. For Snake, use the existing release-manifest helper after validating a replacement. New arcade game builds stage in `.snake-native/<id>/`. The local publishing script places the validated executable and SHA-256 manifest under `public/game-builds/<id>/1.0.0/`. The platform only exposes a matching file and manifest. Executables and SDK caches are ignored by Git, so a fresh checkout needs valid packages staged locally to enable Windows downloads.

## Android

The workstation had Java 27 but lacked Android SDK and Build Tools, Gradle, ADB, and a test emulator. Android outputs remain pending.

1. Install Android Studio, then install a target Android SDK platform, Build Tools, Platform Tools, and a compatible emulator system image through SDK Manager.
2. Install the JDK supported by the chosen Android Gradle Plugin and set up an Android wrapper per game using its standalone output as the web root. Use the wrapper's pinned Gradle distribution.
3. Build an APK, install it with ADB on the emulator, and verify start, controls, save and reload, exit, offline behavior, and rotation. Use the release signing workflow for distributable artifacts.
4. Stage the validated APK with its version, platform, byte count, and SHA-256 manifest. Connect the registry entry only after the artifact and tests are available.

See [Android Studio setup](https://developer.android.com/studio/install), [Capacitor Android](https://capacitorjs.com/docs/android), and [WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26).
