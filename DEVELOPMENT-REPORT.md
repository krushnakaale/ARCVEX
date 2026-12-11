# Development report

## Gameplay and presentation upgrade

All eight games have individual visual or gameplay upgrades in browser runtime 1.0.2. Each was built and exercised before moving to the next. ARCVEX kept its existing routed shell, six themes, SDK lifecycle, player store and offline namespace. Existing installed versions 1.0.0 and 1.0.1 can still launch offline and keep their saves.

The launcher and game details use WebP captures taken during browser gameplay. Featured gameplay on Home uses the same assets. The soundtrack presets are six local arrangements of the existing 32 original compositions. Music and game effects retain independent controls and stored preferences.

The [game catalog](GAME-CATALOG.md) lists per-game changes and screenshots. See the [asset credits](docs/ASSET-CREDITS.md), [native and deployment instructions](BUILD-GUIDE.md), and [test results](TESTING-REPORT.md).

## 1.0.0-rc.1

The eight catalog entries now launch playable games. Snake retains its Phaser implementation. The seven new games share lifecycle, controls, audio, and persistence through the ARCVEX SDK. Chess uses chess.js and an offline worker. Maze and Runner use Three.js with a reduced render resolution option.

Runtime bundles remain separate from the PWA shell. The standalone web builds use the same game modules, and the local Windows releases wrap those builds in WebView2. The [game catalog](GAME-CATALOG.md) lists gameplay captures, routes, and controls. Android and physical-device verification remain pending.

## Original platform and artwork

The starter was a single React component with page state, modal game details, eight placeholders, and three localStorage keys. The upgrade introduces addressable routes, a responsive application shell, versioned local storage, a lazy game host, and production offline caching. Legacy IDs and player data remain compatible.

Eight original concept illustrations were generated with the built-in image tool and encoded as two WebP sizes in [public/artwork](public/artwork). Each prompt used landscape key art, cinematic digital illustration, strong silhouettes, and no text, logos, interface graphics, or watermarks.

| Title | Artwork prompt subject |
| --- | --- |
| Galaxy Defender | Silver starfighter, violet nebula, and lavender planet |
| Turbo Racing | Unbranded orange sports car on a wet highway at dusk |
| Maze Escape 3D | Blue brutalist labyrinth with light spilling into a passage |
| Snake Evolution | Emerald mechanical serpent in a dark jungle ruin |
| AI Tic Tac Toe | Cyan and amber geometric X and O tokens |
| Tetris Reloaded | Red and orange abstract floating interlocking blocks |
| Chess Intelligence | Ivory knight and black king in warm light |
| Infinite Runner 3D | Silhouetted rooftop runner against a magenta skyline |

This artwork was originally prepared before the game integrations. The current [game catalog](GAME-CATALOG.md) tracks the playable versions, controls, and gameplay captures.
