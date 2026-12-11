# Testing report

## Gameplay and presentation upgrade

- TypeScript, ESLint, and the production and standalone web builds passed. Vitest passed 27 tests. Playwright passed 40 Chromium scenarios, covering all eight games under all six themes, mobile landscape and portrait layouts, keyboard and touch input, scoring and saves, game lifecycle, offline installation, and SDK integration.
- The first full run exposed a service-worker control race after quick navigation. The active worker now claims the new page on request. The targeted offline music case passed five repeats, then passed in the full suite. The music suite rendered all six arrangements and checked preference persistence, natural track advancement, separate effects volume, and a single active music voice.
- A separate Chromium run completed a deterministic Maze Escape round offline with a 3.6 second result and verified the saved completion after reopening the game. The desktop and mobile launcher captures verify that the preview and controls appear while the actual runtime request is pending.
- Microsoft Edge 158 passed Snake Evolution installation, offline launch, touch start, scoring, and exit at an emulated 740 × 390 viewport.
- The Vercel fallback pattern was checked locally against navigation, game files, and PWA paths. A live Vercel deployment, Safari, and physical mobile devices remain unverified.

### Performance

Lighthouse on the local production homepage measured Performance **97**, Accessibility **100**, Best Practices **96**, and SEO **100**, with a **2.115 s** LCP and **0** CLS. This was a mobile-profile lab run. The production entry measured 160.14 kB gzip and Vite reported its chunk size warning.

The table counts actual color-buffer clears over a 1.6 second active-play sample in desktop Chromium with SwiftShader. The heap columns are JavaScript heap after garbage collection. They include imported game modules after exit and exclude GPU memory.

| Game | Quality | Renders/sec | JS heap before play / live / after exit (MiB) |
| --- | --- | ---: | --- |
| Maze Escape 3D | High | 60.2 | 4.46 / 6.28 / 6.54 |
| Maze Escape 3D | Low | 30.0 | 4.48 / 6.22 / 7.02 |
| Infinite Runner 3D | High | 59.9 | 4.44 / 6.54 / 6.52 |
| Infinite Runner 3D | Low | 29.8 | 4.48 / 6.57 / 6.53 |

The benchmark observed no page errors and verified that each game canvas was removed on exit. Physical-device render rates and long-session GPU memory remain unverified.

### Native packages

Eight unsigned Windows x64 1.0.2 candidates compiled with Visual Studio C++ Build Tools and the WebView2 SDK. Their versions, executable sizes, and SHA-256 hashes were checked locally in `.snake-native/candidates/1.0.2/`. WebView2 smoke attempts for the Snake and Tic Tac Toe candidates did not reach the game page. The published Snake 1.0.0 executable also failed to expose its game page on this host during the baseline rerun. The platform still offers the existing verified 1.0.0 downloads. The eight refreshed candidates await native gameplay verification.

Android APK builds and emulator or physical-device tests remain pending. The workstation has Java 27, and the Android SDK, ADB, and Gradle are unavailable.

## Gameplay music

TypeScript, ESLint, the production build, 25 unit tests, and 39 Playwright Chromium tests passed. The focused audio rerun confirmed separate effects muting during music playback, next and previous, shuffle, preference persistence, track rotation on restart and relaunch, switching games, natural track advancement, and silence on exit. The Web Audio tests observed at most one active soundtrack source.

The audio suite verified offline synthesis at a 320 px viewport with Arctic enabled and checked compatibility with a seeded earlier offline game. The existing theme matrix launched all eight games under all six themes. Safari, physical mobile audio, and the existing standalone Windows executables were outside this audio test run.

## 1.0.0-rc.1 local acceptance

