# Local release checklist

- [x] Implement all eight games and preserve the existing Snake release.
- [x] Preserve six themes, player profiles, offline storage and the download flow.
- [x] Produce independent web builds for all eight games.
- [x] Capture desktop and mobile browser screenshots for all eight games.
- [x] Validate local Windows x64 builds in WebView2 and verify artifact checksums.
- [ ] Validate the refreshed Windows 1.0.2 candidates in WebView2 before updating download manifests.
- [x] Pass TypeScript, ESLint, Vitest, and the Playwright release-candidate suite.
- [ ] Build and verify Android APKs on an emulator. Android SDK and build tools are unavailable in the current workspace.
- [ ] Verify performance and input on representative physical Android hardware.
- [ ] Decide Windows signing and final distribution policy.
- [ ] Obtain owner approval for the first public release.

Review the [testing report](TESTING-REPORT.md) and [build guide](BUILD-GUIDE.md) before release. Keep local binaries and toolchains out of the Git index. When approved, attach versioned, verified Windows and Android artifacts to the release and stage site downloads from those files. Keep the current remote unchanged during local preparation.
