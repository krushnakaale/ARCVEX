import type { GameHost } from '../sdk';
import { mountStandalone } from '../standalone';
import { detectInputs } from '../../distribution/platform';
import { snakeModule } from './module';
import { readProfile } from './profile';

const key = 'arcvex-snake-profile';
const play = document.querySelector<HTMLElement>('#play')!;
const status = document.querySelector<HTMLElement>('#status')!;
const start = document.querySelector<HTMLButtonElement>('#start-session')!;
const exit = document.querySelector<HTMLButtonElement>('#exit')!;
const full = document.querySelector<HTMLButtonElement>('#full')!;
let session: Awaited<ReturnType<typeof mountStandalone>> | undefined;
let progress: unknown;
try { progress = JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { /* Start with default preferences. */ }

const host: GameHost = {
  preferences:{musicEnabled:false,musicVolume:.35,musicShuffle:false,musicMode:'Bollywood-inspired Party',effectsVolume:1,theme:'obsidian',reducedMotion:false,sound:true,graphics:'Auto',fullscreen:false,keyboard:true,touch:true},
  capabilities:detectInputs(), fullscreenSupported:Boolean(document.fullscreenEnabled),
  score() {}, achievement() {}, setDirty() {}, loading() {},
  async save(value) {
    const saved = readProfile(value,true);
    saved.highScore = Math.max(saved.highScore,readProfile(progress,true).highScore);
    progress = saved;
    localStorage.setItem(key,JSON.stringify(saved));
  },
  exit() {
    session = undefined;
    exit.hidden = true;
    full.hidden = true;
    start.hidden = false;
    status.textContent = '';
    start.focus();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  },
  fail(error) {
    console.error(error);
    void session?.dispose().catch(console.error);
    host.exit();
    status.textContent = 'Snake Evolution could not continue. Open the game to try again.';
  },
};
async function open() {
  start.hidden = true;
  status.textContent = 'Loading Snake Evolution...';
  try {
    session = await mountStandalone(snakeModule,play,host,progress);
    status.textContent = '';
    exit.hidden = false;
    full.hidden = !host.fullscreenSupported;
  } catch (error) { host.fail(error); }
}
start.addEventListener('click',() => void open());
exit.addEventListener('click',() => {
  const bridge = (window as Window & {chrome?:{webview?:{postMessage(message:string):void}}}).chrome?.webview;
  void session?.exit().then(() => bridge?.postMessage('snake-exit')).catch(host.fail);
});
full.addEventListener('click',() => {
  const toggle = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  void toggle.catch(() => {status.textContent = 'Fullscreen is unavailable on this device.';});
});
window.addEventListener('pagehide',() => void session?.exit().catch(console.error));
window.addEventListener('pageshow',event => {if (event.persisted && !session) void open();});
void open();
