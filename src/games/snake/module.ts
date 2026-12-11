import type { GameHost, GameModule, GameSession } from '../sdk';
import { snakeAudio } from './audio';
import game from './game.json';
import { createRound, enqueueDirection, step, tickInterval, type Cell, type Difficulty, type Direction } from './model';
import { readProfile } from './profile';
import { createRenderer } from './renderer';
import styles from './snake.css?inline';

const keys = new Map<string,Direction>([
  ['arrowup','up'],['w','up'],['arrowdown','down'],['s','down'],
  ['arrowleft','left'],['a','left'],['arrowright','right'],['d','right'],
]);

export const snakeModule: GameModule = {
  version:game.version,
  async initialize(container,host,progress,signal) {
    return makeSession(container,host,progress,signal);
  },
};

async function makeSession(container:HTMLElement, host:GameHost, progress:unknown, signal:AbortSignal): Promise<GameSession> {
  signal.throwIfAborted();
  const listeners = new AbortController();
  const audio = snakeAudio(host.effectsVolume);
  const profile = readProfile(progress,host.preferences.sound);
  audio.setEnabled(profile.sound);
  let phase: 'ready'|'playing'|'paused'|'over' = 'ready';
  let round = createRound();
  let previous = round.body;
  let elapsed = 0;
  let changed = true;
  let burst: {cell:Cell;time:number} | undefined;
  const pending:Direction[] = [];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = () => motion.matches || document.documentElement.dataset.motion === 'reduced';
  const root = document.createElement('div');
  root.className = 'snake-game';
  root.innerHTML = `
    <div class="snake-stats">
      <span>Score <output aria-label="Current score">0</output></span>
      <span>High score <output aria-label="High score">0</output></span>
      <span class="snake-difficulty"></span>
    </div>
    <div class="snake-board" tabindex="0" aria-label="Snake controls and game board">
      <div class="snake-canvas"></div>
      <div class="snake-overlay">
        <h2>Ready to play?</h2>
        <p></p>
        <label>Difficulty <select><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
        <button class="snake-primary" type="button">Start game</button>
      </div>
    </div>
    <div class="snake-actions">
      <button data-action="pause" type="button" hidden>Pause</button>
      <button data-action="restart" type="button" hidden>Restart</button>
      <button data-action="sound" type="button" aria-pressed="false">Sound off</button>
    </div>
    <div class="snake-dpad" role="group" aria-label="Direction controls">
      <button data-direction="up" type="button" aria-label="Move up">&#8593;</button>
      <button data-direction="left" type="button" aria-label="Move left">&#8592;</button>
      <button data-direction="down" type="button" aria-label="Move down">&#8595;</button>
      <button data-direction="right" type="button" aria-label="Move right">&#8594;</button>
    </div>
    <p class="snake-notice" role="status" hidden></p>`;
  const style = document.createElement('style');
  style.textContent = styles;
  root.append(style);
  container.append(root);
  const board = root.querySelector<HTMLElement>('.snake-board')!;
  const canvas = root.querySelector<HTMLElement>('.snake-canvas')!;
  const overlay = root.querySelector<HTMLElement>('.snake-overlay')!;
  const title = overlay.querySelector('h2')!;
  const instructions = overlay.querySelector('p')!;
  const select = overlay.querySelector('select')!;
  const action = overlay.querySelector('button')!;
  const score = root.querySelector<HTMLOutputElement>('[aria-label="Current score"]')!;
  const high = root.querySelector<HTMLOutputElement>('[aria-label="High score"]')!;
  const difficulty = root.querySelector<HTMLElement>('.snake-difficulty')!;
  const pauseButton = root.querySelector<HTMLButtonElement>('[data-action="pause"]')!;
  const restartButton = root.querySelector<HTMLButtonElement>('[data-action="restart"]')!;
  const soundButton = root.querySelector<HTMLButtonElement>('[data-action="sound"]')!;
  const notice = root.querySelector<HTMLElement>('.snake-notice')!;
  const config = {signal:listeners.signal};
  select.value = profile.difficulty;

  function scores() {
    score.value = String(round.score);
    high.value = String(profile.highScore);
  }
  function refresh() {
    root.dataset.phase = phase;
    overlay.hidden = phase === 'playing';
    pauseButton.hidden = phase !== 'playing';
    restartButton.hidden = phase === 'ready' || phase === 'over';
    select.parentElement!.hidden = phase === 'paused';
    difficulty.textContent = profile.difficulty;
    soundButton.textContent = profile.sound ? 'Sound on' : 'Sound off';
    soundButton.setAttribute('aria-pressed',String(profile.sound));
    title.textContent = phase === 'over' ? (round.state === 'won' ? 'Board cleared' : 'Game over') :
      phase === 'paused' ? 'Paused' : 'Ready to play?';
    instructions.textContent = phase === 'over' ? `Final score ${round.score}` :
      phase === 'paused' ? 'Press Space or resume below.' : 'Use arrows, WASD, or swipe to steer.';
    action.textContent = phase === 'paused' ? 'Resume game' : phase === 'over' ? 'Play again' : 'Start game';
    scores();
    changed = true;
  }
  function save() {
    host.setDirty(true);
    void host.save({...profile}).then(() => {
      notice.hidden = true;
    }).catch(() => {
      notice.hidden = false;
      notice.textContent = 'Progress could not be saved.';
    });
  }
  function startRound() {
    audio.unlock();
    audio.button();
    pending.length = 0;
    round = createRound();
    previous = round.body;
    elapsed = 0;
    burst = undefined;
    phase = 'playing';
    host.roundStarted?.();
    host.playing?.(true);
    refresh();
    board.focus({preventScroll:true});
  }
  function pause() {
    if (phase !== 'playing') return;
    audio.button();
    phase = 'paused';
    host.playing?.(false);
    refresh();
  }
  function resume() {
    if (phase !== 'paused') return;
    audio.unlock();
    audio.button();
    phase = 'playing';
    host.playing?.(true);
    refresh();
    board.focus({preventScroll:true});
  }
  function direct(direction:Direction) {
    if (phase === 'playing') enqueueDirection(pending,round.direction,direction);
  }

  action.addEventListener('click',() => phase === 'paused' ? resume() : startRound(),config);
  pauseButton.addEventListener('click',pause,config);
  restartButton.addEventListener('click',startRound,config);
  select.addEventListener('change',() => {profile.difficulty = select.value as Difficulty;refresh();save();},config);
  soundButton.addEventListener('click',() => {
    profile.sound = !profile.sound;audio.setEnabled(profile.sound);audio.unlock();audio.button();refresh();save();
  },config);
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-direction]')) {
    const direction = button.dataset.direction as Direction;
    button.addEventListener('pointerdown',event => {
      if (event.button === 0) direct(direction);
    },config);
    button.addEventListener('click',event => {
      if (event.detail === 0) direct(direction);
    },config);
  }
  document.addEventListener('keydown',event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (event.target instanceof Element && event.target.closest('dialog, select, input, textarea, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    const direction = keys.get(key);
    if (direction && phase === 'playing') {event.preventDefault();direct(direction);return;}
    if (event.repeat || (key === ' ' && event.target instanceof HTMLButtonElement)) return;
    if (key === ' ' && (phase === 'paused' || phase === 'playing')) {
      event.preventDefault();
      if (phase === 'playing') pause(); else resume();
    } else if (key === 'escape' && phase === 'playing') {
      event.preventDefault();
      pause();
    }
  },config);
  document.addEventListener('visibilitychange',()=> {if (document.hidden) pause();},config);

  let gesture: {id:number;x:number;y:number} | undefined;
  board.addEventListener('pointerdown',event => {
    if (phase !== 'playing' || event.pointerType === 'mouse' || gesture) return;
    gesture = {id:event.pointerId,x:event.clientX,y:event.clientY};
    board.setPointerCapture(event.pointerId);
  },config);
  board.addEventListener('pointermove',event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    if (Math.max(Math.abs(x),Math.abs(y)) < 16) return;
    direct(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
    gesture = undefined;
  },config);
  for (const eventName of ['pointerup','pointercancel','lostpointercapture']) {
    board.addEventListener(eventName,() => {gesture = undefined;},config);
  }

  const renderer = createRenderer(canvas,delta => {
    if (phase !== 'playing' && !changed) return;
    let interval = tickInterval(profile.difficulty,round.score);
    if (phase === 'playing') {
      elapsed += Math.min(delta,100);
      if (burst) burst.time += delta;
      while (elapsed >= interval && phase === 'playing') {
        elapsed -= interval;
        const before = round;
        previous = round.body;
        round = step(round,pending.shift() ?? round.direction,Math.random);
        if (round.score !== before.score) {
          audio.food();
          if (!reducedMotion() && before.food) burst = {cell:before.food,time:0};
          interval = tickInterval(profile.difficulty,round.score);
          host.score(round.score);
          if (round.score > profile.highScore) {profile.highScore = round.score;save();}
          scores();
        }
        if (round.state !== 'active') {
          elapsed = interval;
          phase = 'over';
          host.playing?.(false);
          audio.end();
          host.score(round.score);
          refresh();
        }
      }
    }
    changed = false;
    return {round,previous,difficulty:profile.difficulty,ratio:reducedMotion() ? 1 : Math.min(1,elapsed / interval),
      burst:burst && burst.time < 175 ? {cell:burst.cell,progress:burst.time / 175} : undefined};
  },host.fail);
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    listeners.abort();
    signal.removeEventListener('abort',dispose);
    renderer.dispose();
    audio.dispose();
    root.remove();
  };
  signal.addEventListener('abort',dispose,{once:true});
  let abortBoot!: () => void;
  const aborted = new Promise<never>((_,reject) => {
    abortBoot = () => reject(signal.reason);
    signal.addEventListener('abort',abortBoot,{once:true});
  });
  host.loading(.5);
  try {
    await Promise.race([renderer.booted,aborted]);
    signal.throwIfAborted();
    host.loading(1);
    refresh();
  } catch (error) {
    dispose();
    throw error;
  } finally {signal.removeEventListener('abort',abortBoot);}
  return {
    managesPlayback:true,
    start:refresh,pause,resume,restart:startRound,
    exit() {host.playing?.(false);},
    input:{keyboard:true,touch:true},
    snapshot:() => ({...profile}),
    dispose,
  };
}
