import { mkdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const widths = [320,360,375,390,414,480,768,1024,1280,1440,1920,2560];
const routes = [
  ['/','Galaxy Defender'],['/explore','Explore'],['/library','Game library'],['/favorites','Favorites'],
  ['/recent','Recently played'],['/leaderboard','Leaderboard'],['/achievements','Achievements'],['/profile','Player profile'],
  ['/settings','Settings'],['/about','About ARCVEX'],
  ['/games/snake','Snake Evolution'],['/games/tictactoe','AI Tic Tac Toe'],['/games/tetris','Tetris Reloaded'],
  ['/games/racing','Turbo Racing'],['/games/galaxy','Galaxy Defender'],['/games/maze','Maze Escape 3D'],
  ['/games/chess','Chess Intelligence'],['/games/runner','Infinite Runner 3D'],
];

test('catalog search, filters, list mode, carousel and navigation', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button',{name:'Next game'}).click();
  await expect(page.getByRole('heading',{name:'Turbo Racing',level:1})).toBeVisible();
  await page.getByRole('link',{name:'View game'}).click();
  await expect(page).toHaveURL(/games\/racing$/);
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Game library'}).click();
  await page.getByLabel('Dimension').selectOption('3D');
  await page.getByLabel('Difficulty').selectOption('Hard');
  await expect(page.locator('.game-tile')).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'Maze Escape 3D'})).toBeVisible();
  await page.getByRole('button',{name:'List view'}).click();
  await expect(page.locator('.game-grid')).toHaveClass(/list/);
  await page.getByLabel('Search games',{exact:true}).fill('snake');
  await expect(page.getByText('No games match these filters.')).toBeVisible();
  await page.getByLabel('Global game search').fill('maze');
  await page.getByRole('button',{name:'Submit game search'}).click();
  await expect(page).toHaveURL(/q=maze$/);
  await expect(page.getByRole('heading',{name:'Maze Escape 3D'})).toBeVisible();
});

test('all routes and six theme preferences, including system light', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [path,title] of routes) {
    await page.goto(path);
    await expect(page.getByRole('heading',{name:title,level:1})).toBeVisible();
  }
  await page.goto('/settings');
  const readings = new Set<string>();
  for (const theme of ['obsidian','cyberpunk','midnight','aurora','arctic','system']) {
    if (theme === 'system') await page.emulateMedia({colorScheme:'light'});
    await page.getByLabel('Theme',{exact:true}).selectOption(theme);
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    const variant = ['arctic','system'].includes(theme) ? 'light' : 'dark';
    const logo = page.locator(`.rail .brand-${variant}`);
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('src',`/brand/arcvex-logo-${variant}.svg`);
    await expect.poll(() => logo.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
    readings.add(await page.locator('body').evaluate(node => getComputedStyle(node).backgroundColor));
  }
  expect(readings.size).toBe(5);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','system');
  expect(errors).toEqual([]);
});

