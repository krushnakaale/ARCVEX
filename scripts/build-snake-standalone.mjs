import { copyFile } from 'node:fs/promises';
import { build } from 'vite';

await build({
  configFile:false,root:'standalone/snake',base:'./',publicDir:false,
  build:{outDir:'../../dist-snake',emptyOutDir:true},
});

await copyFile('node_modules/phaser/LICENSE.md','dist-snake/PHASER-LICENSE.md');
