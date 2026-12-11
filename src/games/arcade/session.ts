import runtime from '../arcade-version.json';
import type { GameHost, GameModule } from '../sdk';
import { snakeAudio } from '../snake/audio';
import style from './style.css?inline';

export type ArcadeAPI = {
  root: HTMLElement; stage: HTMLElement; setup: HTMLElement; stats: HTMLElement;
  signal: AbortSignal; reduced: () => boolean;
  active: () => boolean; pause: () => void;
  finish: (message:string, score?:number)=>void;
  sound: () => void; save: () => void;
  ambience: (frequency:number,intensity:number,shape:OscillatorType) => void;
};
type Logic = {
  reset:()=>void; input?:(key:string)=>boolean;
  frame?:(seconds:number)=>void; snapshot?:()=>object;
  dispose?:()=>void; restore?:()=>boolean;
};
type Options = {
  instructions:string;
  create:(api:ArcadeAPI, progress:unknown)=>Logic;
  supportsAudio?: boolean;
};

export function gameModule(options:Options): GameModule {
  return {
    version:runtime.version,
    async initialize(container:HTMLElement,host:GameHost,progress:unknown,outer:AbortSignal) {
      outer.throwIfAborted();
      const controller = new AbortController();
      const signal = controller.signal;
      const audio = snakeAudio(host.effectsVolume);
      const element = document.createElement('section');
      element.className = 'arcade-session';
      element.innerHTML = `<div class="arcade-stats" aria-live="polite"></div><div class="arcade-stage" tabindex="-1"></div>
        <div class="arcade-menu"><h2></h2><p></p><div class="arcade-setup"></div><button class="arcade-primary" type="button">Start game</button></div>
        <div class="arcade-toolbar"><button data-pause type="button">Pause</button><button data-restart type="button">Restart</button><button data-audio type="button">Sound</button></div>
        <p class="arcade-save" role="status"></p>`;
      const styles = document.createElement('style');
      styles.textContent = style;
      element.append(styles);
      container.append(element);
      const stage = element.querySelector<HTMLElement>('.arcade-stage')!;
      const setup = element.querySelector<HTMLElement>('.arcade-setup')!;
      const stats = element.querySelector<HTMLElement>('.arcade-stats')!;
      const menu = element.querySelector<HTMLElement>('.arcade-menu')!;
      const primary = menu.querySelector<HTMLButtonElement>('button')!;
      const pauseButton = element.querySelector<HTMLButtonElement>('[data-pause]')!;
      const restartButton = element.querySelector<HTMLButtonElement>('[data-restart]')!;
      const soundButton = element.querySelector<HTMLButtonElement>('[data-audio]')!;
      const saveNotice = element.querySelector<HTMLElement>('.arcade-save')!;
      const previous = progress && typeof progress === 'object' ? progress as Record<string,unknown> : {};
      let sound = typeof previous.sound === 'boolean' ? previous.sound : host.preferences.sound;
      let phase: 'ready'|'playing'|'paused'|'ended' = 'ready';
      let summary = '';
      let raf = 0;
      let time = 0;
      let disposed = false;
      let saves = Promise.resolve();
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const audioSupported = options.supportsAudio !== false && typeof AudioContext === 'function';
      audio.setEnabled(audioSupported && sound);

      function refresh() {
        element.dataset.phase = phase;
        menu.hidden = phase === 'playing';
        stage.inert = phase !== 'playing';
        setup.hidden = phase !== 'ready' && phase !== 'ended';
        menu.querySelector('h2')!.textContent = phase === 'ended' ? summary : phase === 'paused' ? 'Paused' : 'Ready to play?';
        menu.querySelector('p')!.textContent = phase === 'ready' ? options.instructions : '';
        primary.textContent = phase === 'paused' ? 'Resume game' : phase === 'ended' ? 'Play again' : 'Start game';
        pauseButton.hidden = phase !== 'playing';
        restartButton.hidden = phase !== 'playing' && phase !== 'paused';
        soundButton.hidden = !audioSupported;
        soundButton.textContent = sound ? 'Sound on' : 'Sound off';
        soundButton.setAttribute('aria-pressed',String(sound));
      }
      const snapshot = () => ({...logic.snapshot?.(),sound});
      function persist() {
        const data = snapshot();
        host.setDirty(true);
        saves = saves.catch(()=>{}).then(()=>host.save(data));
        void saves.then(()=> {saveNotice.textContent = '';}).catch(()=> {saveNotice.textContent = 'Progress could not be saved.';});
      }
      function loop(now:number) {
        if (phase !== 'playing' || disposed) return;
        try {logic.frame?.(time ? Math.min((now-time)/1000,.05) : 0);}
        catch (error) { host.fail(error); return; }
        time = now;
        if (phase === 'playing' && !disposed) raf = requestAnimationFrame(loop);
      }
      function activate(reset:boolean) {
        cancelAnimationFrame(raf);
        audio.unlock();
        audio.button();
        phase = 'playing';
        if (reset) {logic.reset();host.roundStarted?.();}
        time = 0;
        host.playing?.(true);
        refresh();
        stage.focus({preventScroll:true});
        if (logic.frame) raf = requestAnimationFrame(loop);
      }
      function pause() {
        if (phase !== 'playing') return;
        phase = 'paused';
        cancelAnimationFrame(raf);
        audio.silence();
        host.playing?.(false);
        refresh();
      }
      function finish(message:string, score?:number) {
        if (phase !== 'playing') return;
        summary = message;
        phase = 'ended';
        cancelAnimationFrame(raf);
        audio.silence();
        host.playing?.(false);
        if (score !== undefined) host.score(score);
        audio.end();
        refresh();
        persist();
      }
      let logic: Logic;
      try {
        logic = options.create({root:element,stage,setup,stats,signal,
          reduced:()=>motion.matches || document.documentElement.dataset.motion === 'reduced',
          active:()=>phase === 'playing',pause,finish,sound:()=>audio.food(),save:persist,
          ambience:(frequency,intensity,shape)=>{
            if(phase==='playing')audio.ambience(frequency,intensity,shape);
          }},progress);
      } catch (error) {
        controller.abort();audio.dispose();element.remove();throw error;
      }
      const listen = {signal};
      primary.addEventListener('click',()=>activate(phase !== 'paused'),listen);
      pauseButton.addEventListener('click',pause,listen);
      restartButton.addEventListener('click',()=>activate(true),listen);
      soundButton.addEventListener('click',()=>{
        sound = !sound;audio.setEnabled(sound);audio.unlock();audio.button();refresh();persist();
      },listen);
      document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();},listen);
      document.addEventListener('keydown',event=>{
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target instanceof Element && event.target.closest('dialog, select, input, textarea, [contenteditable]'))) return;
        if (event.key === 'Escape' && phase === 'playing') {event.preventDefault();pause();return;}
        if (phase === 'playing' && logic.input?.(event.key.toLowerCase())) event.preventDefault();
      },listen);

      function dispose() {
        if (disposed) return;
        disposed = true;
        cancelAnimationFrame(raf);
        outer.removeEventListener('abort',dispose);
        controller.abort();
        try {logic.dispose?.();} finally {audio.dispose();element.remove();}
      }

      outer.addEventListener('abort',dispose,{once:true});
      return {
        managesPlayback:true,input:{keyboard:true,touch:true,mouse:true},
        start() {
          host.loading(1);
          if (logic.restore?.()) {phase = 'paused'; refresh();}
          else refresh();
        },
        pause,resume:()=>{if(phase==='paused')activate(false);},restart:()=>activate(true),
        exit:pause,snapshot,dispose,
      };
    },
  };
}