test('responsive layouts at all requested widths and in mobile landscape', async ({page}) => {
  for (const width of widths) {
    await page.setViewportSize({width,height:900});
    for (const [path,title] of [routes[0],routes[2],routes[8],routes[14]]) {
      await page.goto(path);
      await expect(page.getByRole('heading',{level:1,name:title})).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
  await page.setViewportSize({width:740,height:390});
  await page.goto('/');
  await page.getByRole('button',{name:'More navigation'}).click();
  await page.getByRole('link',{name:'Settings'}).click();
  await expect(page.getByRole('heading',{name:'Settings',level:1})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(740);
});

test('profile edit, favorites, validated import and reset', async ({page}) => {
  await page.goto('/profile');
  await page.getByLabel('Username').fill('Nova');
  await page.getByRole('button',{name:'Save username'}).click();
  await expect(page.getByText('Username saved.')).toBeVisible();
  await page.getByRole('button',{name:'blue avatar'}).click();
  await page.goto('/games/snake');
  await page.getByRole('button',{name:'Favorite Snake Evolution'}).click();
  await expect(page.getByRole('button',{name:'Favorite Snake Evolution'})).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.getByRole('button',{name:'Favorite Snake Evolution'})).toHaveAttribute('aria-pressed','true');
  await page.goto('/profile');
  await expect(page.getByLabel('Username')).toHaveValue('Nova');
  await expect(page.getByRole('button',{name:'blue avatar'})).toHaveAttribute('aria-pressed','true');
  await page.goto('/settings');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export profile'}).click();
  const backup = await downloadPromise;
  const backupPath = await backup.path();
  await page.locator('input[type=file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await expect(page.getByText(/Choose a valid ARCVEX profile/)).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(backupPath);
  await expect(page.getByText('Profile imported.')).toBeVisible();
  await page.getByLabel('Theme',{exact:true}).selectOption('arctic');
  await page.getByRole('button',{name:'Reset preferences'}).click();
  await page.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(page.getByText('Preferences reset.')).toBeVisible();
  await expect(page.getByLabel('Theme',{exact:true})).toHaveValue('obsidian');
});

test('legacy migration and independent cross-tab writes', async ({page, context}) => {
  await page.addInitScript(() => {
    localStorage.setItem('gv-name','"Legacy player"');
    localStorage.setItem('gv-theme','"neon"');
    localStorage.setItem('gv-favorites','["snake"]');
  });
  await page.goto('/profile');
  await expect(page.getByLabel('Username')).toHaveValue('Legacy player');
  await expect(page.locator('html')).toHaveAttribute('data-theme','cyberpunk');
  const other = await context.newPage();
  await other.goto('/games/racing');
  await expect(other.getByRole('button',{name:'Favorite Turbo Racing'})).toBeEnabled();
  await page.getByLabel('Username').fill('Migrated player');
  await page.getByRole('button',{name:'Save username'}).click();
  await expect(page.getByText('Username saved.')).toBeVisible();
  await other.getByRole('button',{name:'Favorite Turbo Racing'}).click();
  await expect(other.getByRole('button',{name:'Favorite Turbo Racing'})).toHaveAttribute('aria-pressed','true');
  await expect(other.getByRole('link',{name:'Migrated player, player profile'})).toBeVisible();
  await page.goto('/favorites');
  await expect(page.locator('.game-tile')).toHaveCount(2);
});

test('production shell opens uncached routes and cover art offline', async ({page,context}) => {
  await page.goto('/');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.goto('/games/chess');
  await expect(page.getByRole('heading',{name:'Chess Intelligence',level:1})).toBeVisible();
  await expect.poll(() => page.locator('.hero-image').evaluate((img:HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('Offline mode')).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByRole('heading',{name:'Settings',level:1})).toBeVisible();
});

test('capture actual desktop and mobile home screenshots', async ({page}) => {
  await mkdir('docs/screenshots',{recursive:true});
  for (const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]] as const) {
    await page.setViewportSize({width,height});
    await page.goto('/');
    await expect(page.getByRole('heading',{name:'Galaxy Defender',level:1})).toBeVisible();
    await page.waitForFunction(() => Array.from(document.querySelectorAll<HTMLImageElement>('.hero-image,.game-tile img')).slice(0,5).every(img => img.complete && img.naturalWidth > 0));
    const logo = page.locator(width > 850 ? '.rail .brand-dark' : '.mobile-brand .brand-dark');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('src',width > 850 ? '/brand/arcvex-logo-dark.svg' : '/brand/arcvex-mark-dark.svg');
    await expect(page).toHaveTitle('Home · ARCVEX');
    await page.screenshot({path:`docs/screenshots/home-${name}.png`,animations:'disabled'});
  }
});


test('ARCVEX reuses existing profile, history and offline cache namespaces', async ({page,context,request}) => {
  await page.goto('/offline.html');
  await expect(page).toHaveTitle('ARCVEX offline');
  await page.evaluate(async () => {
    await new Promise<void>((resolve,reject) => {
      const open = indexedDB.open('gameverse',1);
      open.onupgradeneeded = () => open.result.createObjectStore('player');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction('player','readwrite');
        tx.objectStore('player').put({
          version:1,name:'Existing player',avatar:'blue',favorites:['snake'],
          preferences:{theme:'arctic',reducedMotion:true,sound:false,graphics:'Low',fullscreen:false,keyboard:true,touch:true},
          sessions:[],achievements:[],progress:{snake:{level:4}},
        },'main');
        tx.oncomplete = () => {open.result.close();resolve();};
        tx.onabort = () => reject(tx.error);
      };
    });
    localStorage.setItem('gameverse-transfer-history',JSON.stringify([{
      key:'previous-package',gameId:'snake',label:'Previous package',status:'browser',version:'0.9.0',received:0,total:100,
    }]));
    await caches.open('gameverse-0123456789abcdef');
    const gameCache = await caches.open('gameverse-offline:snake:0.9.0');
    await gameCache.put('/game-assets/snake/0.9.0/.installed',new Response('{}'));
    await gameCache.put('/game-assets/snake/0.9.0/legacy.txt',new Response('Retained offline asset'));
  });
  await page.goto('/profile');
  await expect(page.getByLabel('Username')).toHaveValue('Existing player');
  await expect(page.locator('html')).toHaveAttribute('data-theme','arctic');
  await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');
  await expect(page.getByRole('heading',{name:'Snake Evolution',exact:true})).toBeVisible();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const stores = await page.evaluate(async () => ({
    databases:(await indexedDB.databases()).map(db => db.name),
    caches:await caches.keys(),
  }));
  expect(stores.databases).toEqual(['gameverse']);
  expect(stores.caches).toContain('gameverse-offline:snake:0.9.0');
  expect(stores.caches).not.toContain('gameverse-0123456789abcdef');
  expect(stores.caches.some(name => name.startsWith('arcvex-'))).toBe(true);
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({name:'ARCVEX',short_name:'ARCVEX',id:'/',theme_color:'#090D12'});
  expect(manifest.icons).toEqual(expect.arrayContaining([
    expect.objectContaining({sizes:'192x192',purpose:'any'}),
    expect.objectContaining({sizes:'512x512',purpose:'maskable'}),
  ]));
  await context.setOffline(true);
  expect(await page.evaluate(async () => (await fetch('/game-assets/snake/0.9.0/legacy.txt')).text())).toBe('Retained offline asset');
  await page.goto('/downloads');
  await expect(page.getByText(/Previous package/)).toBeVisible();
  await expect(page).toHaveTitle('Downloads · ARCVEX');
  await page.goto('/settings');
  const awaitedDownload = page.waitForEvent('download');
  await page.getByRole('button',{name:'Export profile'}).click();
  const download = await awaitedDownload;
  expect(download.suggestedFilename()).toBe('arcvex-profile.json');
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  expect(JSON.parse(Buffer.concat(chunks).toString()).progress.snake).toEqual({level:4});
});
