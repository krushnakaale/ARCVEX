import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import type { Game } from '../games';
import { canLaunch, gameBuilds, getRelease, offlineRelease } from '../games/registry';
import { usePlayer } from '../storage';
import { downloads, formatBytes, hasUpdate, offlineKey, useDownloads } from './manager';
import { supportsOffline } from './offline';

const Dialog = lazy(() => import('./dialog').then(module => ({default:module.DownloadDialog})));

function subscribeOnline(listener: () => void) {
  window.addEventListener('online',listener);
  window.addEventListener('offline',listener);
  return () => {
    window.removeEventListener('online',listener);
    window.removeEventListener('offline',listener);
  };
}

function subscribeOfflineSupport(listener: () => void) {
  const worker = navigator.serviceWorker;
  worker?.addEventListener('controllerchange',listener);
  return () => worker?.removeEventListener('controllerchange',listener);
}

export function DistributionActions({game,favorite}: {game:Game;favorite:React.ReactNode}) {
  const [show,setShow] = useState(false);
  const online = useSyncExternalStore(subscribeOnline,() => navigator.onLine);
  const offlineSupported = useSyncExternalStore(subscribeOfflineSupport,supportsOffline);
  const installed = useDownloads(state => state.installed.find(item => item.gameId === game.id));
  const job = useDownloads(state => state.jobs.find(item => item.key === offlineKey(game.id)));
  const saved = usePlayer(state => Object.hasOwn(state.data.progress,game.id));
  const manifest = offlineRelease(game.id);
  const update = hasUpdate(installed,manifest);
  const builds = gameBuilds.filter(build => build.gameId === game.id && build.availability === 'available');
  const sameVersion = installed && (installed.version === manifest?.version || getRelease(game.id).previousOffline?.includes(installed.version));
  const active = job?.status === 'active';
  return <div className="distribution-actions">
    <div className="inline wrap">
      {canLaunch(game.id) && (online || sameVersion) && <Link state={{fromDetails:true}} className="button primary" to={`/play/${game.id}`}>{saved && getRelease(game.id).runtime?.resumeSaved !== false ? 'Continue playing' : 'Play now'}</Link>}
      {builds.length > 0 && <button onClick={() => setShow(true)}>Download</button>}
      {manifest && online && offlineSupported && (!installed || update) && !active &&
        <button onClick={() => void downloads.install(manifest)}>{update ? 'Update offline game' : 'Install for offline'}</button>}
      {active && <button onClick={() => downloads.cancel(offlineKey(game.id))}>Cancel installation</button>}
      {installed && !active && <button onClick={() => void downloads.remove(game.id)}>Remove offline game</button>}
      {favorite}
    </div>
    {active && <progress aria-label="Offline installation progress" value={job.received} max={job.total}/>}
    {job?.status === 'failed' && <p className="action-feedback" role="status">{job.message}</p>}
    {update && manifest && <p className="action-feedback">{manifest.version} · {formatBytes(manifest.assets.reduce((total,item) => total + item.bytes,0))} · {manifest.releaseNotes}</p>}
    {show && <Suspense fallback={<p role="status">Loading packages…</p>}><Dialog game={game} builds={builds} onClose={() => setShow(false)}/></Suspense>}
  </div>;
}
