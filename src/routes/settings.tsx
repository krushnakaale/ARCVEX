import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { dataSchema, defaultPreferences, themes, usePlayer, type PlayerData } from '../storage';
import { musicModes } from '../music/modes';

const themeLabels = {obsidian:'Obsidian',cyberpunk:'Cyberpunk',midnight:'Midnight',aurora:'Aurora',arctic:'Arctic',system:'System'};
type Preferences = PlayerData['preferences'];

export function Settings() {
  const data = usePlayer(state => state.data);
  const ready = usePlayer(state => state.ready);
  const update = usePlayer(state => state.update);
  const [message,setMessage] = useState('');
  const reset = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const preferences = data.preferences;
  const change = <K extends keyof Preferences>(key: K, value: Preferences[K]) =>
    update(player => ({...player,preferences:{...player.preferences,[key]:value}}));
  const checkbox = (label: string, key: { [K in keyof Preferences]: Preferences[K] extends boolean ? K : never }[keyof Preferences]) =>
    <label className="checkbox"><input type="checkbox" checked={preferences[key]} onChange={event => void change(key,event.target.checked)}/>{label}</label>;
  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'arcvex-profile.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  async function importData(file: File) {
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('Too large');
      const parsed = dataSchema.parse(JSON.parse(await file.text()));
      if (await update(() => parsed)) setMessage('Profile imported.');
    } catch { setMessage('Choose a valid ARCVEX profile export under 10 MB.'); }
  }
  return <section className="page"><h1>Settings</h1><fieldset className="settings" disabled={!ready}>
    <section><h2>Appearance</h2><label>Theme<select aria-label="Theme" value={preferences.theme} onChange={event => void change('theme',event.target.value as Preferences['theme'])}>{themes.map(theme => <option key={theme} value={theme}>{themeLabels[theme]}</option>)}</select></label></section>
    <section><h2>Accessibility</h2>{checkbox('Reduce motion','reducedMotion')}</section>
    <section><h2>Game audio</h2>
      <label><input type="checkbox" checked={preferences.musicEnabled} onChange={event=>void change('musicEnabled',event.target.checked)}/> Enable music</label>
      <label><input type="checkbox" checked={preferences.musicShuffle} onChange={event=>void change('musicShuffle',event.target.checked)}/> Shuffle music</label>
      <label>Music style<select value={preferences.musicMode} onChange={event=>void change('musicMode',event.target.value as Preferences['musicMode'])}>
        {musicModes.map(mode=><option key={mode}>{mode}</option>)}
      </select></label>
      <label>Music volume<input aria-label="Music volume" type="range" min="0" max="100" value={Math.round(preferences.musicVolume*100)} onChange={event=>void change('musicVolume',event.target.valueAsNumber/100)}/></label>
      <label>Effects volume<input aria-label="Effects volume" type="range" min="0" max="100" value={Math.round(preferences.effectsVolume*100)} onChange={event=>void change('effectsVolume',event.target.valueAsNumber/100)}/></label>
    </section>
    <section><h2>Storage</h2><p>Importing a profile replaces the current player data.</p><div className="inline wrap"><button onClick={exportData}>Export profile</button><button onClick={() => fileInput.current?.click()}>Import profile</button><input ref={fileInput} hidden type="file" accept=".json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) void importData(file); event.target.value = ''; }}/><button onClick={() => reset.current?.showModal()}>Reset preferences</button></div><p role="status">{message}</p></section>
    <section><h2>About</h2><Link to="/about">About ARCVEX</Link></section>
  </fieldset>
  <dialog aria-labelledby="reset-title" ref={reset}><h2 id="reset-title">Reset preferences?</h2><p>This restores the default theme and reduced-motion setting.</p><div className="inline wrap"><button autoFocus onClick={() => reset.current?.close()}>Cancel</button><button className="primary" onClick={async () => {
    reset.current?.close();
    if (await update(player => ({...player,preferences:{...player.preferences,theme:defaultPreferences.theme,reducedMotion:defaultPreferences.reducedMotion}}))) setMessage('Preferences reset.');
  }}>Reset</button></div></dialog></section>;
}
