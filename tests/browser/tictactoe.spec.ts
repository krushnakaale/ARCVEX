import { expect,test } from '@playwright/test';

test('AI Tic Tac Toe plays, pauses, stores results, installs and runs offline',async ({page,context})=>{
  await page.goto('/games/tictactoe');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.getByRole('button',{name:'Install for offline'}).click();
  await expect(page.getByText('Available Offline',{exact:true})).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link',{name:'Play now'}).click();
  await page.getByRole('combobox',{name:'Difficulty'}).selectOption('Easy');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByRole('button',{name:'Square 5: empty'}).click();
  await expect(page.locator('.ttt-board button[data-mark=O]')).toHaveCount(1);
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.getByRole('button',{name:'Resume game'}).click();
  for(let move=0;move<5;move++){
    if(await page.getByRole('button',{name:'Play again'}).isVisible())break;
    await page.locator('.ttt-board button[data-mark=""]').first().click();
  }
  await expect(page.getByRole('button',{name:'Play again'})).toBeVisible();
  await page.getByRole('button',{name:'Exit',exact:true}).click();
  await page.getByRole('link',{name:'Play now'}).click();
  await expect(page.locator('.arcade-stats')).toContainText(/Wins 1|Losses 1|Draws 1/);
  await page.getByRole('combobox',{name:'Opponent'}).selectOption('local');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button',{name:'Square 4: X'})).toBeVisible();
});

test('AI Tic Tac Toe touch board and local winning line',async ({browser,baseURL})=>{
  const context=await browser.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true});
  try {
    const page=await context.newPage();
    await page.goto(baseURL+'/play/tictactoe');
    await page.getByRole('combobox',{name:'Opponent'}).selectOption('local');
    await page.getByRole('button',{name:'Start game'}).tap();
    for (const number of [1,4,2,5,3]) await page.getByRole('button',{name:'Square '+number+': empty'}).tap();
    await expect(page.locator('.winning')).toHaveCount(3);
    await expect(page.getByRole('heading',{name:'X wins'})).toBeVisible();
    await page.screenshot({path:'docs/screenshots/tictactoe-mobile.png'});
    await page.setViewportSize({width:740,height:390});
    await expect(page.getByRole('button',{name:'Play again'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(740);
    await page.setViewportSize({width:1440,height:900});
    await page.screenshot({path:'docs/screenshots/tictactoe-desktop.png'});
  } finally {await context.close();}
});
