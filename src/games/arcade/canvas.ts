import type { ArcadeAPI } from './session';

export function canvas2d(api:ArcadeAPI,width:number,height:number) {
  const canvas=document.createElement('canvas');
  canvas.className='arcade-board';
  canvas.width=width;canvas.height=height;
  api.stage.append(canvas);
  const context=canvas.getContext('2d');
  if(!context)throw new Error('This game needs a Canvas 2D context.');
  return {canvas,context};
}

export function pads(api:ArcadeAPI,controls:ReadonlyArray<readonly [string,()=>void]>) {
  const actions=document.createElement('div');
  actions.className='arcade-pads';
  for (const [label,work] of controls) {
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.addEventListener('click',()=>{if(api.active())work();},{signal:api.signal});
    actions.append(button);
  }
  api.root.append(actions);
}

export function bestOf(progress:unknown) {
  const value=(progress as {best?:unknown}|null)?.best;
  return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0 ? value : 0;
}
