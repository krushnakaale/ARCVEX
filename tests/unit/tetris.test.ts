import { expect,it } from 'vitest';
import { bag,cells,columns,drop,empty,fits,lock,rotate,rows,spawn } from '../../src/games/tetris/model';
it('draws every piece from a bag exactly once and projects a legal landing',()=>{
  expect(new Set(bag(()=>.2)).size).toBe(7);
  for(let kind=0;kind<7;kind++) {
    const grid=empty();
    const piece=drop(grid,spawn(kind));
    expect(cells(piece)).toHaveLength(4);
    expect(fits(grid,piece)).toBe(true);
    expect(fits(grid,{...piece,y:piece.y+1})).toBe(false);
    expect(fits(grid,rotate(grid,piece))).toBe(true);
  }
});
it('clears a full row and rejects pieces locked outside the visible area',()=>{
  const grid=empty();
  grid[rows-1]=Array.from({length:columns},(_,index)=>index<5?1:0);
  const result=lock(grid,{kind:0,x:5,y:rows-2,rotation:0});
  expect(result.cleared).toEqual([rows-1]);
  expect(result.grid).toEqual(empty());
  expect(lock(grid,{kind:0,x:2,y:-2,rotation:0}).over).toBe(true);
});
