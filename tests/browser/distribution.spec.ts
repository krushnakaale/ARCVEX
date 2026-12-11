import { expect,test } from '@playwright/test';

const fixture = 'http://localhost:4174';
const gameDetails = fixture + '/games/galaxy';

test('production catalog exposes no unpublished actions', async ({page,request}) => {
  await page.goto('/games/snake');
  await expect(page.getByRole('link',{name:'Play now',exact:true})).toBeVisible();
  await page.goto('/downloads');
  const download = await request.get('/game-builds/snake/1.0.0/windows-x64.json');
  if (download.headers()['content-type']?.includes('application/json')) {
    const metadata = await download.json();
    const file = await request.head(metadata.url);
    if (file.ok() && Number(file.headers()['content-length']) === metadata.bytes) {
      await expect(page.getByRole('link',{name:'Snake Evolution',exact:true})).toBeVisible();
    }
  }
  await page.goto('/play/unpublished');
  await expect(page.getByRole('heading',{name:'Game unavailable'})).toBeVisible();
});

test('fixture dialog recommends Android and exposes other platforms in a mobile sheet', async ({browser}) => {
  const context = await browser.newContext({userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/140.0 Mobile',viewport:{width:390,height:844}});
  try {
    const page = await context.newPage();
    await page.goto(gameDetails);
    await page.getByRole('button',{name:'Download',exact:true}).click();
    const dialog = page.getByRole('dialog',{name:'Download Galaxy Defender'});
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('combobox')).toHaveValue(/\.apk$/);
    await dialog.getByRole('combobox').selectOption({label:'Windows · x64 · MSI · 1.0.0'});
    await expect(dialog.getByRole('combobox')).toHaveValue(/\.msi$/);
    await dialog.getByText('File verification').click();
    await expect(dialog.getByText(/SHA-256 [a-f0-9]{64}/)).toBeVisible();
    expect(await dialog.evaluate(element => Math.round(element.getBoundingClientRect().bottom))).toBe(844);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await page.evaluate(() => sessionStorage.setItem('unsupported','yes'));
    await page.reload();
    await expect(page.getByRole('link',{name:'Play now'})).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Download',exact:true})).toBeVisible();
  } finally { await context.close(); }
});

test('verified offline update survives quota failure, works offline and can be removed', async ({page,context}) => {
  await page.goto(gameDetails);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.evaluate(() => (window as Window & {fixtureInstallPrevious:()=>Promise<void>}).fixtureInstallPrevious());
  await page.reload();
  await expect(page.getByText('Update Available',{exact:true})).toBeVisible();
  await page.evaluate(() => Object.defineProperty(navigator.storage,'estimate',{configurable:true,value:async () => ({quota:0,usage:0})}));
  await page.getByRole('button',{name:'Update offline game'}).click();
  await expect(page.getByText('There is insufficient storage for this game.')).toBeVisible();
  expect(await page.evaluate(() => caches.keys())).toContain('gameverse-offline:galaxy:0.9.0');
  await page.reload();
  await page.getByRole('button',{name:'Update offline game'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
  expect(await page.evaluate(() => caches.keys())).not.toContain('gameverse-offline:galaxy:0.9.0');
  await context.setOffline(true);
  expect(await page.evaluate(async () => (await fetch('/game-assets/galaxy/1.0.0/payload.txt')).text())).toBe('ARCVEX browser test fixture.');
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(page.getByRole('button',{name:'Pause'})).toBeVisible();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await expect(page).toHaveURL(gameDetails);
  await page.getByRole('button',{name:'Remove offline game'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toHaveCount(0);
  expect(await page.evaluate(() => caches.keys())).not.toContain('gameverse-offline:galaxy:1.0.0');
});

test('interrupted history and uncommitted cache recover on retry', async ({page}) => {
  await page.goto(gameDetails);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.evaluate(async () => {
    const staging = await caches.open('gameverse-offline:galaxy:1.0.0');
    await staging.put('/game-assets/galaxy/1.0.0/abandoned.txt',new Response('uncommitted'));
    sessionStorage.setItem('gameverse-transfer-history',JSON.stringify([{
      key:'offline:galaxy',gameId:'galaxy',label:'Offline installation',version:'1.0.0',status:'active',received:4,total:30,
    }]));
  });
  await page.goto(fixture + '/downloads');
  await expect(page.getByText(/transfer was interrupted/)).toBeVisible();
  await page.getByRole('button',{name:'Retry',exact:true}).click();
  await expect(page.getByText(/Installation completed/)).toBeVisible();
  expect(await page.evaluate(async () => Boolean(await (await caches.open('gameverse-offline:galaxy:1.0.0')).match('/game-assets/galaxy/1.0.0/abandoned.txt')))).toBe(false);
});

test('immersive runtime offers recovery, tracks a session and confirms dirty exit', async ({page}) => {
  await page.goto(gameDetails);
  await expect(page.getByRole('link',{name:'Play now'})).toBeVisible();
  await page.evaluate(() => {sessionStorage.setItem('fail-once','yes');window.scrollTo(0,150);});
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(150);
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(page.getByRole('navigation',{name:'Main navigation'})).toHaveCount(0);
  await expect(page.getByText('Fixture initialization failed.')).toBeVisible();
  await page.getByRole('button',{name:'Try again'}).click();
  await page.getByRole('button',{name:'Pause'}).click();
  await page.getByRole('button',{name:'Resume'}).click();
  await page.getByRole('button',{name:'Restart'}).click();
  await page.getByRole('button',{name:'Change fixture progress'}).click();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  const exitDialog = page.getByRole('dialog',{name:'Leave with unsaved progress?'});
  await expect(exitDialog).toBeVisible();
  await exitDialog.getByRole('button',{name:'Keep playing'}).click();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await exitDialog.getByRole('button',{name:'Leave game'}).click();
  await expect(page).toHaveURL(gameDetails);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(150);
  await page.goto(fixture + '/recent');
  await expect(page.getByRole('heading',{name:'Galaxy Defender',exact:true})).toBeVisible();
});
