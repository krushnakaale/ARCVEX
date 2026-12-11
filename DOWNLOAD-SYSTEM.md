# Download system

Release registration lives in `src/games/registry.ts`. Each build declares its platform, architecture, file format, version, size, date, SHA-256, requirements, release notes and availability. Published files must live under `/game-builds/<id>/<version>/`. Offline assets must live under `/game-assets/<id>/<version>/`. File names and URLs are validated on registration. Release versions use numeric major, minor and patch components.

The download dialog sorts compatible OS builds first and keeps all published alternatives visible. Small web ZIP packages use a cancellable app-managed transfer, validate the exact byte count and hash, then hand the verified file to the browser. Native packages and web packages over 64 MiB use browser-managed downloads with a displayed checksum. Their history records the handoff. The browser or operating system owns completion, installation and future native updates.

## Offline installations

An active service worker, Cache Storage, Web Locks, and Web Crypto are required. Each installation checks the reported quota, fetches one asset at a time, validates size and SHA-256, and stores the file in the version-specific cache. A completion record is written only after all files verify. Until that record exists, the service worker bypasses the staged cache. Retry removes abandoned or incomplete caches. ARCVEX checks that all declared cache entries still exist when it discovers installed versions.

Updates stage and verify the new version before removing older cache versions. The old version remains cached if the update fails. A new app catalog may already target the newer version, so an older installation may require an online update before it can launch in that catalog. Offline installs and updates require explicit user actions. Browser storage can be evicted and estimated quota may vary by device. The Downloads page reports declared assets in installed versions, excluding browser-managed downloads and platform-shell files.

Manual checks compare installed releases against the manifests in the currently loaded app catalog. New catalog versions arrive with normal ARCVEX deployment and service worker updates. Publish package URLs and asset URLs as immutable paths, and serve real assets directly ahead of SPA rewrites. Use an attachment response for native packages. No native package runs automatically.
