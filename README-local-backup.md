# ARCVEX

**Enter. Play. Repeat.**

ARCVEX is a local-first gaming library. Snake Evolution is playable, with seven more titles planned. Browse the collection, save favorites, and customize a profile across desktop and mobile layouts. The Downloads page manages verified offline installs and published packages.

## Run locally

Use Node.js 24 LTS or newer and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. On Windows, `start-arcvex.bat` installs missing dependencies and starts the development server.

To preview the installable production app, run:

```sh
npm run build
npm run preview
```

Open the preview on localhost for offline testing. For deployment, serve `dist/` over HTTPS and rewrite application routes to `index.html`. Serve existing asset files directly, and configure `sw.js` and `index.html` for revalidation. The app assumes hosting at the origin root.

## Snake Evolution

Open Snake Evolution from the game library and select **Play now**. Run the production preview to install the game for offline play. Download the Windows x64 standalone executable from the game page, or build the independent web edition into `dist-snake/` with `npm run build:snake`. [Controls and build instructions](docs/SNAKE-EVOLUTION.md)

## Verification

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run build
npm run test:e2e
```

- [Desktop home](docs/screenshots/home-desktop.png)
- [Mobile home](docs/screenshots/home-mobile.png)
- [Testing report](TESTING-REPORT.md)
- [Architecture](ARCHITECTURE.md)
- [Game integration guide](GAME-INTEGRATION-GUIDE.md)
- [Download system](DOWNLOAD-SYSTEM.md)
- [Build and packaging](BUILD-AND-PACKAGING.md)

The repository name for future use is ARCVEX. The native application name is ArcVex, with future package files named `ArcVex.exe` and `ArcVex.apk`. Regenerate the PNG app icons from the SVG sources with `node scripts/build-icons.mjs`.

Player data is stored per browser origin. The ARCVEX rebrand reuses the existing database and storage keys on the same origin. Settings can export and import a profile as JSON. Development and preview use different origins when their ports differ.
