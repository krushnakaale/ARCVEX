import { useEffect } from 'react';
import { canLaunch, gameBuilds, getRelease, offlineRelease } from '../games/registry';
import { downloads, hasUpdate, useDownloads } from './manager';

export function useGameStatus(id: string) {
  const installed = useDownloads(state => state.installed.find(game => game.gameId === id));
  const active = useDownloads(state => state.jobs.some(job => job.gameId === id && job.status === 'active'));
  const latest = useDownloads(state => state.jobs.find(job => job.gameId === id));
  if (active) return 'Downloading';
  if (hasUpdate(installed,offlineRelease(id))) return 'Update Available';
  if (installed) return 'Available Offline';
  if (latest?.status === 'failed') return 'Download Failed';
  if (canLaunch(id) || gameBuilds.some(build => build.gameId === id && build.availability === 'available')) return 'Available';
  const release = getRelease(id);
  return release.runtime ? 'Unavailable' : release.state ?? 'Coming Soon';
}

export function useOfflineRefresh() {
  useEffect(() => {
    const refresh = () => { void downloads.refresh(); };
    refresh();
    window.addEventListener('focus',refresh);
    navigator.serviceWorker?.addEventListener('controllerchange',refresh);
    return () => {
      window.removeEventListener('focus',refresh);
      navigator.serviceWorker?.removeEventListener('controllerchange',refresh);
    };
  },[]);
}
