import type { Game } from '../games';
import { defaultMusicMode, type MusicMode } from './modes';

type Track = { title:string; bpm:number; root:number; motif:readonly number[]; mode:'major'|'minor' };

const track = (title:string,bpm:number,root:number,mode:Track['mode'],motif:Track['motif']):Track=>({title,bpm,root,mode,motif});
export const playlists: Record<Game['id'], readonly Track[]> = {
  snake:[
    track('Cyan Courtyard',108,50,'minor',[0,2,4,3,2,0,5,4]),
    track('Silk and Circuits',118,52,'major',[4,2,1,2,5,4,3,0]),
    track('Lantern Serpent',104,47,'minor',[0,4,5,7,5,4,2,1]),
    track('Silk Alley',100,48,'minor',[5,3,4,1,0,2,4,6]),
  ],
  tictactoe:[
    track('Nine Square Thumri',99,55,'major',[0,1,2,4,2,1,4,5]),
    track('Chalk and Chimes',108,53,'major',[4,5,6,4,3,2,1,2]),
    track('Three in Rhythm',113,50,'minor',[0,2,1,4,3,2,6,4]),
    track('Checkerboard Chai',109,51,'minor',[2,4,2,0,1,3,0,4]),
  ],
  tetris:[
    track('Monsoon Mosaic',125,45,'minor',[0,3,2,5,4,5,6,2]),
    track('Falling Silk',118,52,'minor',[7,6,4,5,3,2,4,0]),
    track('Geometric Garba',131,53,'major',[0,0,4,5,2,4,6,5]),
    track('Stacked Bangles',127,54,'major',[5,2,3,5,7,4,6,4]),
  ],
  racing:[
    track('Coastal Express',138,48,'minor',[0,0,5,4,2,3,7,4]),
    track('Dhol at the Redline',147,50,'minor',[2,4,2,0,3,5,4,7]),
    track('Amber Flyover',130,47,'major',[0,4,6,5,7,4,3,2]),
    track('Festival Tunnel',126,48,'major',[7,5,4,2,5,7,2,0]),
  ],
  galaxy:[
    track('Orbit Jugalbandi',121,46,'minor',[0,4,7,6,3,4,5,2]),
    track('Comet Procession',132,49,'major',[4,5,7,5,2,4,1,0]),
    track('Nebula Dhol',141,45,'minor',[0,2,5,3,7,6,4,2]),
    track('Midnight Launch',137,46,'minor',[4,6,7,5,2,0,3,1]),
  ],
  maze:[
    track('Stepwell Echoes',91,47,'minor',[0,1,4,3,5,2,1,0]),
    track('Hidden Jharokha',101,49,'minor',[4,3,4,6,5,2,4,1]),
    track('Blue Passage',97,53,'major',[2,5,4,6,5,4,2,0]),
    track('Stone and Rain',93,54,'major',[6,4,2,0,3,4,1,2]),
  ],
  chess:[
    track('Ivory Mehfil',85,48,'major',[0,2,4,5,4,2,1,0]),
    track('Rook in the Rain',93,46,'minor',[0,3,1,4,6,4,2,0]),
    track('Queens at Dusk',88,54,'minor',[4,6,7,4,5,3,2,1]),
    track('Quiet Check',84,55,'minor',[3,1,4,5,2,1,3,0]),
  ],
  runner:[
    track('Sunrise Procession',134,51,'major',[0,2,4,2,7,5,4,5]),
    track('Marigold Sprint',143,48,'major',[2,4,6,4,5,7,4,2]),
    track('Rooftop Raas',137,50,'minor',[0,4,2,5,4,7,6,4]),
    track('Festival Skyline',133,51,'minor',[7,4,2,7,6,2,4,5]),
  ],
};

const intervals = {major:[0,2,4,6,7,9,11],minor:[0,1,3,5,7,8,11]};
const frequency = (note:number)=>440*2**((note-69)/12);

