import {expect,test} from '@playwright/test';
test('Infinite Runner 3D runs offline, handles jump and slide, and remembers distance',async ({page,context})=>{
 await page.goto('/games/runner');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.getByRole('button',{name:'Install for offline'}).click();
 await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
 await context.setOffline(true);
 await page.getByRole('link',{name:'Play now'}).click();
 await page.getByRole('combobox',{name:'Runner render quality'}).selectOption('Low');
 await page.getByRole('button',{name:'Start game'}).click();
 await page.keyboard.press('ArrowUp');
 await page.keyboard.press('ArrowLeft');
 await expect(page.getByLabel('Infinite Runner 3D course')).toHaveAttribute('width','320');
 await expect(page.locator('.arcade-stats')).toContainText(/^[1-9]/);
 await page.getByRole('button',{name:'Slide',exact:true}).click();
 await page.screenshot({path:'docs/screenshots/runner-desktop.png'});
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 await page.getByRole('button',{name:'Resume game'}).click();
 await page.getByRole('button',{name:'Exit',exact:true}).click();
 await page.getByRole('link',{name:'Play now'}).click();
 await expect(page.locator('.arcade-stats')).toContainText(/Best [1-9]/);
});
test('Infinite Runner 3D standalone touch controls fit at 360 px',async ({browser})=>{
 const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 try{
   const page=await context.newPage();
   await page.goto('http://localhost:4174/standalone/runner/index.html');
   await page.getByRole('button',{name:'Start game'}).tap();
   await expect(page.getByLabel('Infinite Runner 3D course')).toHaveAttribute('width','480');
   await page.getByRole('button',{name:'Right',exact:true}).tap();
   await page.getByRole('button',{name:'Jump',exact:true}).tap();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
   await page.screenshot({path:'docs/screenshots/runner-mobile.png'});
 }finally{await context.close();}
});
