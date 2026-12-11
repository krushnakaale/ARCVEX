# Game catalog

Use the local production preview to install for offline play. The route links assume the preview is running on port 4180.

| Game | Local play | Keyboard and touch | Standalone | Screenshots |
| --- | --- | --- | --- | --- |
| Snake Evolution | [Open](http://localhost:4180/games/snake) | WASD or arrows, Space to pause, swipe or direction buttons | `dist-snake/` | [Desktop](docs/screenshots/snake-desktop.png) / [Mobile](docs/screenshots/snake-mobile.png) |
| AI Tic Tac Toe | [Open](http://localhost:4180/games/tictactoe) | Arrow keys and Enter, or tap a square | `dist-games/tictactoe/` | [Desktop](docs/screenshots/tictactoe-desktop.png) / [Mobile](docs/screenshots/tictactoe-mobile.png) |
| Tetris Reloaded | [Open](http://localhost:4180/games/tetris) | Arrows to shift and rotate, Space to drop, C to hold, plus touch buttons | `dist-games/tetris/` | [Desktop](docs/screenshots/tetris-desktop.png) / [Mobile](docs/screenshots/tetris-mobile.png) |
| Turbo Racing | [Open](http://localhost:4180/games/racing) | Left and Right or A and D to steer, Down to brake, plus touch steering and braking | `dist-games/racing/` | [Desktop](docs/screenshots/racing-desktop.png) / [Mobile](docs/screenshots/racing-mobile.png) |
| Galaxy Defender | [Open](http://localhost:4180/games/galaxy) | Left and Right, Space to fire, or drag and tap | `dist-games/galaxy/` | [Desktop](docs/screenshots/galaxy-desktop.png) / [Mobile](docs/screenshots/galaxy-mobile.png) |
| Maze Escape 3D | [Open](http://localhost:4180/games/maze) | WASD movement, arrows or mouse drag to look, plus a touch joystick | `dist-games/maze/` | [Desktop](docs/screenshots/maze-desktop.png) / [Mobile](docs/screenshots/maze-mobile.png) |
| Chess Intelligence | [Open](http://localhost:4180/games/chess) | Arrow keys and Enter, or tap to select and move | `dist-games/chess/` | [Desktop](docs/screenshots/chess-desktop.png) / [Mobile](docs/screenshots/chess-mobile.png) |
| Infinite Runner 3D | [Open](http://localhost:4180/games/runner) | Arrows or WASD for lanes, Space to jump, Down to slide, plus swipes or touch buttons | `dist-games/runner/` | [Desktop](docs/screenshots/runner-desktop.png) / [Mobile](docs/screenshots/runner-mobile.png) |

Maze Escape 3D and Infinite Runner 3D require WebGL 2. Auto starts at Medium on compact or touch-first displays and High on wider displays, then reduces render quality if frame timing falls behind. Low renders at 320 × 200 and caps rendering at 30 FPS. Every game has a gameplay preview on its details page and in the launcher. [Desktop launcher](docs/screenshots/launcher-desktop.png) / [Mobile launcher](docs/screenshots/launcher-mobile.png)

The browser and standalone versions contain the upgrades below. Windows download versions are listed separately in the [build guide](BUILD-GUIDE.md).

| Game | Upgrades in browser runtime 1.0.2 |
| --- | --- |
| Snake Evolution | Three difficulty-specific arenas, shadows and highlights, score-based acceleration |
| AI Tic Tac Toe | Tactile board, mark placement and round feedback |
| Tetris Reloaded | Beveled blocks, interpolated falls, and clearer line effects |
| Turbo Racing | Sunset scenery, gradual acceleration, braking, and synthesized engine sound |
| Galaxy Defender | Layered starfield, revised ships, and varied enemy patterns |
| Maze Escape 3D | Textured corridors, adaptive rendering, environmental sound, and footsteps |
| Chess Intelligence | Ivory and dark piece styling, material-inspired board, and animated moves |
| Infinite Runner 3D | Animated runner, instanced scenery, camera follow, and adaptive rendering |
