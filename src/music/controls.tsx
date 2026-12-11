import { useSyncExternalStore } from 'react';
import { usePlayer } from '../storage';
import type { createMusicPlayer } from './player';

type Player=ReturnType<typeof createMusicPlayer>;
export function MusicControls({player,legacy}: {player:Player;legacy:boolean}) {
  const prefs=usePlayer(state=>state.data.preferences);
  const update=usePlayer(state=>state.update);
  const music=useSyncExternalStore(player.subscribe,player.getSnapshot);
  const change=<K extends 'musicEnabled'|'musicVolume'|'musicShuffle'|'effectsVolume'>(key:K,value:typeof prefs[K])=>
    void update(data=>({...data,preferences:{...data.preferences,[key]:value}}));
  const trackControls=prefs.musicEnabled&&(Boolean(music.title)&&(music.status==='playing'||music.status==='loading'||music.status==='paused'));
  return <section className="game-audio" aria-label="Game audio">
    {player.available()?<>
      <p className="track-name" role="status">{prefs.musicEnabled
        ? music.status==='unavailable' ? 'Music unavailable' : music.title||'Music starts with gameplay'
        : 'Music off'}</p>
      <div className="inline wrap">
        <button type="button" aria-pressed={prefs.musicEnabled} onClick={()=>change('musicEnabled',!prefs.musicEnabled)}>{prefs.musicEnabled?'Music on':'Music off'}</button>
        {trackControls&&<><button type="button" onClick={player.previous}>Previous track</button><button type="button" onClick={player.next}>Next track</button></>}
        {prefs.musicEnabled&&<button type="button" aria-pressed={prefs.musicShuffle} onClick={()=>change('musicShuffle',!prefs.musicShuffle)}>Shuffle</button>}
        {prefs.musicEnabled&&(music.status==='blocked'||music.status==='unavailable')&&<button type="button" onClick={player.retry}>Retry music</button>}
      </div>
      <label>Music volume<input aria-label="Music volume" type="range" min="0" max="100" value={Math.round(prefs.musicVolume*100)} onChange={event=>change('musicVolume',event.target.valueAsNumber/100)}/></label>
    </>:<p>Music is unavailable in this browser.</p>}
    {legacy?<p>Update the offline game to adjust sound-effect volume.</p>:<label>Effects volume<input aria-label="Effects volume" type="range" min="0" max="100" value={Math.round(prefs.effectsVolume*100)} onChange={event=>change('effectsVolume',event.target.valueAsNumber/100)}/></label>}
  </section>;
}
