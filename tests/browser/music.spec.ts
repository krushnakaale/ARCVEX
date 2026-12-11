import {expect,test,type Page} from '@playwright/test';

async function instrument(page:Page,short=false){
  await page.addInitScript(short=>{
    const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
    let voices=0,max=0,starts=0,effects=0;
    const oscillator=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){
      document.documentElement.dataset.effectNotes=String(++effects);
      return oscillator.call(this);
    };
    const active=new WeakSet<AudioBufferSourceNode>();
    function sync(){
      document.documentElement.dataset.nowVoices=String(voices);
      document.documentElement.dataset.maxVoices=String(max);
      document.documentElement.dataset.voiceStarts=String(starts);
    }
    function release(node:AudioBufferSourceNode){
      if(active.delete(node)){voices--;sync();}
    }
    AudioBufferSourceNode.prototype.start=function(when=0,offset=0,duration?:number){
      if(short)start.call(this,when,offset,.75);
      else if(duration===undefined)start.call(this,when,offset);
      else start.call(this,when,offset,duration);
      active.add(this);voices++;max=Math.max(max,voices);starts++;sync();
      if(this.buffer){
        const samples=this.buffer.getChannelData(0).subarray(0,4096);
        const energy=samples.reduce((sum,sample)=>sum+sample*sample,0);
        document.documentElement.dataset.musicSample=this.buffer.length+':'+energy.toFixed(4);
      }
      this.addEventListener('ended',()=>release(this),{once:true});
    };
    AudioBufferSourceNode.prototype.stop=function(when=0){
      stop.call(this,when);
      if(!when||when<=this.context.currentTime)release(this);
    };
  },short);
}

test('each soundtrack style renders a distinct arrangement',async ({page})=>{
  await instrument(page);
  const arrangements=new Set<string>();
  for(const mode of ['Arcade','EDM','Phonk','Ambient','Cinematic','Bollywood-inspired Party']){
    await page.goto('/settings');
    await page.getByRole('checkbox',{name:'Enable music'}).check();
    await page.getByRole('combobox',{name:'Music style'}).selectOption(mode);
    await page.evaluate(()=>sessionStorage.removeItem('arcvex-music-recent:tictactoe'));
    await page.goto('/play/tictactoe');
    await page.getByRole('button',{name:'Start game'}).click();
    await expect(page.getByRole('region',{name:'Game audio'}).getByRole('status')).toHaveText('Nine Square Thumri');
    const root=page.locator('html');
    await expect(root).toHaveAttribute('data-now-voices','1');
    arrangements.add((await root.getAttribute('data-music-sample'))!);
    await page.getByRole('button',{name:'Exit',exact:true}).click();
  }
  expect(arrangements.size).toBe(6);
});

