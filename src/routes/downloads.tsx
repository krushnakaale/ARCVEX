import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useOfflineRefresh } from '../distribution/status';
import { games, type Game } from '../games';
import { DownloadDialog } from '../distribution/dialog';
import { buildKey, downloads, formatBytes, hasUpdate, useDownloads } from '../distribution/manager';
import { gameBuilds, offlineRelease } from '../games/registry';

const labels = {active:'In progress',completed:'Completed verification',failed:'Failed',cancelled:'Cancelled',browser:'Handed to browser'};
const nameOf = (id:string) => games.find(game => game.id === id)?.name ?? id;

export default function Downloads() {
  useOfflineRefresh();
  const {jobs,installed,error} = useDownloads();
  const [selected,setSelected] = useState<Game>();
  const [checked,setChecked] = useState(false);
  const [checking,setChecking] = useState(false);
  const available = gameBuilds.filter(build => build.availability === 'available');
  const updates = installed.filter(game => hasUpdate(game,offlineRelease(game.gameId)));
  return <section className="page">
    <h1>Downloads</h1>
    <p>Manage game packages and offline installs. Browser-managed transfers are tracked once handed off.</p>
    {error && <p role="status" className="notice">{error}</p>}
    <section className="shelf"><h2>Available builds</h2>
      {available.length ? <ul className="data-list">{games.filter(game => available.some(build => build.gameId === game.id)).map(game =>
        <li key={game.id}><div><Link to={`/games/${game.id}`}>{game.name}</Link>
          <p className="build-platforms">{[...new Set(available.filter(build => build.gameId === game.id).map(build => build.platform === 'windows' ? 'Windows' : 'Android'))].join(' · ')}</p>
        </div><button onClick={() => setSelected(game)}>Choose build</button></li>)}</ul> : <p className="empty">Published game packages will appear here.</p>}
      {!available.some(build => build.platform === 'android') && <p className="build-platforms">Android packages are currently unavailable.</p>}
    </section>
    <section className="shelf"><h2>Offline games</h2>
      <p>{formatBytes(installed.reduce((total,game) => total + game.bytes,0))} in verified offline games</p>
      {installed.length ? <ul className="data-list">{installed.map(game => <li key={game.gameId}>
        <span>{nameOf(game.gameId)} · {game.version} · {formatBytes(game.bytes)}</span>
        <div className="inline wrap"><Link to={`/games/${game.gameId}`}>Game details</Link><button onClick={() => void downloads.remove(game.gameId)}>Remove offline game</button></div>
      </li>)}</ul> : <p className="empty">Offline games you install will appear here.</p>}
    </section>
    <section className="shelf"><div className="section-heading"><h2>Updates</h2><button disabled={checking} onClick={async () => {
        setChecking(true);
        await downloads.refresh();
        if (navigator.onLine) {
          try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch { /* Use the loaded catalog when the refresh fails. */ }
        }
        setChecked(true);setChecking(false);
      }}>Check for updates</button></div>
      {updates.length ? <ul className="data-list">{updates.map(game => {
        const manifest = offlineRelease(game.gameId)!;
        return <li key={game.gameId}><div>{nameOf(game.gameId)} · {manifest.version}<p>{manifest.releaseNotes}</p></div><Link to={`/games/${game.gameId}`}>View update</Link></li>;
      })}</ul> : <p className="empty" role="status">{checked ? 'No offline updates in the current catalog.' : 'Offline updates will appear here when available.'}</p>}
    </section>
    <section className="shelf"><h2>Transfer history</h2>
      {jobs.length ? <ul className="data-list transfers">{jobs.map(job => {
        const build = available.find(item => buildKey(item) === job.key);
        const manifest = job.key.startsWith('offline:') ? offlineRelease(job.gameId) : undefined;
        const retry = () => { if (build) void downloads.request(build); else if (manifest) void downloads.install(manifest); };
        return <li key={job.key}><div><strong>{nameOf(job.gameId)} · {job.label}</strong><p>{job.version} · {job.status === 'completed' && manifest ? 'Installation completed' : labels[job.status]}</p>
          {job.message && <p>{job.message}</p>}
          {job.status === 'active' && <progress aria-label={`${nameOf(job.gameId)} transfer`} value={job.received} max={job.total}/>}
        </div>
        {job.status === 'active' && <button onClick={() => downloads.cancel(job.key)}>Cancel</button>}
        {(job.status === 'failed' || job.status === 'cancelled') && (build || manifest) && <button onClick={retry}>Retry</button>}
        </li>;
      })}</ul> : <p className="empty">Downloads and offline installations will appear here.</p>}
    </section>
    {selected && <DownloadDialog game={selected} builds={available.filter(build => build.gameId === selected.id)} onClose={() => setSelected(undefined)}/>}
  </section>;
}
