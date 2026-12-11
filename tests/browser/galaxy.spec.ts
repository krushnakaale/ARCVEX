import {expect,test} from '@playwright/test';
test('Galaxy Defender scores a real hit and saves progression offline',async ({page,context})=>{
  await page.goto('/games/galaxy');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByRole('button',{name:'Install for offline'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link',{name:'Play now'}).click();
  await page.clock.install();
  await page.getByRole('button',{name:'Start game'}).click();
  await page.keyboard.press('Space');
  await page.clock.runFor(1150);
  await expect(page.locator('.arcade-stats')).toContainText('Score 60');
  await page.screenshot({path:'docs/screenshots/galaxy-desktop.png'});
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.getByRole('button',{name:'Resume game'}).click();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(page.locator('.arcade-stats')).toContainText('Best 60');
});
test('Galaxy Defender standalone controls fit mobile',async ({browser})=>{
  const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  try{
    const page=await context.newPage();
    await page.goto('http://localhost:4174/standalone/galaxy/index.html');
    await page.getByRole('button',{name:'Start game'}).tap();
    await page.getByRole('button',{name:'Fire'}).tap();
    await expect(page.locator('.arcade-stats')).toContainText('Score 60');
    await page.screenshot({path:'docs/screenshots/galaxy-mobile.png'});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
  }finally{await context.close();}
});
