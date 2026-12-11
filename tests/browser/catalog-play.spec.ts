import {expect,test} from '@playwright/test';
const titles=['snake','tictactoe','tetris','racing','galaxy','maze','chess','runner'];
for(const themes of [['obsidian','cyberpunk','midnight'],['aurora','arctic','system']]){
 test('All eight launch with '+themes.join(', '),async ({page})=>{
   test.setTimeout(90000);
   await page.setViewportSize({width:740,height:390});
   for(const theme of themes){
     await page.goto('/settings');
     await page.getByLabel('Theme',{exact:true}).selectOption(theme);
     for(const id of titles){
       await page.goto('/play/'+id);
       await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
       await page.getByRole('button',{name:'Start game',exact:true}).click();
       await expect(page.getByRole('button',{name:'Pause',exact:true})).toBeVisible();
       expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(740);
       await page.getByRole('button',{name:'Exit',exact:true}).click();
       await expect(page.locator('.game-surface canvas')).toHaveCount(0);
     }
   }
 });
}
