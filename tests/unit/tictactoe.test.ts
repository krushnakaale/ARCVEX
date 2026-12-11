import { expect,it } from 'vitest';
import { choose,place,result,type Board } from '../../src/games/tictactoe/model';

it('recognizes wins and blocks invalid moves',()=>{
  const board:Board=['X','X',null,'O',null,null,null,null,null];
  expect(choose(board,'Medium')).toBe(2);
  const won=place(board,2,'X');
  expect(result(won)).toEqual({winner:'X',line:[0,1,2]});
  expect(place(won,4,'O')).toBe(won);
  expect(place(board,0,'O')).toBe(board);
  expect(choose(won,'Hard')).toBeUndefined();
});
it('hard AI never loses across every possible first-player path',()=>{
  function visit(board:Board) {
    const end=result(board);
    if(end){expect(end.winner).not.toBe('X');return;}
    for(let index=0;index<9;index++){
      const next=place(board,index,'X');
      if(next===board)continue;
      if(result(next)){visit(next);continue;}
      visit(place(next,choose(next,'Hard')!,'O'));
    }
  }
  visit(Array(9).fill(null));
});
