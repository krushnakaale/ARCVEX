import { detectInputs } from '../../distribution/platform';
import type { GameHost, GameModule } from '../sdk';
import { mountStandalone } from '../standalone';

export function mountGame(game:GameModule,id:string,name:string) {
  const key = 'arcvex-game:' + id;
  const container = document.querySelector<HTMLElement>('#play')!;
  const status = document.querySelector<HTMLElement>('#status')!;
  const exit = document.querySelector<HTMLButtonElement>('#exit')!;
  const full = document.querySelector<HTMLButtonElement>('#full')!;
  const start = document.querySelector<HTMLButtonElement>('#start-session')!;
  let session:Awaited<ReturnType<typeof mountStandalone>>|undefined;
  let progress:unknown;
  try { progress=JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { progress=undefined; }
  const host:GameHost = {
    preferences:{musicEnabled:false,musicVolume:.35,musicShuffle:false,musicMode:'Bollywood-inspired Party',effectsVolume:1,theme:'obsidian',reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,sound:true,graphics:'Auto',fullscreen:false,keyboard:true,touch:true},
    capabilities:detectInputs(),fullscreenSupported:Boolean(document.fullscreenEnabled),
    score(){},achievement(){},setDirty(){},loading(){},
    async save(data) {progress=data;localStorage.setItem(key,JSON.stringify(data));},
    exit() {
      session=undefined;exit.hidden=true;full.hidden=true;start.hidden=false;
      if (document.fullscreenElement) void document.exitFullscreen().catch(console.error);
    },
    fail(error) {
      console.error(error);void session?.dispose().catch(console.error);host.exit();
      status.textContent = name + ' could not continue. Open the game to try again.';
    },
  };
  async function open() {
    start.hidden=true;status.textContent='Loading game...';
    try {
      session=await mountStandalone(game,container,host,progress);
      status.textContent='';exit.hidden=false;full.hidden=!host.fullscreenSupported;
    } catch(error) {host.fail(error);}
  }
  async function close(){
    const current=session;
    if(!current)return;
    const checkpoint=await current.session.snapshot?.();
    if(checkpoint!==undefined){
      try{await host.save(checkpoint);}catch(error){console.error('Standalone checkpoint failed',error);}
    }
    await current.exit();
  }
  exit.onclick=()=>{
    const bridge=(window as Window & {chrome?:{webview?:{postMessage(message:string):void}}}).chrome?.webview;
    void close().then(()=>bridge?.postMessage('snake-exit')).catch(host.fail);
  };
  full.onclick=()=>void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(host.fail);
  start.onclick=()=>void open();
  window.addEventListener('pagehide',()=>{
    const checkpoint=session?.session.snapshot?.();
    if(checkpoint&&typeof (checkpoint as Promise<unknown>).then!=='function')void host.save(checkpoint).catch(console.error);
    void session?.exit().catch(console.error);
  });
  window.addEventListener('pageshow',event=>{if(event.persisted&&!session)void open();});
  void open();
}
