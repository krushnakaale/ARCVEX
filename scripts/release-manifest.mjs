import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { buildSchema, offlineSchema } from '../src/distribution/manifest.ts';

const [mode, metadataPath, publicDirectory = 'public'] = process.argv.slice(2);
if (!['build','offline'].includes(mode) || !metadataPath) {
  throw new Error('Usage: node scripts/release-manifest.mjs <build|offline> <metadata.json> [public-directory]');
}
const metadata = JSON.parse(await readFile(metadataPath,'utf8'));
const root = await realpath(publicDirectory);

async function fileInfo(url) {
  const path = resolve(root,'.' + url);
  const contained = relative(root,await realpath(path));
  const info = await lstat(path);
  if (!contained || contained.startsWith('..') || !info.isFile() || info.isSymbolicLink()) {
    throw new Error(`Expected a regular staged file at ${url}`);
  }
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return {bytes:info.size,sha256:hash.digest('hex')};
}

const placeholder = {bytes:1,sha256:'0'.repeat(64)};
let result;
if (mode === 'build') {
  const candidate = buildSchema.parse({...metadata,...placeholder});
  result = buildSchema.parse({...candidate,...await fileInfo(candidate.url)});
} else {
  const stub = offlineSchema.parse({...metadata,assets:[{url:
    `/game-assets/${metadata.gameId}/${metadata.version}/placeholder`,...placeholder}]});
  const directory = dirname(stub.assets[0].url);
  const entries = await readdir(resolve(root,'.' + directory),{recursive:true,withFileTypes:true});
  if (entries.some(entry => entry.isSymbolicLink())) throw new Error('Offline releases must contain regular files and directories.');
  const paths = entries.filter(entry => entry.isFile()).map(entry =>
    '/' + relative(root,resolve(entry.parentPath,entry.name)).split(sep).join('/')).sort();
  const candidate = offlineSchema.parse({...metadata,assets:paths.map(url => ({url,...placeholder}))});
  result = offlineSchema.parse({...candidate,assets:await Promise.all(candidate.assets.map(async ({url}) => ({url,...await fileInfo(url)})))});
}
console.log(JSON.stringify(result,null,2));
