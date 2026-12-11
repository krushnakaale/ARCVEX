import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { artwork, type Game } from '../games';
import { compareVersions, type GameBuild } from './manifest';
import { buildKey, downloads, formatBytes, managedBuild, useDownloads } from './manager';
import { detectPlatform, platformNames } from './platform';

export function DownloadDialog({game,builds,onClose}: {game:Game;builds:GameBuild[];onClose:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const recommended = detectPlatform();
  const available = builds.filter(build => build.availability === 'available').sort((a,b) =>
    Number(b.platform === recommended) - Number(a.platform === recommended) || compareVersions(b.version,a.version));
  const [url,setUrl] = useState(available[0]?.url ?? '');
  const selected = available.find(build => build.url === url);
  const active = useDownloads(state => state.jobs.find(item => item.key === url && item.status === 'active'));
  useEffect(() => {
    dialog.current?.showModal();
  },[]);
  return <dialog ref={dialog} className="download-dialog" aria-labelledby="download-title" onClose={onClose}>
    <div className="section-heading"><h2 id="download-title">Download {game.name}</h2><button className="icon" aria-label="Close downloads" onClick={() => dialog.current?.close()}><X size={20}/></button></div>
    <img className="download-art" src={artwork(game)} alt="" width="640" height="400"/>
    {selected ? <>
      <label>Build<select value={url} onChange={event => setUrl(event.target.value)}>{available.map(build => <option value={build.url} key={build.url}>{platformNames[build.platform]} · {build.architecture} · {build.format.toUpperCase()} · {build.version}{build.platform === recommended ? ' · Recommended' : ''}</option>)}</select></label>
      <p>{formatBytes(selected.bytes)} · Released {selected.releaseDate}</p>
      <h3>Minimum requirements</h3><p>{selected.requirements}</p>
      <h3>Release notes</h3><p>{selected.releaseNotes}</p>
      <details><summary>File verification</summary><p className="hash">SHA-256 {selected.sha256}</p></details>
      <p>{managedBuild(selected) ? 'ARCVEX verifies this package before handing it to your browser to save.' : 'Your browser manages the download. The operating system handles installation where applicable. Compare the downloaded file with the published SHA-256.'}</p>
      <button className="primary" disabled={Boolean(active)} onClick={() => void downloads.request(selected)}>{active ? 'Downloading…' : 'Download file'}</button>
      {active && <button onClick={() => downloads.cancel(buildKey(selected))}>Cancel download</button>}
    </> : <p>No published packages are available.</p>}
  </dialog>;
}
