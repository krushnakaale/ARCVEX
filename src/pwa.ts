import { useEffect, useState } from 'react';

interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

export function usePwa() {
  const [offline,setOffline] = useState(!navigator.onLine);
  const [waiting,setWaiting] = useState<ServiceWorker | null>(null);
  const [installEvent,setInstallEvent] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const connectivity = () => setOffline(!navigator.onLine);
    const installable = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const installed = () => setInstallEvent(null);
    window.addEventListener('online',connectivity);
    window.addEventListener('offline',connectivity);
    window.addEventListener('beforeinstallprompt',installable);
    window.addEventListener('appinstalled',installed);
    return () => {
      window.removeEventListener('online',connectivity);
      window.removeEventListener('offline',connectivity);
      window.removeEventListener('beforeinstallprompt',installable);
      window.removeEventListener('appinstalled',installed);
    };
  },[]);
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const worker = navigator.serviceWorker;
    let live = true;
    let registration: ServiceWorkerRegistration | undefined;
    let installing: ServiceWorker | null = null;
    let hadController = Boolean(worker.controller);
    const onChange = () => {
      if (live && hadController) location.reload();
      hadController = true;
    };
    const check = () => { if (live && registration?.waiting) setWaiting(registration.waiting); };
    const onUpdate = () => {
      installing?.removeEventListener('statechange',check);
      installing = registration?.installing ?? null;
      installing?.addEventListener('statechange',check);
    };
    worker.addEventListener('controllerchange',onChange);
    void worker.register('/sw.js').then(result => {
      if (!live) return;
      registration = result;
      check();
      registration.addEventListener('updatefound',onUpdate);
      onUpdate();
      // A navigation can commit just after activation's initial clients.claim().
      if (!worker.controller) void worker.ready.then(ready => {
        if (live && !worker.controller) ready.active?.postMessage('claim');
      });
    }).catch(error => console.error('ARCVEX offline setup failed',error));
    return () => {
      live = false;
      worker.removeEventListener('controllerchange',onChange);
      registration?.removeEventListener('updatefound',onUpdate);
      installing?.removeEventListener('statechange',check);
    };
  },[]);
  return {
    offline, update:Boolean(waiting), applyUpdate:() => waiting?.postMessage('activate'),
    install:installEvent ? () => { setInstallEvent(null); void installEvent.prompt().catch(console.error); } : null,
  };
}
