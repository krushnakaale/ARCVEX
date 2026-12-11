<div align="center">

# ARCVEX

### ENTER. PLAY. REPEAT.

**A modern cross-platform gaming platform**

![Version](https://img.shields.io/badge/Version-1.0.0--rc.1-22D3EE?style=for-the-badge&labelColor=090D12)
![Status](https://img.shields.io/badge/Status-Release_Candidate-F59E0B?style=for-the-badge&labelColor=090D12)
![Games](https://img.shields.io/badge/Games-8_Playable-22D3EE?style=for-the-badge&labelColor=090D12)

### TECH STACK

![React](https://img.shields.io/badge/React-090D12?style=for-the-badge&logo=react&logoColor=22D3EE)
![TypeScript](https://img.shields.io/badge/TypeScript-090D12?style=for-the-badge&logo=typescript&logoColor=22D3EE)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-090D12?style=for-the-badge&logo=tailwindcss&logoColor=22D3EE)
![Vite](https://img.shields.io/badge/Vite-090D12?style=for-the-badge&logo=vite&logoColor=22D3EE)
![PWA](https://img.shields.io/badge/PWA-090D12?style=for-the-badge&logo=pwa&logoColor=22D3EE)
![IndexedDB](https://img.shields.io/badge/IndexedDB-090D12?style=for-the-badge&logoColor=22D3EE)

### TARGET PLATFORMS

![Web](https://img.shields.io/badge/Web-090D12?style=for-the-badge&logo=googlechrome&logoColor=22D3EE)
![Windows x64](https://img.shields.io/badge/Windows-x64-090D12?style=for-the-badge&logo=windows&logoColor=22D3EE)
![Android Planned](https://img.shields.io/badge/Android-Planned-090D12?style=for-the-badge&logo=android&logoColor=22D3EE)
![Offline Support](https://img.shields.io/badge/Offline-Browser_Support-090D12?style=for-the-badge&logoColor=22D3EE)

### REPOSITORY ACTIVITY

![GitHub Stars](https://img.shields.io/github/stars/krushnakaale/ARCVEX?style=for-the-badge&logo=github&color=22D3EE&labelColor=090D12)
![GitHub Forks](https://img.shields.io/github/forks/krushnakaale/ARCVEX?style=for-the-badge&color=22D3EE&labelColor=090D12)
![Open Issues](https://img.shields.io/github/issues/krushnakaale/ARCVEX?style=for-the-badge&color=22D3EE&labelColor=090D12)
![Last Commit](https://img.shields.io/github/last-commit/krushnakaale/ARCVEX?style=for-the-badge&color=22D3EE&labelColor=090D12)
![Repo Size](https://img.shields.io/github/repo-size/krushnakaale/ARCVEX?style=for-the-badge&color=22D3EE&labelColor=090D12)
![Language Count](https://img.shields.io/github/languages/count/krushnakaale/ARCVEX?style=for-the-badge&color=22D3EE&labelColor=090D12)

---

**Developed by Krushna Kale**

[![GitHub](https://img.shields.io/badge/GitHub-090D12?style=for-the-badge&logo=github&logoColor=22D3EE)](https://github.com/krushnakaale)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-090D12?style=for-the-badge&logo=linkedin&logoColor=22D3EE)](https://www.linkedin.com/in/krushnakaale/)
[![Instagram](https://img.shields.io/badge/Instagram-090D12?style=for-the-badge&logo=instagram&logoColor=22D3EE)](https://www.instagram.com/krushnakaale/)
[![Portfolio](https://img.shields.io/badge/Portfolio-090D12?style=for-the-badge&logo=vercel&logoColor=22D3EE)](https://krushnakaale.vercel.app)

</div>

---

## About ARCVEX

ARCVEX is a modern cross-platform gaming platform featuring 2D and 3D games, instant browser gameplay, standalone game downloads, offline support, and a premium responsive gaming experience.

> **Local release candidate**. All eight games are playable in the browser. Android APK validation is pending.

The platform is designed around a responsive game library, a browser game launcher, and an extensible game integration system. Features and native distributions are released incrementally, with functionality prioritized over quantity.

## Run locally

Install Node.js 24 LTS or newer and run:

```sh
npm ci
npm run dev
```

On Windows, `start-arcvex.bat` also starts the development server. Use the production build to try offline installation.

```sh
npm run build
npm run preview
```

Open a game from the library and select **Install for offline** while connected. Saved profiles are scoped to the browser origin. Use the same origin when returning to your saved games.

### Build and verify

```sh
npm run build:games
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run build
npm run test:e2e
```

The independent builds land in `dist-snake/` and `dist-games/`. Local Windows downloads require the verified binaries to be present alongside their manifests. See the [build guide](BUILD-GUIDE.md), [game catalog and screenshots](GAME-CATALOG.md), [test results](TESTING-REPORT.md), and [release checklist](RELEASE-CHECKLIST.md). The original local setup notes are preserved in [README-local-backup.md](README-local-backup.md).

Maze Escape 3D and Infinite Runner 3D provide Auto, Low, Medium, High and Ultra render quality before a round starts. Auto lowers the resolution and scene detail if frame timing falls behind. Existing 1.0.0 and 1.0.1 offline installations remain usable alongside the updated runtime releases.

## Game music

Open **Settings > Game audio** to enable music, choose a style, and set separate music and effects levels. Each browser game has four original instrumental tracks. Arcade, EDM, Phonk, Ambient, Cinematic, and Bollywood-inspired Party use different arrangements of each game's tracks. Music starts with gameplay and playback controls are on the game screen.

The music is synthesized from the compositions in `src/music/tracks.ts` and distributed under the project's MIT license. It uses no film recordings, sampled songs, or streaming providers. Music works offline when the app and game are installed, and it requires Web Audio support. Older offline versions can play the soundtrack and require an update for adjustable effects volume. Existing standalone downloads retain their game audio.

Images in `public/previews` are captures of ARCVEX browser gameplay. The catalog also uses original concept artwork, identified on the game banners. See [asset credits](docs/ASSET-CREDITS.md) and [audio licenses](docs/AUDIO-CREDITS.md).

## About the Developer

### Krushna Kale

**Computer Science & Engineering Student | Technology Enthusiast | Creator of ARCVEX**

I'm Krushna Kale, a Computer Science and Engineering student passionate about programming, artificial intelligence, game development, and building innovative digital experiences.

I created ARCVEX with a vision to bring multiple games together into a unified, accessible, and cross-platform gaming ecosystem. The project focuses on responsive design, seamless gameplay, offline accessibility, and performance-driven development.

My goal is to transform creative ideas into practical digital solutions while continuously exploring modern technologies and improving my technical skills.

### Areas of Interest

- Full-Stack Web Development
- Artificial Intelligence & Machine Learning
- Game Development
- Python Programming
- Cybersecurity
- Software Architecture & Automation

### Connect With Me

- GitHub: [https://github.com/krushnakaale](https://github.com/krushnakaale)
- LinkedIn: [https://linkedin.com/in/krushnakaale](https://linkedin.com/in/krushnakaale)
- Instagram: [https://instagram.com/krushnakaale](https://instagram.com/krushnakaale)
- Portfolio: [https://krushnakaale.vercel.app](https://krushnakaale.vercel.app)

**Build with curiosity. Create with purpose. Evolve with technology.**
