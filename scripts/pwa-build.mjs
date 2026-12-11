import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL(`../${process.argv[2] ?? 'dist'}/`, import.meta.url);
const snake = JSON.parse(await readFile('.snake-build/manifest.json','utf8'));
const snakeDir = new URL(`game-assets/snake/${snake.version}/`,root);
await mkdir(snakeDir,{recursive:true});
for (const {url} of snake.assets) {
  const name = url.split('/').at(-1);
  await copyFile('.snake-build/' + name,new URL(name,snakeDir));
}
const arcade = Object.values(JSON.parse(await readFile('.arcade-build/manifests.json','utf8')));
for (const game of arcade) {
  const directory = new URL('game-assets/' + game.gameId + '/' + game.version + '/',root);
  await mkdir(directory,{recursive:true});
  await copyFile('.arcade-build/' + game.gameId + '/runtime.js',new URL('runtime.js',directory));
}
const manifest = JSON.parse(await readFile(new URL('.vite/manifest.json',root),'utf8'));
const entry = manifest['index.html'];
const catalog = manifest['src/routes/catalog.tsx'];
if (entry && catalog) {
  const known = new Set([entry.file,...(entry.imports ?? []).map(key => manifest[key].file)]);
  const preloads = new Set();
  function preload(item) {
    if (!item || known.has(item.file) || preloads.has(item.file)) return;
    preloads.add(item.file);
    for (const key of item.imports ?? []) preload(manifest[key]);
  }
  preload(catalog);
  const index = new URL('index.html',root);
  const html = await readFile(index,'utf8');
  const links = [...preloads].map(file => '<link rel="modulepreload" href="/' + file + '">').join('\n  ');
  await writeFile(index,html.replace('</head>',links + '\n</head>'));
}
const paths = (await readdir(root,{recursive:true,withFileTypes:true})).filter(entry => entry.isFile() && entry.name !== 'sw.js');
const { relative, join, sep } = await import('node:path');
const { fileURLToPath } = await import('node:url');
const files = paths.map(entry => relative(fileURLToPath(root),join(entry.parentPath,entry.name)).split(sep).join('/')).filter(file => !file.startsWith('.vite/') && !file.startsWith('game-assets/') && !file.startsWith('game-builds/')).sort();
const hash = createHash('sha256').update(await readFile(new URL(import.meta.url)));
for (const file of files) hash.update(file).update(await readFile(new URL(file,root)));
const cache = 'arcvex-' + hash.digest('hex').slice(0,16);
await writeFile(new URL('sw.js',root),`
const CACHE = ${JSON.stringify(cache)};
const ASSETS = ${JSON.stringify(files.map(file => '/' + file))};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(store => store.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => /^(?:arcvex|gameverse)-[a-f0-9]{16}$/.test(key) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('message', event => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting());
  if (event.data === 'claim') event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/game-builds/')) return;
  const [,, game, version, asset] = url.pathname.split('/');
  if (url.pathname.startsWith('/game-assets/')) {
    if (!game || !version || !asset || asset === '.installed' || url.search) return;
    event.respondWith((async () => {
      // Existing game caches retain their original namespace.
      const name = 'gameverse-offline:' + game + ':' + version;
      if ((await caches.keys()).includes(name)) {
        const store = await caches.open(name);
        if (await store.match('/game-assets/' + game + '/' + version + '/.installed')) {
          const response = await store.match(event.request);
          if (response) return response;
        }
      }
      return fetch(event.request);
    })());
    return;
  }
  if (event.request.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(store => store.match('/index.html')).then(shell => shell || fetch(event.request)).catch(() => caches.match('/offline.html')));
  } else if (ASSETS.includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(store => store.match(url.pathname)).then(asset => asset || fetch(event.request)));
  }
});
`);
console.log(`Offline cache ${cache}: ${files.length} files`);
