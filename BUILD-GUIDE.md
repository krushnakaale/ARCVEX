# Build guide

## Browser platform

Use Node.js 24 LTS or newer.

```sh
npm ci
npm run build
npm run preview
```

Serve `dist/` from HTTPS in deployment. Keep the app at the domain root or configure all asset URLs and routing for the target mount point. Use SPA navigation fallback for app pages and preserve direct asset routes. Game files under `game-assets/` are installed on demand and excluded from the shell precache.

### Vercel

`vercel.json` runs the full production build and serves `dist/`. Its SPA fallback covers navigation routes while keeping game packages, runtime bundles, images, the PWA manifest, and the service worker on their original URLs. Set Node.js to 24.x in the project settings. On a preview deployment, open a game details URL directly, confirm a missing package returns 404, then install a game and launch it offline. See the [Vercel Vite deployment guide](https://vercel.com/docs/frameworks/frontend/vite).

## Standalone web

```sh
npm run build:games
```

Serve the desired folder on a local HTTP server. Snake is in `dist-snake/`. The other games are in `dist-games/<id>/`. Each build contains its own runtime and styles. The standalone games use their own origin-scoped progress keys. See [GAME-CATALOG.md](GAME-CATALOG.md) for IDs and controls.

## Windows x64

The Win32 wrapper builds with Visual Studio C++ Build Tools, Windows SDK, and the Microsoft WebView2 SDK. The executable embeds the standalone web files and requires Microsoft Edge WebView2 Runtime on the target system. The current builds are unsigned.

```powershell
npm run build:games
powershell -NoProfile -File scripts/build-snake-windows.ps1 -GameId tictactoe -SkipWebBuild -OutputDirectory .snake-native/candidates/1.0.2/tictactoe
powershell -NoProfile -File scripts/check-windows.ps1 -GameId tictactoe -ExecutablePath .snake-native/candidates/1.0.2/tictactoe/AI-Tic-Tac-Toe.exe
```

Use the game ID and executable name for the build being verified. The candidate path keeps new binaries separate from the existing 1.0.0 downloads. The current registry and legacy publishing script serve the 1.0.0 packages. Moving to 1.0.2 requires passing the WebView2 smoke checks and updating the package registry and manifests together. Executables and SDK caches are ignored by Git, so a fresh checkout needs verified packages staged locally to enable Windows downloads.

## Android

The workstation had Java 27 but lacked Android SDK and Build Tools, Gradle, ADB, and a test emulator. Android outputs remain pending.

1. Install Android Studio, then install a target Android SDK platform, Build Tools, Platform Tools, and a compatible emulator system image through SDK Manager.
2. Install the JDK supported by the chosen Android Gradle Plugin and set up an Android wrapper per game using its standalone output as the web root. Use the wrapper's pinned Gradle distribution.
3. Build an APK, install it with ADB on the emulator, and verify start, controls, save and reload, exit, offline behavior, and rotation. Use the release signing workflow for distributable artifacts.
4. Stage the validated APK with its version, platform, byte count, and SHA-256 manifest. Connect the registry entry only after the artifact and tests are available.

See [Android Studio setup](https://developer.android.com/studio/install), [Capacitor Android](https://capacitorjs.com/docs/android), and [WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26).

## Local Windows artifacts

Files are staged under `public/game-builds/<id>/1.0.0/`. The manifests carry the SHA-256 checksums.

| Executable | Bytes | SHA-256 manifest |
| --- | ---: | --- |
| Chess-Intelligence.exe | 291,328 | [Manifest](public/game-builds/chess/1.0.0/windows-x64.json) |
| Galaxy-Defender.exe | 205,312 | [Manifest](public/game-builds/galaxy/1.0.0/windows-x64.json) |
| Maze-Escape-3D.exe | 834,048 | [Manifest](public/game-builds/maze/1.0.0/windows-x64.json) |
| Turbo-Racing.exe | 203,776 | [Manifest](public/game-builds/racing/1.0.0/windows-x64.json) |
| Infinite-Runner-3D.exe | 833,024 | [Manifest](public/game-builds/runner/1.0.0/windows-x64.json) |
| Snake-Evolution.exe | 1,397,760 | [Manifest](public/game-builds/snake/1.0.0/windows-x64.json) |
| Tetris-Reloaded.exe | 204,800 | [Manifest](public/game-builds/tetris/1.0.0/windows-x64.json) |
| AI-Tic-Tac-Toe.exe | 203,776 | [Manifest](public/game-builds/tictactoe/1.0.0/windows-x64.json) |
