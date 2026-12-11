# Snake Evolution

Snake Evolution is a classic 18 × 18 grid game and the first playable title in ARCVEX. Collect cyan-board energy pickups to grow. Each pickup adds 10 points. Hitting a wall or an occupied body cell ends the round. Filling the board wins it. Easy, Medium and Hard use fixed steps of 170, 125 and 88 ms.

## Controls

- Use arrow keys or WASD on a keyboard. Space pauses and resumes. Escape pauses an active round.
- Swipe on the board or use the directional controls on a touchscreen. Pause and Restart work by touch or click.
- Sound on and Sound off control the original synthesized effects. Sound starts after user interaction. The first launch uses the platform audio preference.
- Use the game toolbar to exit or enter fullscreen on supported browsers. The board adapts to portrait and landscape.

The game saves your highest score, difficulty, and sound setting. A new launch starts with a fresh board. ARCVEX tracks active playtime and reports scores to its leaderboard. The standalone edition stores its own profile in browser storage.

## Implementation

`src/games/snake/model.ts` implements movement, turn buffering, collision detection, scoring and food generation without a rendering engine. Phaser draws the board, interpolates movement and renders a short pickup effect. The SDK adapter owns input, audio, profile checkpoints and resource cleanup. The integrated and standalone entry points use the same module. The existing original Snake Evolution concept art remains the catalog cover. [Phaser 3.90 release](https://phaser.io/news/2025/05/phaser-v390-released)

## Build and offline play

```sh
npm ci
npm run build
npm run preview
```

In the production preview on localhost, open Snake Evolution and use **Install for offline**. The service worker keeps the two verified runtime files in a separate game cache. The main shell can open without downloading Phaser. **Remove offline game** removes the runtime cache while preserving saved scores and preferences.

```sh
npm run build:snake
```

Serve `dist-snake/` on a local web server, or use it as the web root in a desktop or Android wrapper. The standalone entry uses relative asset URLs and requires a web server or wrapper that supports JavaScript modules.

The game details page offers the standalone Windows x64 executable with its file size and SHA-256. It requires the Microsoft Edge WebView2 Runtime. The Windows release is unsigned.

See the [packaging guide](../BUILD-AND-PACKAGING.md) for native build requirements and the [testing report](../TESTING-REPORT.md) for verified behavior.
