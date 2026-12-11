# Build and packaging

Use ArcVex as the platform application name. Future platform release files are named `ArcVex.exe` and `ArcVex.apk`. Individual standalone games use their own package names.

A game release starts with one implementation of the Game SDK and two thin entry points. ARCVEX lazy-loads the integrated entry. The stand-alone entry supplies its own `GameHost` to `mountStandalone` in `src/games/standalone.ts`, mounts its own screen and uses its own save adapter. Host interfaces are engine-independent.

1. Build the stand-alone web app using relative asset paths and test it without the ARCVEX UI. For a web ZIP, archive that complete output and stage it under `public/game-builds/<id>/<version>/`.
2. For Windows, configure a Tauri wrapper in the game's separate project with the standalone web output as frontend distribution. Build and sign the actual executable or installer for its target architecture before staging it. [Tauri Windows packaging](https://v2.tauri.app/distribute/windows-installer/)
3. For Android, configure Capacitor's web output, synchronize the Android project, then generate and sign the release APK with the Android toolchain. Verify the result on an Android device before staging it. [Capacitor Android documentation](https://capacitorjs.com/docs/android)
4. For offline browser play, publish the integrated ESM entry and its entire dependency graph, including game assets, under `public/game-assets/<id>/<version>/`. Use relative imports within that directory. Register a dynamic import of the immutable URL with `/* @vite-ignore */` so the game code stays outside the core application precache.
5. Generate a manifest from the staged artifacts, register it in `src/games/registry.ts`, run the production build, and test browser, offline and native paths independently.

## Run the manifest helper

```sh
node scripts/release-manifest.mjs build path/to/build-metadata.json
node scripts/release-manifest.mjs offline path/to/offline-metadata.json
```

Build metadata contains `gameId`, `version`, `platform`, `architecture`, `format`, `releaseDate`, `url`, `requirements`, `releaseNotes` and `availability`. Offline metadata contains `gameId`, `version` and `releaseNotes`. The helper reads staged files, computes their byte counts and SHA-256, validates the result, and prints JSON. It does not build, sign or execute packages.

The platform repository supplies the host interfaces and packaging helper. Each game project supplies its own engine, native wrapper, signing configuration and binaries.

## Snake Evolution standalone and native targets

Run `npm run build:snake` to produce a runnable web edition at `dist-snake/`. The standalone page and its assets work under a wrapper or HTTP origin. Use `dist-snake/` as the wrapper's frontend distribution or web directory.

- Windows x64 ships as the portable `Snake-Evolution.exe`. The provided Win32 host embeds the standalone build and serves it to the installed Microsoft Edge WebView2 Runtime. Build it with `powershell -NoProfile -File scripts/build-snake-windows.ps1 -WebViewSdk <extracted-sdk>` from a Windows machine with the Visual Studio C++ x64 build tools. This release used Microsoft WebView2 SDK 1.0.4370.26. The local unsigned file was tested in WebView2 and is published with its file size and SHA-256. [Microsoft WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26)
- Android target `Snake-Evolution.apk`. Use the standalone web output in a Capacitor Android wrapper, then build and sign the APK with the Android toolchain. Java 27 was present. The Android SDK, Android tools and Gradle were unavailable. Configure a JDK supported by the selected Gradle and Android plugin, plus a signing key, before publishing a release. [Capacitor Android documentation](https://capacitorjs.com/docs/android)

The Snake release registry exposes browser gameplay, verified offline assets, and the Windows x64 package. Regenerate the Windows manifest with the release helper after validating a new build. Publish a different version when replacing released files.
