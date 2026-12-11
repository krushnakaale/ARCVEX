import { afterEach, expect, it, vi } from 'vitest';
import { adaptiveQuality } from '../../src/games/arcade/render-quality';

afterEach(() => vi.unstubAllGlobals());

it('lowers Auto after sustained slow frames and caps Low rendering without skipping simulation', () => {
  vi.stubGlobal('innerWidth',1440);
  vi.stubGlobal('matchMedia',()=>({matches:false}));
  const setWidth=vi.fn();
  const quality=adaptiveQuality(setWidth,()=>{});
  quality.reset('Auto');
  expect(setWidth).toHaveBeenLastCalledWith(640);

  for(let frame=0;frame<90;frame++)quality.shouldRender(1/25);
  expect(setWidth.mock.calls.flat()).toEqual([640,480,320]);

  quality.reset('Low');
  const rendered=Array.from({length:120},()=>quality.shouldRender(1/60)).filter(Boolean);
  expect(rendered).toHaveLength(60);
});