const arrangements: Record<MusicMode,{tempo:number;lead:OscillatorType;duration:number;bass:OscillatorType;drum:number;rhythm:number[];drums:number}> = {
  Arcade: { tempo:1.06, lead:'square', duration:.34, bass:'triangle', drum:77, rhythm:[0,4], drums:.82 },
  EDM: { tempo:1.10, lead:'sawtooth', duration:.65, bass:'sine', drum:65, rhythm:[0,2,4,6], drums:1 },
  Phonk: { tempo:.94, lead:'square', duration:.25, bass:'sawtooth', drum:49, rhythm:[0,3,6], drums:.87 },
  Ambient: { tempo:.78, lead:'sine', duration:1.85, bass:'sine', drum:65, rhythm:[], drums:0 },
  Cinematic: { tempo:.86, lead:'triangle', duration:1.08, bass:'sine', drum:52, rhythm:[0,6], drums:.62 },
  'Bollywood-inspired Party': { tempo:1, lead:'triangle', duration:.53, bass:'triangle', drum:78, rhythm:[0,5], drums:1 },
};

export async function renderTrack(song:Track,mode:MusicMode = defaultMusicMode) {
  const style=arrangements[mode];
  const rate=22050, beat=60/(song.bpm*style.tempo), beats=48;
  const offline=new OfflineAudioContext(1,Math.ceil((beats*beat+.42)*rate),rate);
  const mix=offline.createGain();
  mix.gain.value=.72;
  mix.connect(offline.destination);
  function tone(at:number,length:number,pitch:number,level:number,shape:OscillatorType,fall=1,glide=1,attack=.009) {
    const oscillator=offline.createOscillator();
    const envelope=offline.createGain();
    oscillator.type=shape;
    oscillator.frequency.setValueAtTime(pitch*glide,at);
    oscillator.frequency.exponentialRampToValueAtTime(pitch*fall,at+Math.min(length,.075));
    envelope.gain.setValueAtTime(.0001,at);
    envelope.gain.exponentialRampToValueAtTime(level,at+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001,at+length);
    oscillator.connect(envelope).connect(mix);
    oscillator.start(at);
    oscillator.stop(at+length);
  }
  // Original melodic phrases, plucked harmonics, drone, and tuned hand-drum pulses.
  for(let index=0;index<beats*2;index++) {
    const at=index*beat/2+.025;
    const section=Math.floor(index/16);
    const motifIndex=section%3===1 ? 7-index%8 : index%8;
    const degree=song.motif[motifIndex];
    const sparse=mode==='Ambient'||mode==='Cinematic';
    if(index%16!==15 && (sparse ? index%4===0 : index%2===0 || (index+section)%7!==0)) {
      const pitch=frequency(song.root+12+intervals[song.mode][degree%7]+(degree===7?12:0)+(section%3===2?12:0));
      const bright=style.lead==='square'||style.lead==='sawtooth';
      tone(at,beat*style.duration,pitch,bright?.053:.105,style.lead,1,sparse?1:.974,sparse?.16:.009);
      tone(at+.002,beat*.36,pitch*2,.032,'sine',1,.981);
      if(index%4===2)tone(at+beat*.72,beat*.26,pitch,.022,'triangle');
    }
    if(index%8===0) {
      tone(at,beat*3.65,frequency(song.root-12),mode==='Phonk'?.085:.16,style.bass,1,1,sparse?.22:.009);
      tone(at+.036,beat*3.6,frequency(song.root-5),.035,'sine');
    }
    if(style.rhythm.includes(index%8))tone(at,.25,style.drum,.27*style.drums,'sine',.55,1.6);
    else if(style.drums && index%8!==7 && (!sparse || index%4===0)) {
      tone(at,.12,index%2===0?190:265,.12*style.drums,'sine',.81,1.14);
      tone(at+.003,.067,mode==='Phonk'?824:562,.046*style.drums,'triangle',.82,1.2);
    }
  }
  return offline.startRendering();
}

export function chooseTrack(count:number,recent:readonly number[],shuffle:boolean,random=Math.random) {
  const eligible=Array.from({length:count},(_,index)=>index).filter(index=>!recent.slice(0,Math.min(2,count-1)).includes(index));
  if(shuffle)return eligible[Math.min(eligible.length-1,Math.floor(random()*eligible.length))];
  return eligible.find(index=>index>(recent[0]??-1))??eligible[0];
}