- TypeScript, ESLint, the production build, 23 Vitest tests, and 36 Playwright Chromium tests passed.
- All eight independent web builds reached live gameplay in Chromium. Browser verification covered offline launches and game-specific inputs, scoring or progress, and pause and exit. The launch matrix started all eight games under all six themes in a 740 x 390 viewport.
- The original Snake Windows build and the seven new unsigned Windows x64 packages have WebView2 smoke coverage. The new checks exercised Start and Exit and verified persisted settings after reload. Score persistence was checked in Tetris, Racing, Galaxy and Runner. Chess persisted a move, and the previous Snake native check persisted a high score. All eight executable sizes and SHA-256 checksums matched their manifests.
- Browser emulation covered mobile input and layout. Android APK compilation, emulator execution, physical mobile testing, and hardware FPS measurements remain pending. The local host has Java 27 and lacks the Android SDK, ADB and Gradle.
- The captured gameplay images and standalone build paths are in the [game catalog](GAME-CATALOG.md). The [build guide](BUILD-GUIDE.md) lists every Windows executable and checksum manifest.

The production entry bundle measured 159.75 kB gzip. Gzip estimates for selectable runtime files ranged from about 4.8 kB for Tic Tac Toe to 325.2 kB for Snake. Maze and Runner each measured about 145 kB with their local Three.js renderer. Game engines are excluded from the app-shell precache. Vite still reports a production entry chunk size warning.


Two Lighthouse mobile-profile audits of the production home page scored Performance 98 and 97, Accessibility 100, Best Practices 96, and SEO 100. Largest Contentful Paint was 2.269 s and 2.266 s. Cumulative Layout Shift was 0.00063 in both runs. These are localhost lab measurements. The audits still reported a label/name mismatch, unused JavaScript, and image-delivery opportunities.

## 0.4.0 Snake Evolution

TypeScript, ESLint, the main production build, the standalone web build, 13 Vitest tests, and 20 Playwright scenarios passed. Chromium scenarios exercised actual gameplay, keyboard movement and pause, mobile swipe and buttons, portrait and landscape layouts, all six themes, score persistence, restart, repeated launch and disposal, and ARCVEX leaderboard reporting. The model tests cover all four directions, reverse input, growth, food placement, wall and self-collisions, and a full-board win.

The offline test used the production service worker to install Snake after a quota failure and retry, play a complete round and save a score offline, reopen the game offline, and remove the assets without exposing an offline launch action afterward. The test also confirmed that opening game details did not fetch the separately built Phaser runtime.

Screenshots show active rounds after the first pickup. [Desktop](docs/screenshots/snake-desktop.png) ? [Mobile](docs/screenshots/snake-mobile.png)

The actual Windows x64 executable was smoke-tested on the workspace Windows host. Chromium DevTools advanced the embedded WebView2 clock in a hidden test window. The test started an actual round, collected a pickup, confirmed that the high score survived reload, and verified that Exit closed the process. The published executable is unsigned and carries the exact hash of the tested file. Playwright downloaded the published package and matched its byte count and SHA-256 to the release manifest.

Mobile checks used Chromium emulation, including real browser touch-event dispatch. Physical devices, hardware frame rates, and APK execution were outside the executed tests. The ARCVEX application entry retains Vite's existing chunk size warning. Phaser is excluded from that entry and from the application shell precache.


## 0.3.1 ARCVEX rebrand

- TypeScript, ESLint, the production build, 7 Vitest tests and 13 Playwright Chromium scenarios passed.
- Logo variants rendered with all six themes. Desktop and mobile screenshots show the updated brand. Responsive checks covered the existing 13 viewport widths and mobile landscape.
- A same-origin rebrand test seeded existing player data, a browser transfer, an old shell cache and an offline game cache. It verified profile, favorites, theme, reduced motion, saved progress, transfer history, offline asset access, and shell-cache replacement.
- The production manifest and offline page displayed ARCVEX. The existing launcher, downloads and PWA offline tests also ran with the new branding.
- Vite retained its entry chunk size warning. The native standalone packages and browser-managed PWA install prompt were outside the executed test matrix.


## 0.3.0 distribution upgrade

