import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const arcadeCatalog = JSON.parse(readFileSync(new URL('./scripts/arcade-games.json',import.meta.url),'utf8')) as Record<string,string>;
const snake = JSON.parse(readFileSync(new URL('./src/games/snake/game.json',import.meta.url),'utf8')) as {version:string};
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({command}) => ({
  build: { manifest:true, rolldownOptions: { onLog(level, log, handler) {
    if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level,log);
  } } },
  plugins: [
    {
      name:'arcvex-arcade-releases',
      resolveId(id) { if (id === 'virtual:arcade-releases') return 'virtual:arcade-releases'; },
      load(id) {
        if (id !== 'virtual:arcade-releases') return;
        const offline = command === 'build' ? readFileSync('.arcade-build/manifests.json','utf8') : '{}';
        const builds: Record<string, unknown> = {};
        for (const [key,title] of Object.entries(arcadeCatalog)) {
          const dir = '/game-builds/' + key + '/1.0.0/';
          const filename = title.replace(/[^A-Za-z0-9]+/g,'-') + '.exe';
          const manifest = 'public' + dir + 'windows-x64.json';
          const binary = 'public' + dir + filename;
          if (!existsSync(manifest) || !existsSync(binary)) continue;
          const build = JSON.parse(readFileSync(manifest,'utf8'));
          const bytes = readFileSync(binary);
          if (build.url !== dir + filename || build.bytes !== bytes.length ||
            build.sha256 !== createHash('sha256').update(bytes).digest('hex')) throw new Error('Invalid executable manifest for ' + key);
          builds[key] = build;
        }
        return 'export default ' + offline + '; export const windowsBuilds = ' + JSON.stringify(builds);
      },
    },
    tailwindcss(),
    {
      name:'arcvex-snake-release',
      resolveId(id) { if (id === 'virtual:snake-offline') return '\0' + id; },
      load(id) {
        if (id !== '\0virtual:snake-offline') return;
        const offline = command === 'build' ? readFileSync('.snake-build/manifest.json','utf8') : 'undefined';
        const directory = `/game-builds/snake/${snake.version}/`;
        const manifest = 'public' + directory + 'windows-x64.json';
        const binary = 'public' + directory + 'Snake-Evolution.exe';
        let windows = 'undefined';
        if (existsSync(manifest) && existsSync(binary)) {
          const build = JSON.parse(readFileSync(manifest,'utf8'));
          const bytes = readFileSync(binary);
          if (build.url !== directory + 'Snake-Evolution.exe' ||
            build.bytes !== bytes.length || build.sha256 !== createHash('sha256').update(bytes).digest('hex')) {
            throw new Error('The published Snake Evolution executable does not match its manifest.');
          }
          windows = JSON.stringify(build);
        }
        return `export default ${offline}; export const windowsBuild = ${windows};`;
      },
    },
    {
      name: 'arcvex-dev-csp',
      apply: 'serve',
      transformIndexHtml(html) {
        return html.replace("connect-src 'self';", "connect-src 'self' ws: wss:;");
      },
    },
  ],
}));
