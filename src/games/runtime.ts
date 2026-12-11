import { activity } from './activity';
import { usePlayer } from '../storage';
import { detectInputs } from '../distribution/platform';
import type { GameRelease } from './registry';
import type { GameHost } from './sdk';

type RuntimeEvents = {
  playback:(active:boolean)=>void; roundStarted:()=>void; exit:()=>void; requestExit:()=>void; loading:(value:number)=>void; dirty:(value:boolean)=>void; error:(error:unknown)=>void;
};

export async function openGame(id:string, release:GameRelease, container:HTMLElement, signal:AbortSignal, events:RuntimeEvents) {
  if (!release.runtime) throw new Error('The game runtime is unavailable.');
  const module = await release.runtime.load();
  signal.throwIfAborted();
  if (module.version !== release.runtime.version) throw new Error('The game runtime version does not match its release.');
  let score: number | undefined;
  let activeSince: number | undefined;
  let elapsed = 0;
  let closed = false;
  let initialized = false;
  let change = 0;
  let autosave: ReturnType<typeof setInterval> | undefined;
  let saves = Promise.resolve();
  const fullscreenSupported = Boolean(document.fullscreenEnabled && container.requestFullscreen);
  const preferences = usePlayer.getState().data.preferences;

  function stopClock() {
    if (activeSince !== undefined) elapsed += performance.now() - activeSince;
    activeSince = undefined;
  }

  function save(progress:unknown) {
    if (closed) return Promise.resolve();
    const revision = change;
    const pending = saves.then(async () => {
      const valid = release.saveSchema ? release.saveSchema.parse(progress) : progress;
      if (!await activity.save(id,valid,release.mergeProgress)) throw new Error('Game progress could not be saved.');
      if (revision === change) events.dirty(false);
    });
    saves = pending.catch(() => {});
    return pending;
  }

  let checkpointRunning = false;
  async function checkpoint() {
    if (closed || !session.snapshot || checkpointRunning) return;
    checkpointRunning = true;
    try {
      const revision = change;
      const data = await session.snapshot();
      if (revision === change && data !== undefined) await save(data);
    } finally { checkpointRunning = false; }
  }

  async function close(report:boolean) {
    if (closed) return;
    closed = true;
    stopClock();
    events.playback(false);
    clearInterval(autosave);
    signal.removeEventListener('abort',abort);
    if (!initialized) return;
    try {
      if (report) await session.exit();
    } finally {
      try { await session.dispose(); }
      finally {
        await saves;
        if (elapsed > 0 || score !== undefined) await activity.session(id,elapsed / 1000,score);
        if (report) events.exit();
      }
    }
  }
  function abort() { void close(false).catch(console.error); }
  const host:GameHost = {
    score(value) {
      if (!closed && Number.isFinite(value)) score = Math.max(score ?? -Infinity,value);
    },
    save,
    achievement(achievement,progress) {
      if (!closed && Number.isFinite(progress) && Object.hasOwn(release.achievements ?? {},achievement)) {
        void activity.achievement(id,achievement,Math.min(1,Math.max(0,progress)));
      }
    },
    exit() { if (!closed) events.requestExit(); },
    loading(progress) {
      if (!closed && Number.isFinite(progress)) events.loading(Math.min(1,Math.max(0,progress)));
    },
    roundStarted(){if(!closed)events.roundStarted();},
    effectsVolume:()=>usePlayer.getState().data.preferences.effectsVolume,
    playing(active) {
      if (closed) return;
      events.playback(active);
      if (!active) stopClock();
      else if (activeSince === undefined) activeSince = performance.now();
    },
    setDirty(dirty) { if (!closed) { change++; events.dirty(dirty); } },
    fail(error) { if (!closed) { events.error(error); void close(false).catch(console.error); } },
    capabilities:detectInputs(), preferences, fullscreenSupported,
  };
  const data = usePlayer.getState().data.progress[id];
  const progress = data !== undefined && release.saveSchema ? release.saveSchema.safeParse(data).data : data;
  const session = await module.initialize(container,host,progress,signal);
  if (closed || signal.aborted) {
    await session.dispose();
    signal.throwIfAborted();
    throw new Error('Game initialization ended.');
  }
  initialized = true;
  signal.addEventListener('abort',abort,{once:true});
  return {
    managesPlayback:session.managesPlayback,
    async start() {
      if (closed || activeSince !== undefined) return;
      await session.start();
      if (closed) return;
      if (!session.managesPlayback) {activeSince = performance.now();events.playback(true);}
      if (session.snapshot) autosave = setInterval(() => {
        if (activeSince !== undefined) void checkpoint().catch(console.error);
      },15_000);
    },
    async pause() {
      if (closed || activeSince === undefined) return;
      session.pause();
      stopClock();
      events.playback(false);
      await checkpoint();
    },
    resume() {
      if (closed || activeSince !== undefined) return;
      session.resume();
      activeSince = performance.now();
      events.playback(true);
    },
    async restart() {
      if (closed) return;
      await session.restart();
      if (!closed && !session.managesPlayback && activeSince === undefined) {activeSince = performance.now();events.playback(true);}
    },
    exit: () => close(true),
    checkpoint,
    fullscreenSupported,
  };
}
