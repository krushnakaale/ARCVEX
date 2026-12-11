export const renderQualities = ['Auto','Low','Medium','High','Ultra'] as const;
export type RenderQuality = typeof renderQualities[number];
type Preset = Exclude<RenderQuality,'Auto'>;

const resolutions: Record<Preset,number> = {Low:320,Medium:480,High:640,Ultra:800};
const lower: Record<Preset,Preset> = {Low:'Low',Medium:'Low',High:'Medium',Ultra:'High'};

export function adaptiveQuality(setWidth:(width:number)=>void, setDetail:(preset:Preset)=>void) {
  let selected:RenderQuality='Auto',preset:Preset='High';
  let sampleTime=0,samples=0,renderTime=0;

  function apply(next:Preset) {
    preset=next;
    setWidth(resolutions[next]);
    setDetail(next);
  }

  return {
    reset(selection:RenderQuality) {
      selected=selection;
      sampleTime=samples=renderTime=0;
      const compact=matchMedia('(pointer: coarse)').matches || innerWidth<700;
      apply(selection==='Auto'?(compact?'Medium':'High'):selection);
    },
    shouldRender(dt:number) {
      if(selected==='Auto'&&dt>0&&preset!=='Low'){
        sampleTime+=dt;
        samples++;
        if(sampleTime>=1.5){
          if(sampleTime/samples>.024)apply(lower[preset]);
          sampleTime=samples=0;
        }
      }
      if(preset!=='Low')return true;
      renderTime+=dt;
      if(renderTime<1/30)return false;
      renderTime%=1/30;
      return true;
    },
  };
}
