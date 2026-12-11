import { build } from 'vite';
import { createHash } from 'node:crypto';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const payload = 'ARCVEX browser test fixture.';
const digest = createHash('sha256').update(payload).digest('hex');
await build({
  build:{outDir:'.fixture-dist'},
  plugins:[{
    name:'arcvex-test-fixture',
    enforce:'pre',
    transform(source,id) {
      if (!id.replaceAll('\\','/').endsWith('/src/games/registry.ts')) return;
      const existing = 'const releases: Readonly<Partial<Record<string, GameRelease>>> = {';
      if (!source.includes(existing)) throw new Error('Fixture registry injection did not match.');
      return `import { fixtureRelease } from '../../tests/fixtures/release';\n` + source.replace(existing,
        existing + `galaxy:fixtureRelease(${Buffer.byteLength(payload)},'${digest}'),`);
    },
  }],
});
for (const version of ['0.9.0','1.0.0']) {
  const directory = `.fixture-dist/game-assets/galaxy/${version}`;
  await mkdir(directory,{recursive:true});
  await writeFile(`${directory}/payload.txt`,payload);
}
const standalone = spawnSync(process.execPath,['scripts/build-snake-standalone.mjs'],{stdio:'inherit'});
if (standalone.status !== 0) process.exit(1);
await cp('dist-snake','.fixture-dist/snake-standalone',{recursive:true});
const arcade = spawnSync(process.execPath,['scripts/build-arcade.mjs','--standalone'],{stdio:'inherit'});
if (arcade.status !== 0) process.exit(1);
await cp('dist-games','.fixture-dist/standalone',{recursive:true});
const result = spawnSync(process.execPath,['scripts/pwa-build.mjs','.fixture-dist'],{stdio:'inherit'});
if (result.status !== 0) process.exitCode = 1;
