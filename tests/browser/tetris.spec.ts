import { expect,test } from '@playwright/test';
test('Tetris controls work, score persists and the game launches offline',async ({page,context})=>{
  await page.goto('/games/tetris');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByRole('button',{name:'Install for offline'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link',{name:'Play now'}).click();
  await page.getByRole('button',{name:'Start game'}).click();
  await page.keyboard.press('c');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  await expect(page.locator('.arcade-stats')).toContainText(/Score [1-9]/);
  await page.screenshot({path:'docs/screenshots/tetris-desktop.png'});
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.getByRole('button',{name:'Resume game'}).click();
  await page.getByRole('button',{name:'Restart',exact:true}).click();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(page.locator('.arcade-stats')).toContainText(/Best [1-9]/);
});
test('Tetris standalone touch controls fit on mobile',async ({browser})=>{
 const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 try {
   const page=await context.newPage();
   await page.goto('http://localhost:4174/standalone/tetris/index.html');
   await page.getByRole('button',{name:'Start game'}).tap();
   await page.getByRole('button',{name:'Hold',exact:true}).tap();
   await page.getByRole('button',{name:'Drop',exact:true}).tap();
   await expect(page.locator('.arcade-stats')).toContainText(/Score [1-9]/);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
   await page.screenshot({path:'docs/screenshots/tetris-mobile.png'});
 }finally{await context.close();}
});
