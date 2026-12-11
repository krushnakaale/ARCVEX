# Game integration guide

1. Add the stable game ID, title, artwork and catalog metadata in `src/games.ts`. Artwork uses 320 × 200, 640 × 400 and 1536 × 960 WebP variants.
2. Implement `GameModule` from `src/games/sdk.ts` and register the version and lazy loader under that ID in `src/games/registry.ts`. Add a capability predicate when the game requires specific browser features. Declare supported platforms, controls, requirements, achievements, and an optional save schema and preferred fullscreen orientation.
3. Mount inside the supplied element. Honor the abort signal during initialization. Implement start, pause, resume, restart, exit and disposal. Clean up timers, listeners, workers, audio and graphics resources. Report module-owned errors through `host.fail`.
4. Call `host.loading(0…1)` when startup progress is measurable. Use `host.setDirty(true)` when unsaved progress changes. Implement optional `snapshot()` for a checkpoint on pause, on an explicit exit attempt, and every 15 seconds during active play. Games can also call `host.save` at their own milestones. Saves must be JSON-compatible. Use a save schema that accepts older snapshots or a module migration path.
5. Report finite scores and registered achievement IDs through the host. Active session time excludes time paused. Capability flags are hints. Gamepad support indicates the API is available and the game should listen for controllers that connect during the session.
6. Add validated packages or an offline asset manifest only after publishing the corresponding files. Runtime and offline manifest versions must match. Test all modules and assets with the network disabled.
7. For independent distribution, reuse the module with a standalone host adapter. See the [build and packaging guide](BUILD-AND-PACKAGING.md).

Use engine-neutral inputs in the adapter. Phaser and Three.js can be imported by the game's module without entering the ARCVEX shell bundle.

## Working example

Snake Evolution uses a Phaser canvas, a pure grid model, and a versioned SDK adapter in `src/games/snake/`. Its standalone entry uses the same module. For games with their own start and pause UI, the session can set `managesPlayback` and call `host.playing` as active play starts or stops. The host then tracks actual playtime around those events.

`npm run build` prepares the versioned Snake runtime and publishes its generated size and SHA-256 manifest through the existing release registry. Profile checkpoints use IndexedDB in ARCVEX and localStorage in the independent edition. [Snake Evolution](docs/SNAKE-EVOLUTION.md)
