export function snakeAudio() {
  let context: AudioContext | undefined;
  let enabled = false;

  function play(notes: readonly number[], duration:number) {
    if (!enabled || context?.state !== 'running') return;
    const audio = context;
    notes.forEach((frequency,index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + index * duration * .72;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.001,start);
      gain.gain.exponentialRampToValueAtTime(.065,start + .012);
      gain.gain.exponentialRampToValueAtTime(.001,start + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
      oscillator.onended = () => {oscillator.disconnect();gain.disconnect();};
    });
  }

  return {
    setEnabled(value:boolean) { enabled = value; },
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
    dispose() { if (context) void context.close().catch(() => {}); },
  };
}
