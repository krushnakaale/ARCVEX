import { expect,test } from '@playwright/test';
test('Turbo Racing advances, steers and saves offline',async ({page,context})=>{
  await page.addInitScript(()=>{
    const target=AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime=function(value,time,constant){
      if(value>=0&&value<=.07)document.documentElement.dataset.engineGain=String(value);
      return target.call(this,value,time,constant);
    };
  });
  await page.goto('/games/racing');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByRole('button',{name:'Install for offline'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link',{name:'Play now'}).click();
  await page.getByRole('combobox',{name:'Vehicle'}).selectOption('Ember');
  await page.clock.install();
  await page.getByRole('button',{name:'Start game'}).click();
  await page.keyboard.press('ArrowLeft');
  const stats=page.locator('.arcade-stats');
  await page.clock.runFor(560);
  await expect(stats).toContainText(/^[1-9]/);
  await expect(page.locator('html')).toHaveAttribute('data-engine-gain',/^0\.0[1-9]/);
  const speed=async()=>Number((await stats.textContent())?.match(/Speed (\d+)/)?.[1]);
  const before=await speed();
  await page.keyboard.press('ArrowDown');
  await page.clock.runFor(330);
  expect(await speed()).toBeLessThan(before);
  await page.screenshot({path:'docs/screenshots/racing-desktop.png'});
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Paused'})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-engine-gain','0');
  await page.getByRole('button',{name:'Resume game'}).click();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(page.locator('.arcade-stats')).toContainText(/Best [1-9]/);
});
test('Turbo Racing standalone responds to mobile steering',async ({browser})=>{
  const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  try{
    const page=await context.newPage();
    await page.goto('http://localhost:4174/standalone/racing/index.html');
    await page.getByRole('button',{name:'Start game'}).tap();
    await page.getByRole('button',{name:'Steer right'}).tap();
    await page.getByRole('button',{name:'Brake',exact:true}).tap();
    await expect(page.locator('.arcade-stats')).toContainText(/^[1-9]/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
    await page.screenshot({path:'docs/screenshots/racing-mobile.png'});
  }finally{await context.close();}
});
