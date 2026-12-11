import {expect,test} from '@playwright/test';
test('Chess Intelligence makes a worker move and restores the match offline',async ({page,context})=>{
 await page.goto('/games/chess');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.getByRole('button',{name:'Install for offline'}).click();
 await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
 await context.setOffline(true);
 await page.getByRole('link',{name:'Play now'}).click();
 await page.getByRole('combobox',{name:'Chess difficulty'}).selectOption('Hard');
 await page.getByRole('button',{name:'Start game'}).click();
 await page.getByRole('button',{name:'e2, white pawn',exact:true}).click();
 const worker=page.waitForEvent('worker');
 await page.getByRole('button',{name:'e4, empty',exact:true}).click();
 await worker;
 await expect(page.locator('.arcade-stats')).toHaveText('White to move',{timeout:10000});
 await page.getByRole('button',{name:'Flip board'}).click();
 await page.screenshot({path:'docs/screenshots/chess-desktop.png'});
 await page.getByRole('button',{name:'Exit',exact:true}).click();
 await page.getByRole('link',{name:'Continue playing'}).click();
 await page.getByRole('button',{name:'Resume game'}).click();
 await expect(page.getByRole('button',{name:'e4, white pawn',exact:true})).toBeVisible();
});
test('Chess Intelligence standalone mobile local match handles legal moves',async ({browser})=>{
 const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 try{
   const page=await context.newPage();
   await page.goto('http://localhost:4174/standalone/chess/index.html');
   await page.getByRole('combobox',{name:'Chess opponent'}).selectOption('local');
   await page.getByRole('button',{name:'Start game'}).tap();
   await page.getByRole('button',{name:'e2, white pawn',exact:true}).tap();
   await page.getByRole('button',{name:'e4, empty',exact:true}).tap();
   await expect(page.locator('.arcade-stats')).toHaveText('Black to move');
   await page.screenshot({path:'docs/screenshots/chess-mobile.png'});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
 }finally{await context.close();}
});
