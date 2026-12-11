import { useEffect, useRef, useState } from 'react';
import { Link, useBlocker, useLocation, useNavigate, useParams } from 'react-router-dom';
import { games } from '../games';
import { canLaunch, getRelease, offlineRelease } from '../games/registry';
import { openGame } from '../games/runtime';
import { installedGames } from '../distribution/offline';
import { usePlayer } from '../storage';

type Runtime = Awaited<ReturnType<typeof openGame>>;
type LockOrientation = ScreenOrientation & { lock?: (orientation:'portrait' | 'landscape') => Promise<void> };

export default function Play() {
  const {id = ''} = useParams();
  return <PlaySession key={id} id={id}/>;
}

function PlaySession({id}: {id:string}) {
  const game = games.find(item => item.id === id);
  const release = getRelease(id);
  const ready = usePlayer(state => state.ready);
  const {theme,reducedMotion} = usePlayer(state => state.data.preferences);
  const container = useRef<HTMLDivElement>(null);
  const fullscreen = useRef<HTMLElement>(null);
  const confirm = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const [runtime,setRuntime] = useState<Runtime>();
  const [paused,setPaused] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [load,setLoad] = useState<number>();
  const [attempt,setAttempt] = useState(0);
  const [hostExit,setHostExit] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const returnToDetails = Boolean(location.state?.fromDetails);
  const blocker = useBlocker(() => dirty.current);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.motion = reducedMotion ? 'reduced' : 'full';
  },[theme,reducedMotion]);
  useEffect(() => {
    if (blocker.state === 'blocked') confirm.current?.showModal();
  },[blocker.state]);
  useEffect(() => {
    const warn = (event:BeforeUnloadEvent) => {
      if (dirty.current) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload',warn);
    return () => window.removeEventListener('beforeunload',warn);
  },[]);
  useEffect(() => {
    const surface = container.current;
    const stage = fullscreen.current;
    if (!game || !ready || !surface || !canLaunch(id)) return;
    const controller = new AbortController();
    document.title = `${game.name} · ARCVEX`;
    const fail = (error:unknown) => {
      if (controller.signal.aborted) return;
      console.error(error);
      setRuntime(undefined);
      setNotice(error instanceof Error ? error.message : 'The game encountered an error.');
      controller.abort();
    };
    async function start() {
      if (!navigator.onLine) {
        const version = offlineRelease(id)?.version;
        if (!(await installedGames()).some(item => item.gameId === id && item.version === version)) {
          throw new Error('This game version needs a connection or a verified offline installation.');
        }
      }
      const active = await openGame(id,release,surface!,controller.signal,{
        loading:setLoad, dirty:value => {dirty.current = value;}, error:fail,
        exit:() => {
          dirty.current = false;
          if (returnToDetails) void navigate(-1);
          else void navigate(`/games/${id}`,{replace:true});
        },
        requestExit:() => setHostExit(value => value + 1),
      });
      await active.start();
      if (!controller.signal.aborted) setRuntime(active);
    }
    void start().catch(fail);
    return () => {
      controller.abort();
      if (stage && document.fullscreenElement === stage) void document.exitFullscreen().catch(() => {});
    };
  },[id,game,ready,release,navigate,returnToDetails,attempt]);

  useEffect(() => {
    if (!hostExit || !runtime) return;
    if (dirty.current) { if (!confirm.current?.open) confirm.current?.showModal(); }
    else void runtime.exit().catch(console.error);
  },[hostExit,runtime]);

  async function act(action: () => unknown) {
    setBusy(true);
    setNotice('');
    try { await action(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'The game could not complete that action.'); }
    finally { setBusy(false); }
  }
  async function leave() {
    await runtime?.checkpoint().catch(() => {});
    if (dirty.current) { confirm.current?.showModal(); return; }
    await runtime?.exit();
  }

  if (!game || !canLaunch(id)) return <section className="game-stage"><h1>Game unavailable</h1><Link className="button" to="/library">Game library</Link></section>;
  return <section className="game-stage" ref={fullscreen}>
    <div className="game-toolbar"><h1>{game.name}</h1>
      {runtime ? <div className="inline wrap">
        {!runtime.managesPlayback && <><button disabled={busy} onClick={() => void act(async () => {
          if (paused) { runtime.resume();setPaused(false); }
          else { const saving = runtime.pause();setPaused(true);await saving; }
        })}>{paused ? 'Resume' : 'Pause'}</button>
        <button disabled={busy} onClick={() => void act(async () => {await runtime.restart();setPaused(false);})}>Restart</button></>}
        {runtime.fullscreenSupported && <button disabled={busy} onClick={() => void act(async () => {
          if (document.fullscreenElement) {await document.exitFullscreen();return;}
          await fullscreen.current?.requestFullscreen();
          if (release.orientation) await (screen.orientation as LockOrientation | undefined)?.lock?.(release.orientation).catch(() => {});
        })}>Fullscreen</button>}
        <button disabled={busy} onClick={() => void act(leave)}>Exit</button>
      </div> : <Link className="button" to={`/games/${id}`}>Game details</Link>}
    </div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {!runtime && !notice && <div role="status" className="game-loading"><p>Loading game…</p><progress aria-label="Game loading progress" value={load} max={1}/></div>}
    {!runtime && notice && <button onClick={() => {setNotice('');setLoad(undefined);setPaused(false);setAttempt(value => value + 1);}}>Try again</button>}
    <div className="game-surface" ref={container}/>
    <dialog ref={confirm} aria-labelledby="exit-title" onCancel={() => {if (blocker.state === 'blocked') blocker.reset();}}>
      <h2 id="exit-title">Leave with unsaved progress?</h2><p>Changes since the last save may be lost.</p>
      <div className="inline wrap"><button autoFocus onClick={() => {confirm.current?.close();if (blocker.state === 'blocked') blocker.reset();}}>Keep playing</button>
        <button onClick={() => {
          confirm.current?.close();
          dirty.current = false;
          if (blocker.state === 'blocked') blocker.proceed();
          else void runtime?.exit().catch(console.error);
        }}>Leave game</button></div>
    </dialog>
  </section>;
}
