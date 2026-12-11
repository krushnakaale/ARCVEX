import {expect,test} from '@playwright/test';
test('Maze Escape 3D installs, renders and runs offline at reduced quality',async ({page,context})=>{
 await page.goto('/games/maze');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.getByRole('button',{name:'Install for offline'}).click();
 await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
 await context.setOffline(true);
 await page.getByRole('link',{name:'Play now'}).click();
 await page.getByRole('combobox',{name:'Maze size'}).selectOption('Medium');
 await page.getByRole('combobox',{name:'Render quality'}).selectOption('Low');
 await page.getByRole('button',{name:'Start game'}).click();
 await expect(page.getByLabel('Maze first-person view')).toHaveAttribute('width','320');
 await page.keyboard.down('w');
 await expect(page.locator('.arcade-stats')).toContainText(/Time [1-9]/);
 await page.keyboard.up('w');
 await page.getByRole('button',{name:'Minimap',exact:true}).click();
 await expect(page.getByLabel('Minimap')).toBeVisible();
 await page.screenshot({path:'docs/screenshots/maze-desktop.png'});
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 await page.getByRole('button',{name:'Resume game'}).click();
 await page.getByRole('button',{name:'Restart',exact:true}).click();
 await expect(page.getByLabel('Maze first-person view')).toHaveAttribute('width','320');
 await page.getByRole('button',{name:'Exit',exact:true}).click();
 await page.getByRole('link',{name:'Play now'}).click();
 await page.getByRole('combobox',{name:'Render quality'}).selectOption('Ultra');
 await page.getByRole('button',{name:'Start game'}).click();
 await expect(page.getByLabel('Maze first-person view')).toHaveAttribute('width','800');
});
test('Maze Escape 3D standalone fits a phone and exposes touch controls',async ({browser})=>{
 const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
 try{
   const page=await context.newPage();
   await page.goto('http://localhost:4174/standalone/maze/index.html');
   await page.getByRole('button',{name:'Start game'}).tap();
   await expect(page.getByLabel('Maze first-person view')).toHaveAttribute('width','480');
   await page.getByRole('button',{name:'Turn right',exact:true}).tap();
   await page.getByRole('button',{name:'Minimap'}).tap();
   await expect(page.getByRole('button',{name:'Movement joystick'})).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
   await page.screenshot({path:'docs/screenshots/maze-mobile.png'});
 }finally{await context.close();}
});
