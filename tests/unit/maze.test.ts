import {expect,it} from 'vitest';
import {generateMaze,mazeSizes,openAt} from '../../src/games/maze/model';
it('generates connected mazes with an accessible far exit at every size',()=>{
 for(const size of Object.values(mazeSizes)){
   const map=generateMaze(size,()=>.39);
   const queue=[[1,1]],seen=new Set(['1,1']);
   while(queue.length){
     const [x,y]=queue.shift()!;
     for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
       const key=(x+dx)+','+(y+dy);
       if(map[y+dy]?.[x+dx]===0&&!seen.has(key)){seen.add(key);queue.push([x+dx,y+dy]);}
     }
   }
   expect(seen.has((size-2)+','+(size-2))).toBe(true);
   expect(openAt(map,.4,.4)).toBe(false);
   expect(openAt(map,1.5,1.5)).toBe(true);
 }
});
