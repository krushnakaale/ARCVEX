import type { Game } from '../games';
import { chooseTrack, playlists, renderTrack } from './tracks';
import type { MusicMode } from './modes';

export type MusicPreferences = { musicEnabled:boolean; musicVolume:number; musicShuffle:boolean; musicMode?:MusicMode };
type State = { title:string; status:'idle'|'loading'|'playing'|'paused'|'blocked'|'unavailable' };
type Voice = { source:AudioBufferSourceNode; gain:GainNode; started:number; offset:number };

export function createMusicPlayer(id:Game['id'],initial:MusicPreferences) {
  const list=playlists[id], key='arcvex-music-recent:'+id;
  let preferences=initial, context:AudioContext|undefined, volume:GainNode|undefined, voice:Voice|undefined;
  let active=false, began=false, generation=0, index=-1, offset=0;
  let buffer: { index:number; mode?:MusicMode; data:AudioBuffer }|undefined;
  let state:State={title:'',status:'idle'};
  let recent:number[]=[];
  const listeners=new Set<()=>void>();
  try {
    const parsed:unknown=JSON.parse(sessionStorage.getItem(key)??'[]');
    if(Array.isArray(parsed))recent=[...new Set(parsed.filter((value):value is number=>Number.isInteger(value)&&value>=0&&value<list.length))].slice(0,2);
  } catch { /* Recent tracks still work in memory. */ }

  function status(value:State['status']) {
    state={title:index<0?'':list[index].title,status:value};
    listeners.forEach(listener=>listener());
  }
  function quiet() {
    if(!voice)return;
    const old=voice;voice=undefined;
    old.source.onended=null;
    old.source.stop();
    old.source.disconnect();old.gain.disconnect();
  }
  async function fade() {
    const old=voice,audio=context;
    if(!old||!audio)return;
    old.source.onended=null;
    old.gain.gain.cancelScheduledValues(audio.currentTime);
    old.gain.gain.setTargetAtTime(0,audio.currentTime,.04);
    await new Promise(resolve=>setTimeout(resolve,160));
    if(voice===old)quiet();
  }
  function pause() {
    generation++;
    if(voice&&context)offset=voice.offset+Math.max(0,context.currentTime-voice.started);
    quiet();
    status(began?'paused':'idle');
  }
  function remember() {
    recent=[index,...recent.filter(item=>item!==index)].slice(0,2);
    try {sessionStorage.setItem(key,JSON.stringify(recent));} catch { /* Continue without storage. */ }
  }
  async function play(switching=false) {
    if(!active||!preferences.musicEnabled)return;
    const request=++generation;
    if(index<0)index=chooseTrack(list.length,recent,preferences.musicShuffle);
    const current=index;
    const mode=preferences.musicMode;
    status('loading');
    try {
      if(!context) {
        context=new AudioContext();
        volume=context.createGain();
        volume.gain.value=preferences.musicVolume;
        volume.connect(context.destination);
      }
      const audio=context;
      if(audio.state!=='running')await audio.resume();
      if(request!==generation)return;
      if(switching&&voice) {
        await fade();
        if(request!==generation)return;
      }
      quiet();
      const data=buffer?.index===current&&buffer.mode===mode?buffer.data:await renderTrack(list[current],mode);
      if(request!==generation)return;
      buffer={index:current,mode,data};
      const source=audio.createBufferSource(), gain=audio.createGain();
      source.buffer=data;
      source.connect(gain).connect(volume!);
      const now=audio.currentTime;
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(1,now+.25);
      const start=offset<data.duration?offset:0;
      // Fade the tail before the next source starts. Only one voice exists at a time.
      const ending=now+data.duration-start;
      if(ending-now>.5) {
        gain.gain.setValueAtTime(1,ending-.23);
        gain.gain.linearRampToValueAtTime(0,ending);
      }
      source.onended=()=>{
        if(voice?.source!==source)return;
        voice=undefined;source.disconnect();gain.disconnect();
        change(1);
      };
      source.start(now,start);
      voice={source,gain,started:now,offset:start};
      remember();
      status('playing');
    } catch(error) {
      if(request!==generation)return;
      quiet();
      status(error instanceof DOMException&&error.name==='NotAllowedError'?'blocked':'unavailable');
    }
  }
  function change(direction:number) {
    const history=index<0?recent:[index,...recent.filter(item=>item!==index)];
    index=direction<0?(index+list.length-1)%list.length:chooseTrack(list.length,history,preferences.musicShuffle);
    offset=0;
    if(active)void play(true);else status('paused');
  }
  return {
    available:()=>typeof AudioContext==='function'&&typeof OfflineAudioContext==='function',
    subscribe(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener);};},
    getSnapshot:()=>state,
    preferences(next:MusicPreferences){
      const enabled=preferences.musicEnabled;
      const modeChanged=preferences.musicMode!==next.musicMode;
      preferences=next;
      if(volume&&context)volume.gain.setTargetAtTime(next.musicVolume,context.currentTime,.04);
      if(enabled&&!next.musicEnabled)pause();
      if(next.musicEnabled&&active&&(!enabled||modeChanged)) {
        if(modeChanged)offset=0;
        void play(modeChanged);
      }
    },
    playback(playing:boolean){
      if(active===playing)return;
      active=playing;
      if(playing) {
        began=true;
        if(preferences.musicEnabled)void play();
        else status('paused');
      } else pause();
    },
    round(){if(began&&preferences.musicEnabled)change(1);else {index=-1;offset=0;}},
    next(){if(began&&preferences.musicEnabled)change(1);},
    previous(){if(began&&preferences.musicEnabled)change(-1);},
    retry(){if(active&&preferences.musicEnabled)void play();},
    async leave(){
      active=false;generation++;await fade();
    },
    stop(){
      active=false;began=false;generation++;quiet();
      if(context)void context.close().catch(()=>{});
      context=undefined;volume=undefined;buffer=undefined;index=-1;offset=0;
      status('idle');
    },
  };
}
