# Testing report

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
