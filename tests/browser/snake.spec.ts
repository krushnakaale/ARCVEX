import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const score = (page:Page) => page.getByLabel('Current score',{exact:true});
const high = (page:Page) => page.getByLabel('High score',{exact:true});
const heading = (page:Page) => page.locator('.snake-overlay h2');
const canvas = (page:Page) => page.locator('.snake-canvas canvas');

async function head(page:Page) {
  return canvas(page).evaluate((element:HTMLCanvasElement) => {
    const {width,height} = element;
    const image = element.getContext('2d')!.getImageData(0,0,width,height).data;
    for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
      const offset = (y*width+x)*4;
      if (image[offset] === 119 && image[offset+1] === 235 && image[offset+2] === 250) {
        return {x:Math.floor(x/24),y:Math.floor(y/24)};
      }
    }
    return {x:-1,y:-1};
  });
}

test('Snake uses the SDK, saves scores, handles keyboard and cleans up repeated sessions',async ({page}) => {
  const runtimeRequests:string[] = [];
  const errors:string[] = [];
  page.on('request',request => {if (request.url().includes('/game-assets/snake/')) runtimeRequests.push(request.url());});
  page.on('pageerror',error => errors.push(error.message));
  await page.goto('/games/snake');
  await expect(page.getByRole('link',{name:'Play now'})).toBeVisible();
  expect(runtimeRequests).toHaveLength(0);
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(heading(page)).toHaveText('Ready to play?');
  expect(runtimeRequests.length).toBeGreaterThan(0);
  await page.clock.install();
  await page.getByRole('combobox',{name:'Difficulty',exact:true}).selectOption('Easy');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.keyboard.press('ArrowLeft');
  await page.clock.runFor(620);
  await expect(score(page)).toHaveText('10');
  await page.keyboard.press('Space');
  await expect(heading(page)).toHaveText('Paused');
  const stopped = await head(page);
  await page.clock.runFor(750);
  expect(await head(page)).toEqual(stopped);
  await page.keyboard.press('Space');
  await page.keyboard.press('w');
  await page.clock.runFor(390);
  expect((await head(page)).y).toBeLessThan(stopped.y);
  await page.keyboard.press('Escape');
  await expect(heading(page)).toHaveText('Paused');
  await page.getByRole('button',{name:'Restart',exact:true}).click();
  await expect(score(page)).toHaveText('0');
  await page.clock.runFor(2100);
  await expect(heading(page)).toHaveText('Game over');
  await expect(high(page)).not.toHaveText('0');
  await page.getByRole('combobox',{name:'Difficulty',exact:true}).selectOption('Hard');
  await page.getByRole('button',{name:'Play again'}).click();
  await page.clock.runFor(430);
  await expect(score(page)).not.toHaveText('0');
  await page.getByRole('button',{name:'Sound on',exact:true}).click();
  await expect(page.getByRole('button',{name:'Sound off',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await expect(page).toHaveURL(/games\/snake$/);
  await expect(canvas(page)).toHaveCount(0);
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(high(page)).not.toHaveText('0');
  await expect(page.getByRole('combobox',{name:'Difficulty',exact:true})).toHaveValue('Hard');
  await expect(page.getByRole('button',{name:'Sound off',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await expect(canvas(page)).toHaveCount(0);
  await page.goto('/leaderboard');
  await expect(page.locator('.data-list').first().getByRole('listitem').first()).toContainText('Snake Evolution');
  expect(errors).toEqual([]);
});

test('mobile swipe and directional buttons steer the canvas in portrait and landscape',async ({browser,baseURL}) => {
  const context = await browser.newContext({viewport:{width:320,height:640},isMobile:true,hasTouch:true});
  try {
    const page = await context.newPage();
    await page.goto(baseURL + '/play/snake');
    await expect(canvas(page)).toBeVisible();
    await page.clock.install();
    await page.getByRole('combobox',{name:'Difficulty',exact:true}).selectOption('Easy');
    await page.getByRole('button',{name:'Start game'}).tap();
    const box = (await canvas(page).boundingBox())!;
    const client = await context.newCDPSession(page);
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-50}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.clock.runFor(380);
    expect((await head(page)).y).toBeLessThan(9);
    const before = await head(page);
    await page.getByRole('button',{name:'Move left',exact:true}).tap();
    await page.clock.runFor(350);
    expect((await head(page)).x).toBeLessThan(before.x);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    await page.setViewportSize({width:740,height:390});
    await expect(page.getByRole('button',{name:'Move right',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Pause',exact:true}).tap();
    await expect(heading(page)).toHaveText('Paused');
    await page.getByRole('button',{name:'Resume game',exact:true}).tap();
    await expect(heading(page)).toBeHidden();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(740);
  } finally {await context.close();}
});

test('real Snake assets install, play and save offline, then remove cleanly',async ({page,context}) => {
  await page.goto('/games/snake');
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await page.evaluate(() => Object.defineProperty(navigator.storage,'estimate',{
    configurable:true,value:async () => ({quota:0,usage:0}),
  }));
  await page.getByRole('button',{name:'Install for offline'}).click();
  await expect(page.getByText('There is insufficient storage for this game.')).toBeVisible();
  await page.reload();
  await page.getByRole('button',{name:'Install for offline'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link',{name:'Play now'}).click();
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(high(page)).not.toHaveText('0');
  await expect(heading(page)).toHaveText('Game over');
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(high(page)).not.toHaveText('0');
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await page.getByRole('button',{name:'Remove offline game'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Play now'})).toHaveCount(0);
});

test('standalone build runs Snake and keeps its high score without ARCVEX',async ({page}) => {
  const url = 'http://localhost:4174/snake-standalone/index.html';
  await page.goto(url);
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(high(page)).not.toHaveText('0');
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await expect(canvas(page)).toHaveCount(0);
  await page.reload();
  await expect(high(page)).not.toHaveText('0');
  await expect(page).toHaveTitle('Snake Evolution');
});

test('captures actual desktop and mobile rounds',async ({browser,baseURL}) => {
  for (const [device,width,height] of [['desktop',1440,900],['mobile',390,844]] as const) {
    const context = await browser.newContext({viewport:{width,height},hasTouch:device === 'mobile'});
    try {
      const page = await context.newPage();
      await page.goto(baseURL + '/play/snake');
      await page.clock.install();
      await page.getByRole('button',{name:'Start game'}).click();
      await page.clock.runFor(480);
      await expect(score(page)).not.toHaveText('0');
      await page.screenshot({path:`docs/screenshots/snake-${device}.png`,animations:'disabled'});
    } finally {await context.close();}
  }
});

test('Snake launches directly and stays playable across all six themes',async ({page}) => {
  for (const theme of ['obsidian','cyberpunk','midnight','aurora','arctic','system']) {
    await page.goto('/settings');
    await page.getByLabel('Theme',{exact:true}).selectOption(theme);
    await page.goto('/play/snake');
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    await page.getByRole('button',{name:'Start game'}).click();
    await expect(score(page)).not.toHaveText('0');
    await page.getByRole('button',{name:'Exit',exact:true}).click();
    await expect(canvas(page)).toHaveCount(0);
  }
});

test('published Windows EXE downloads and matches its release manifest',async ({page,request}) => {
  const response = await request.get('/game-builds/snake/1.0.0/windows-x64.json');
  test.skip(!response.headers()['content-type']?.includes('application/json'),'Native artifact is absent.');
  const metadata = await response.json();
  const executable = await request.head(metadata.url);
  test.skip(!executable.ok() || Number(executable.headers()['content-length']) !== metadata.bytes,'Native artifact is absent.');
  await page.goto('/games/snake');
  await page.getByRole('button',{name:'Download',exact:true}).click();
  const dialog = page.getByRole('dialog',{name:'Download Snake Evolution'});
  await expect(dialog.getByRole('combobox')).toHaveValue(metadata.url);
  await expect(dialog.getByRole('option')).toHaveCount(1);
  await dialog.getByText('File verification').click();
  await expect(dialog.getByText(metadata.sha256,{exact:false})).toBeVisible();
  const awaited = page.waitForEvent('download');
  await dialog.getByRole('button',{name:'Download file'}).click();
  const download = await awaited;
  expect(download.suggestedFilename()).toBe('Snake-Evolution.exe');
  const stream = await download.createReadStream();
  const digest = createHash('sha256');
  let bytes = 0;
  for await (const chunk of stream) { bytes += chunk.length; digest.update(chunk); }
  expect(bytes).toBe(metadata.bytes);
  expect(digest.digest('hex')).toBe(metadata.sha256);
});
