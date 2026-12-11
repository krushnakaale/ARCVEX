import { build } from 'vite';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const metadata = JSON.parse(await readFile('src/games/snake/game.json','utf8'));
await build({
  configFile:false, publicDir:false, logLevel:'warn',
  build:{
    outDir:'.snake-build',emptyOutDir:true,
    rolldownOptions:{external:['phaser'],output:{paths:{phaser:'./phaser.js'}}},
    lib:{entry:'src/games/snake/module.ts',formats:['es'],fileName:() => 'runtime.js'},
  },
});
const license = await readFile('node_modules/phaser/LICENSE.md','utf8');
const phaser = await readFile('node_modules/phaser/dist/phaser.esm.min.js','utf8');
await writeFile('.snake-build/phaser.js','/*! Phaser 3.90.0\n' + license + '\n*/\n' + phaser);
const assets = await Promise.all(['runtime.js','phaser.js'].map(async filename => {
  const data = await readFile('.snake-build/' + filename);
  return {url:`/game-assets/snake/${metadata.version}/${filename}`,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
}));
await writeFile('.snake-build/manifest.json',JSON.stringify({
  gameId:'snake',version:metadata.version,releaseNotes:metadata.releaseNotes,
  assets,
}));
console.log(`Snake Evolution runtime: ${assets.reduce((sum,item) => sum + item.bytes,0)} bytes`);
