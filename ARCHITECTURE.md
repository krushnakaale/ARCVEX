# Architecture

The Vite entry initializes the Zustand player store and renders React Router. The responsive layout owns navigation, appearance and PWA controls. Catalog, player, settings, downloads, and gameplay views load as separate route chunks. Tailwind supplies reset and utility styles, and CSS custom properties supply the six theme palettes.

| Location | Responsibility |
| --- | --- |
| `src/layout.tsx` | Responsive shell, search, menus, notifications |
| `src/routes/` | Catalog, details, profile, settings, Downloads, immersive game stage |
| `src/games.ts` and `src/games/registry.ts` | Stable catalog IDs, runtime/version, availability, capabilities, and release metadata |
| `src/games/runtime.ts` and `src/games/sdk.ts` | Engine-neutral host, lazy loading, lifecycle, checkpoints, tracking and cleanup |
| `src/distribution/` | Manifest, transfer state, checked downloads, installed caches, update UI |
| `src/storage.ts` | IndexedDB, versioned Zod schemas, legacy migration and player state |
| `src/pwa.ts` and `scripts/pwa-build.mjs` | PWA installation and updates, shell precache and game asset routing |

The immersive routes sit outside the navigation layout. A launch from game details retains the history entry and captures its scroll position. The runtime guards exits with unsaved progress, receives save checkpoints, and reports its highest score and playtime when a session closes. The standalone adapter uses the same engine-neutral module contract.

The player database holds a single player record. First launch migrates valid legacy localStorage values. A read-write transaction applies changes to the latest record so independent edits across tabs survive. A failed database write leaves the in-memory record exportable. The distribution manager uses an active transfer journal per tab plus local terminal history. Offline data lives in versioned game caches, with successful installations discovered from their completion records and assets.

The service worker precaches the platform shell, route chunks and catalog artwork. It excludes versioned game assets and release packages from the shell precache. Same-origin game asset requests use committed game caches where available. The production page sets a same-origin Content Security Policy and permits inline styles for animations. Development adds WebSocket connections for Vite.

## Rebrand compatibility

ARCVEX 0.3.1 keeps the existing IndexedDB database `gameverse`, the `gv-*` import keys, `gameverse-transfer-history`, and the game cache and lock namespaces `gameverse-offline:` and `gameverse-build:`. The PWA ID, scope and worker URL stay stable. The worker installs a new `arcvex-<hash>` shell cache and removes existing hashed shell caches on activation while retaining installed game caches. The app must stay on the same origin to retain browser data automatically.
