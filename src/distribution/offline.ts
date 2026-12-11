import { compareVersions, offlineSchema, type OfflineManifest } from './manifest';

// Shared with installed games and older service workers.
const prefix = 'gameverse-offline:';
const nameFor = (id: string, version: string) => `${prefix}${id}:${version}`;
const marker = (id: string, version: string) => `/game-assets/${id}/${version}/.installed`;
const sizeOf = (manifest: OfflineManifest) => manifest.assets.reduce((total,asset) => total + asset.bytes,0);
export type InstalledGame = { gameId: string; version: string; bytes: number };

export function supportsOffline() {
  return typeof caches !== 'undefined' && Boolean(crypto.subtle && navigator.locks && navigator.serviceWorker?.controller);
}

export async function checkQuota(required: number, estimate?: () => Promise<StorageEstimate>) {
  const storage = await estimate?.();
  if (storage?.quota !== undefined && storage.usage !== undefined && storage.quota - storage.usage < required) {
    throw new DOMException('There is insufficient storage for this game.','QuotaExceededError');
  }
}

async function readMarker(name: string): Promise<OfflineManifest | undefined> {
  const [,id,version] = name.split(':');
  if (!id || !version) return;
  try {
    const cache = await caches.open(name);
    const response = await cache.match(marker(id,version));
    const parsed = offlineSchema.safeParse(await response?.json());
    if (parsed.success && parsed.data.gameId === id && parsed.data.version === version) return parsed.data;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
}

async function listGameCaches(id?: string) {
  return (await caches.keys()).filter(name => name.startsWith(id ? `${prefix}${id}:` : prefix));
}

async function inspect(id?: string) {
  const installed: InstalledGame[] = [];
  for (const name of await listGameCaches(id)) {
    const manifest = await readMarker(name);
    if (!manifest) continue;
    const cache = await caches.open(name);
    if (!(await Promise.all(manifest.assets.map(asset => cache.match(asset.url)))).every(Boolean)) continue;
    installed.push({gameId:manifest.gameId,version:manifest.version,bytes:sizeOf(manifest)});
  }
  return installed.sort((a,b) => compareVersions(b.version,a.version));
}

export async function installedGames() {
  if (!supportsOffline()) return [];
  const versions = await inspect();
  return versions.filter((version,index) => versions.findIndex(item => item.gameId === version.gameId) === index);
}

export async function verifiedResponse(response: Response, expected: {bytes:number;sha256:string}, signal: AbortSignal, progress: (bytes:number)=>void) {
  if (!response.ok || !response.body || response.redirected) throw new Error('The file could not be retrieved from its registered URL.');
  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    while (true) {
      signal.throwIfAborted();
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > expected.bytes) throw new Error('The file exceeded its registered size.');
      chunks.push(new Uint8Array(value));
      progress(size);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (size !== expected.bytes) throw new Error('The file size did not match its manifest.');
  const blob = new Blob(chunks);
  const digest = await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  if (Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('') !== expected.sha256) {
    throw new Error('The file checksum did not match its manifest.');
  }
  signal.throwIfAborted();
  const headers = new Headers();
  const type = response.headers.get('content-type');
  if (type) headers.set('content-type',type);
  return new Response(blob,{headers});
}

export async function installGame(input: OfflineManifest, signal: AbortSignal, progress: (completed:number,total:number)=>void) {
  const manifest = offlineSchema.parse(input);
  if (!supportsOffline()) throw new Error('Offline installation needs an active ARCVEX service worker and browser storage.');
  const {gameId,version,assets} = manifest;
  return navigator.locks.request(`gameverse-offline:${gameId}`, {ifAvailable:true}, async lock => {
    signal.throwIfAborted();
    if (!lock) throw new Error('This game is already being modified in another tab.');
    const target = nameFor(gameId,version);
    const previous = await inspect(gameId);
    for (const name of await listGameCaches(gameId)) {
      if (!previous.some(item => name === nameFor(gameId,item.version))) await caches.delete(name);
    }
    if (previous.some(item => compareVersions(item.version,version) >= 0)) return;
    const total = sizeOf(manifest);
    await checkQuota(total,navigator.storage?.estimate?.bind(navigator.storage));
    const cache = await caches.open(target);
    try {
      let completed = 0;
      for (const asset of assets) {
        const response = await fetch(asset.url,{signal,redirect:'error',cache:'no-store'});
        const verified = await verifiedResponse(response,asset,signal,bytes => progress(completed + bytes,total));
        await cache.put(asset.url,verified);
        completed += asset.bytes;
      }
      signal.throwIfAborted();
      await cache.put(marker(gameId,version),new Response(JSON.stringify(manifest)));
    } catch (error) {
      await caches.delete(target);
      throw error;
    }
    await Promise.allSettled(previous.map(item => caches.delete(nameFor(gameId,item.version))));
  });
}

export async function removeGame(id: string) {
  if (!supportsOffline()) throw new Error('Offline storage is unavailable.');
  await navigator.locks.request(`gameverse-offline:${id}`,{ifAvailable:true}, async lock => {
    if (!lock) throw new Error('This game is being modified in another tab.');
    await Promise.all((await listGameCaches(id)).map(name => caches.delete(name)));
  });
}
