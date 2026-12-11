import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const games = JSON.parse(await readFile('scripts/arcade-games.json','utf8'));
const defaultRelease = JSON.parse(await readFile('src/games/arcade-version.json','utf8'));
const manifests = {};
for (const [id,title] of Object.entries(games)) {
  const metadata = `src/games/${id}/game.json`;
  const release = existsSync(metadata) ? JSON.parse(await readFile(metadata,'utf8')) : defaultRelease;
  const source = resolve('src/games',id,'module.ts');
  const standalone = process.argv.includes('--standalone');
  const directory = standalone ? 'dist-games/' + id : '.arcade-build/' + id;
  const entry = '.arcade-build/standalone-' + id + '.ts';
  if (standalone) {
    await mkdir('.arcade-build',{recursive:true});
    await writeFile(entry, `import { module } from '../src/games/${id}/module'; import { mountGame } from '../src/games/arcade/independent'; mountGame(module,${JSON.stringify(id)},${JSON.stringify(title)});`);
  }
  await build({
    configFile:false,publicDir:false,logLevel:'warn',
    build:{
      outDir:directory,emptyOutDir:true,
      lib:{entry:standalone ? entry : source,formats:['es'],fileName:()=>standalone ? 'game.js' : 'runtime.js'},
    },
  });
  if (standalone) {
    const shell = (await readFile('standalone/snake/index.html','utf8'))
      .replaceAll('Snake Evolution',title).replace('../../src/games/snake/standalone-entry.ts','./game.js');
    await writeFile(directory+'/index.html',shell);
  } else {
    const data = await readFile(directory+'/runtime.js');
    const {version} = release;
    manifests[id] = {gameId:id,version,releaseNotes:release.releaseNotes ?? 'Adds independent gameplay effects volume.',
      assets:[{url:`/game-assets/${id}/${version}/runtime.js`,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')}]};
  }
}
if (!process.argv.includes('--standalone')) await writeFile('.arcade-build/manifests.json',JSON.stringify(manifests));
