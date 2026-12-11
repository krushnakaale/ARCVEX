import { create } from 'zustand';
import { z } from 'zod';
import { buildSchema, compareVersions, type GameBuild, type OfflineManifest } from './manifest';
import { installGame, installedGames, removeGame, verifiedResponse, type InstalledGame } from './offline';

const historySchema = z.array(z.object({
  key:z.string(), gameId:z.string(), label:z.string(), version:z.string(),
  status:z.enum(['active','completed','failed','cancelled','browser']),
  received:z.number(), total:z.number(), message:z.string().optional(),
}));
type Job = z.infer<typeof historySchema>[number];
// Keep the history and transfer lock namespaces shared with earlier clients.
const historyKey = 'gameverse-transfer-history';
const controllers = new Map<string,AbortController>();
const maxManagedPackage = 64 * 1024 * 1024;

function readHistory(storage: Storage, key: string): Job[] {
  return historySchema.parse(JSON.parse(storage.getItem(key) ?? '[]'));
}

function recover(): Job[] {
  try {
    const interrupted = readHistory(sessionStorage,historyKey).map(job => ({
      ...job,status:'failed' as const,message:'The transfer was interrupted. Retry from Downloads.',
    }));
    const history = readHistory(localStorage,historyKey).filter(job => job.status !== 'active');
    return [...interrupted,...history.filter(job => !interrupted.some(item => item.key === job.key))].slice(0,100);
  } catch { return []; }
}

export const useDownloads = create<{jobs:Job[];installed:InstalledGame[];error:string}>(() => ({jobs:recover(),installed:[],error:''}));

function changeJob(job: Job) {
  useDownloads.setState(state => ({jobs:[job,...state.jobs.filter(item => item.key !== job.key)].slice(0,100)}));
  if (job.status === 'active' && job.received > 0) return;
  try {
    const {jobs} = useDownloads.getState();
    sessionStorage.setItem(historyKey,JSON.stringify(jobs.filter(item => item.status === 'active')));
    if (job.status !== 'active') {
      const history = readHistory(localStorage,historyKey).filter(item => item.key !== job.key && item.status !== 'active');
      localStorage.setItem(historyKey,JSON.stringify([job,...history].slice(0,100)));
    }
  } catch { /* History stays available in memory. */ }
}

async function run(job: Job, execute: (signal:AbortSignal,report:(bytes:number)=>void)=>Promise<void>) {
  if (controllers.has(job.key)) return;
  const controller = new AbortController();
  controllers.set(job.key,controller);
  changeJob(job);
  let transferred = 0;
  try {
    await execute(controller.signal,received => { transferred = received;changeJob({...job,received}); });
    changeJob({...job,status:'completed',received:job.total});
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Transfer failed.';
    changeJob({...job,status:controller.signal.aborted ? 'cancelled' : 'failed',received:transferred,message});
  } finally {
    controllers.delete(job.key);
  }
}

export function offlineKey(id: string) { return `offline:${id}`; }
export function buildKey(build: GameBuild) { return build.url; }
export function managedBuild(build: GameBuild) {
  return build.platform === 'web' && build.bytes <= maxManagedPackage && Boolean(crypto.subtle && navigator.locks);
}

export const downloads = {
  async refresh() {
    try { useDownloads.setState({installed:await installedGames(),error:''}); }
    catch { useDownloads.setState({error:'Offline storage could not be checked.'}); }
  },
  install(manifest: OfflineManifest) {
    const total = manifest.assets.reduce((size,item) => size + item.bytes,0);
    return run({key:offlineKey(manifest.gameId),gameId:manifest.gameId,label:'Offline installation',version:manifest.version,status:'active',received:0,total},
      async (signal,report) => {
        await installGame(manifest,signal,report);
        await downloads.refresh();
      });
  },
  async remove(id: string) {
    try { await removeGame(id); await downloads.refresh(); }
    catch (error) { useDownloads.setState({error:error instanceof Error ? error.message : 'Offline removal failed.'}); }
  },
  cancel(key: string) { controllers.get(key)?.abort(); },
  request(input: GameBuild) {
    const build = buildSchema.parse(input);
    if (build.availability !== 'available') return;
    const filename = build.url.split('/').at(-1)!;
    const job: Job = {key:buildKey(build),gameId:build.gameId,label:`${build.platform} · ${build.format.toUpperCase()}`,version:build.version,status:'active',received:0,total:build.bytes};
    const save = (url:string) => {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
    };
    if (!managedBuild(build)) {
      save(build.url);
      changeJob({...job,status:'browser'});
      return;
    }
    return run(job,async (signal,report) => { await navigator.locks.request(`gameverse-build:${build.url}`,{ifAvailable:true},async lock => {
      if (!lock) throw new Error('This build is already downloading in another tab.');
      const response = await fetch(build.url,{signal,redirect:'error',cache:'no-store'});
      const verified = await verifiedResponse(response,build,signal,report);
      const url = URL.createObjectURL(await verified.blob());
      save(url);
      setTimeout(() => URL.revokeObjectURL(url),30_000);
    }); });
  },
};

export function hasUpdate(installed: InstalledGame | undefined, manifest: OfflineManifest | undefined) {
  return Boolean(installed && manifest && compareVersions(manifest.version,installed.version) > 0);
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}
