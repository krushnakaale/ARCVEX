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
}else{
  await expect(page.locator('.arcade-stage canvas, .chess-grid').first()).toBeVisible();
}
await page.clock.runFor(650);
await page.getByRole('button',{name:'Exit',exact:true}).click().catch(error=>{
  if(!String(error).includes('closed'))throw error;
});
console.log(title+': native launch, game start and Exit passed.');