test('music starts with gameplay, switches without overlap, restores preferences and rotates across sessions',async ({page})=>{
  await instrument(page);
  await page.goto('/settings');
  await page.getByRole('checkbox',{name:'Enable music'}).check();
  await page.getByRole('slider',{name:'Music volume'}).fill('24');
  await page.getByRole('slider',{name:'Effects volume'}).fill('56');
  await page.getByRole('combobox',{name:'Music style'}).selectOption('Phonk');
  await page.reload();
  await expect(page.getByRole('checkbox',{name:'Enable music'})).toBeChecked();
  await expect(page.getByRole('slider',{name:'Music volume'})).toHaveValue('24');
  await expect(page.getByRole('slider',{name:'Effects volume'})).toHaveValue('56');
  await expect(page.getByRole('combobox',{name:'Music style'})).toHaveValue('Phonk');
  await page.goto('/play/tetris');
  const panel=page.getByRole('region',{name:'Game audio'});
  const title=panel.getByRole('status');
  await expect(title).toHaveText('Music starts with gameplay');
  await expect(page.locator('html')).not.toHaveAttribute('data-voice-starts',/./);
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
  await expect(title).toHaveText('Monsoon Mosaic');
  await panel.getByRole('button',{name:'Next track'}).click();
  await expect(title).toHaveText('Falling Silk');
  await expect(page.locator('html')).toHaveAttribute('data-voice-starts','2');
  await panel.getByRole('button',{name:'Previous track'}).click();
  await expect(title).toHaveText('Monsoon Mosaic');
  await expect(page.locator('html')).toHaveAttribute('data-voice-starts','3');
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','0');
  await page.getByRole('button',{name:'Resume game'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
  const beforeRestart=Number(await page.locator('html').getAttribute('data-voice-starts'));
  await page.getByRole('button',{name:'Restart',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-voice-starts',String(beforeRestart+1));
  await expect(title).not.toHaveText('Monsoon Mosaic');
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
  await expect(page.locator('html')).toHaveAttribute('data-max-voices','1');
  const last=await title.textContent();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','0');
  await page.getByRole('link',{name:'Play now'}).click();
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
  await expect(title).not.toHaveText(last!);
  await panel.getByRole('button',{name:'Music on'}).click();
  await expect(title).toHaveText('Music off');
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','0');
  await panel.getByRole('button',{name:'Music off'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
  await panel.getByRole('button',{name:'Shuffle'}).click();
  await expect(panel.getByRole('button',{name:'Shuffle'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await page.goto('/play/tictactoe');
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
  await expect(title).toHaveText(/Nine Square Thumri|Chalk and Chimes|Three in Rhythm|Checkerboard Chai/);
  await expect(panel.getByRole('button',{name:'Shuffle'})).toHaveAttribute('aria-pressed','true');
  const effectCount=()=>page.locator('html').evaluate(node=>Number(node.dataset.effectNotes??0));
  await panel.getByRole('slider',{name:'Effects volume'}).fill('0');
  const muted=await effectCount();
  await page.getByRole('button',{name:'Square 5: empty'}).click();
  expect(await effectCount()).toBe(muted);
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
  await panel.getByRole('slider',{name:'Effects volume'}).fill('56');
  await page.locator('.ttt-board button[data-mark=""]').first().click();
  await expect.poll(effectCount).toBeGreaterThan(muted);
});

test('installed music plays offline and advances on a real source end in a mobile theme',async ({page,context})=>{
  await instrument(page,true);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/settings');
  await page.getByRole('combobox',{name:'Theme'}).selectOption('arctic');
  await page.getByRole('combobox',{name:'Music style'}).selectOption('Ambient');
  await page.getByRole('checkbox',{name:'Enable music'}).check();
  await page.goto('/games/tictactoe');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByRole('button',{name:'Install for offline'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link',{name:'Play now'}).click();
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.getByRole('region',{name:'Game audio'}).getByRole('status')).toHaveText('Nine Square Thumri');
  await expect(page.locator('html')).toHaveAttribute('data-voice-starts',/^[2-9]/);
  await expect(page.locator('html')).toHaveAttribute('data-max-voices','1');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','0');
});

test('a previous offline runtime remains playable with a clear effects-volume limitation',async ({page,context})=>{
  await instrument(page);
  await page.goto('/games/tictactoe');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.evaluate(async ()=>{
    const path='/game-assets/tictactoe/1.0.0/runtime.js';
    const source='export const module={version:"1.0.0",async initialize(container,host){const button=document.createElement("button");button.textContent="Start game";button.onclick=()=>host.playing(true);container.append(button);return {managesPlayback:true,input:{keyboard:true,touch:true},start(){},pause(){},resume(){},restart(){},exit(){},dispose(){button.remove()}}}};';
    const bytes=new TextEncoder().encode(source);
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const sha256=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('');
    const cache=await caches.open('gameverse-offline:tictactoe:1.0.0');
    await cache.put(path,new Response(source,{headers:{'content-type':'application/javascript'}}));
    await cache.put('/game-assets/tictactoe/1.0.0/.installed',Response.json({
      gameId:'tictactoe',version:'1.0.0',releaseNotes:'Previous runtime fixture',assets:[{url:path,bytes:bytes.length,sha256}],
    }));
  });
  await page.reload();
  await context.setOffline(true);
  await page.getByRole('link',{name:'Play now',exact:true}).click();
  const panel=page.getByRole('region',{name:'Game audio'});
  await expect(panel).toContainText('Update the offline game to adjust sound-effect volume.');
  await expect(panel.getByRole('slider',{name:'Effects volume'})).toHaveCount(0);
  await panel.getByRole('button',{name:'Music off'}).click();
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-now-voices','1');
});
