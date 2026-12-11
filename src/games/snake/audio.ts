export function snakeAudio(volume:()=>number=()=>1) {
  let context: AudioContext | undefined;
  let ambience: { oscillator: OscillatorNode; gain: GainNode; lastUpdate: number; audible: boolean } | undefined;
  let enabled = false;

  function play(notes: readonly number[], duration:number) {
    const level=volume();
    if (!enabled || level <= 0 || context?.state !== 'running') return;
    const audio = context;
    notes.forEach((frequency,index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + index * duration * .72;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.001,start);
      gain.gain.exponentialRampToValueAtTime(Math.max(.001,.065*level),start + .012);
      gain.gain.exponentialRampToValueAtTime(.001,start + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
      oscillator.onended = () => {oscillator.disconnect();gain.disconnect();};
    });
  }

  function silence() {
    if (!ambience?.audible || !context) return;
    ambience.audible=false;
    ambience.gain.gain.setTargetAtTime(0,context.currentTime,.025);
  }

  return {
    setEnabled(value:boolean) {
      enabled = value;
      if (!enabled) silence();
    },
    unlock() {
      if (!enabled || typeof AudioContext !== 'function') return;
      try {
        context ??= new AudioContext();
        if (context.state === 'suspended') void context.resume().catch(() => {});
      } catch { /* Sound remains optional on browsers without usable audio. */ }
    },
    button() { play([430],.055); },
    food() { play([540,760],.1); },
    end() { play([340,215],.17); },
    ambience(frequency:number, intensity:number, shape:OscillatorType) {
      const audio=context;
      const level=intensity*volume();
      if (!enabled || audio?.state!=='running' || level<=0) {silence();return;}
      if (!ambience) {
        const oscillator=audio.createOscillator();
        const gain=audio.createGain();
        gain.gain.value=0;
        oscillator.type=shape;
        oscillator.frequency.value=frequency;
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start();
        ambience={oscillator,gain,lastUpdate:-1,audible:false};
      }
      if (ambience.audible && audio.currentTime-ambience.lastUpdate<.075) return;
      ambience.lastUpdate=audio.currentTime;
      ambience.audible=true;
      ambience.oscillator.frequency.setTargetAtTime(frequency,audio.currentTime,.04);
      ambience.gain.gain.setTargetAtTime(level,audio.currentTime,.04);
    },
    silence,
    dispose() { if (context) void context.close().catch(() => {}); },
  };
}
