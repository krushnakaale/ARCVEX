import { chromium, expect } from '@playwright/test';

const [port,id,title]=process.argv.slice(2);
let browser;
for(let step=0;step<30;step++) {
  try {browser=await chromium.connectOverCDP('http://127.0.0.1:'+port,{timeout:1000});break;}
  catch {await new Promise(resolve=>setTimeout(resolve,350));}
}
if(!browser)throw new Error('WebView2 did not start.');
let page;
for(let step=0;step<30&&!page;step++){
  page=browser.contexts().flatMap(context=>context.pages()).find(page=>page.url().startsWith('https://snake.arcvex.local/'));
  if(!page)await new Promise(resolve=>setTimeout(resolve,350));
}
if(!page)throw new Error('The native game page could not load.');
await page.clock.install();
await page.reload();
await expect(page.getByRole('heading',{name:title,level:1})).toBeVisible();
await page.getByRole('button',{name:'Start game',exact:true}).click();
if(id==='tictactoe'){
  await page.getByRole('button',{name:'Square 5: empty'}).click();
  await expect(page.locator('[data-mark=O]')).toHaveCount(1);
}else if(id==='chess'){
  await page.getByRole('button',{name:'e2, white pawn',exact:true}).click();
  await page.getByRole('button',{name:'e4, empty',exact:true}).click();
  await expect(page.locator('.arcade-stats')).toHaveText('White to move',{timeout:8000});
}else if(id==='snake'){
  await expect(page.locator('.snake-board canvas')).toBeVisible();
  await page.clock.runFor(650);
  await expect(page.getByLabel('High score')).toHaveText('10');
  await page.keyboard.press('ArrowUp');
}else{
  await expect(page.locator('.arcade-stage canvas').first()).toBeVisible();
  if(id==='tetris') await page.getByRole('button',{name:'Drop',exact:true}).click();
  if(id==='galaxy') await page.getByRole('button',{name:'Fire',exact:true}).click();
}
await page.clock.runFor(1150);
const sound=page.getByRole('button',{name:/^Sound (?:on|off)$/});
await sound.click();
const key=id==='snake'?'arcvex-snake-profile':'arcvex-game:'+id;
await expect.poll(()=>page.evaluate(key=>Boolean(localStorage.getItem(key)),key)).toBe(true);
const previous=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
if((id==='tetris'||id==='racing'||id==='runner'||id==='galaxy')&&!(previous.best>0))throw new Error('No score persisted.');
if(id==='chess'&&!previous.pgn.includes('e4'))throw new Error('No chess move persisted.');
if(id==='snake'&&previous.highScore<10)throw new Error('No Snake score persisted.');
await page.reload();
await expect(sound).toHaveAttribute('aria-pressed',String(previous.sound));
if(id==='snake')await expect(page.getByLabel('High score')).toHaveText(String(previous.highScore));
await page.getByRole('button',{name:'Exit',exact:true}).click().catch(error=>{
  if(!String(error).includes('closed'))throw error;
});
console.log(title+': native launch, game start and Exit passed.');