- Strict TypeScript, ESLint, production build, and 7 Vitest tests passed.
- The 12 Playwright Chromium scenarios passed. The legacy suite exercised six themes and the production app at all 13 requested widths plus mobile landscape.
- The isolated fixture covered platform recommendations, the mobile download sheet, unsupported runtime behavior, immersive play and error recovery, unsaved-exit confirmation and scroll restoration, automatic session history, offline installation and removal, storage quota failure preserving the prior installed version, and retry of interrupted transfers.
- Production checks confirmed Coming Soon titles have no launch or package actions and the shell still works offline.
- The manifest helper produced matching byte and SHA-256 metadata for the fixture's actual offline test file.

### Lighthouse comparison

The two final Lighthouse mobile lab runs used the production home page on localhost with the browser suite idle. Results varied across runs.

| Metric | 0.2.0 baseline | 0.3.0 runs | Target |
| --- | ---: | ---: | ---: |
| Performance | 99 | 95 and 98 | ?90 |
| Accessibility | 100 | 100 and 100 | ?95 |
| Best Practices | 96 | 96 and 96 | ?95 |
| SEO | 100 | 100 and 100 | ?95 |
| Largest Contentful Paint | 2.27 s | 2.55 s and 2.23 s | <2.5 s |
| Cumulative Layout Shift | 0 | 0 and 0 | <0.1 |

A concurrent audit during Playwright recorded Performance 76 with high total blocking time. The idle runs met the performance score target, while one was slightly above the LCP target. The production entry chunk is approximately 506 kB minified (160 kB gzip), above Vite's 500 kB warning threshold. Game engines and game asset packages are kept outside that chunk.

Native signing, installer execution, real game engines, physical devices, and cross-browser offline support remain unverified. Browser-managed transfers are recorded as handoffs.

## 0.2.0 baseline

Verification used Node.js 26.15.0 and Playwright Chromium on Windows. Application checks used the production Vite preview; Playwright viewport sizes are CSS pixels.

## Checks passed

- Type checking, lint, and production build.
- Vitest: 2 tests. Playwright Chromium: 7 tests in 28.6 seconds.
- Windows launcher smoke test: started Vite and loaded the home route in Chromium.

## Automated coverage

- Strict TypeScript compilation and production build.
- ESLint for application and test sources.
- Vitest for legacy migration and malformed profile validation.
- Playwright for all ten main routes, all eight game details, the hero carousel, search, category dimensions and difficulty filtering, list mode, favorite and profile persistence, backup import and export, settings reset, and offline recovery.
- The six theme selections were checked on the settings route, including System following the browser's light preference. The theme stylesheet is shared across all routes.
- Home, library, settings, and a game details route were checked for horizontal overflow at 320, 360, 375, 390, 414, 480, 768, 1024, 1280, 1440, 1920, and 2560 pixels. Mobile landscape navigation was checked at 740 × 390.
- Legacy validation also ran in a real browser, where a second tab saved a favorite without overwriting the first tab?s username change.
- Offline verification opened an unvisited details route and loaded its artwork, then opened Settings while disconnected.

## Screenshots

- [Home on desktop, 1440 × 1000](docs/screenshots/home-desktop.png)
- [Home on mobile, 390 × 844](docs/screenshots/home-mobile.png)

## Lighthouse

A Lighthouse 13.8 mobile lab run used the production home page on localhost with default simulated throttling.

| Metric | Measured | Target |
| --- | ---: | ---: |
| Performance | 99 | ≥90 |
| Accessibility | 100 | ≥95 |
| Best Practices | 96 | ≥95 |
| SEO | 100 | ≥95 |
| Largest Contentful Paint | 2.27 s | <2.5 s |
| Cumulative Layout Shift | 0 | <0.1 |

The result describes one lab run and does not establish field performance or complete accessibility conformance. The audit still reported minor issues including a visible label and accessible name mismatch, unused JavaScript, and browser inspector findings.

Reproduce with the production build running at `http://localhost:4180`:

```sh
npm run preview -- --port 4180
node scripts/audit-performance.mjs
```

## Verification limits

The suite uses Chromium with emulated viewport sizes. Physical Android devices, Safari, Firefox, the installed standalone window, and the service worker update prompt were outside the executed browser matrix. The future game host has no registered gameplay modules in this release.
