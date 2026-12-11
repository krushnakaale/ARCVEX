export type Mark = 'X'|'O';
export type Board = ReadonlyArray<Mark|null>;
export type Difficulty = 'Easy'|'Medium'|'Hard';
export const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]] as const;
export const other = (mark:Mark):Mark => mark === 'X' ? 'O' : 'X';

export function result(board:Board) {
  for (const line of lines) {
    if (board[line[0]] && line.every(index=>board[index] === board[line[0]])) return {winner:board[line[0]]!,line};
  }
  return board.every(Boolean) ? {winner:'draw' as const,line:[]} : null;
}

export function place(board:Board,index:number,mark:Mark):Board {
  return Number.isInteger(index) && index >= 0 && index < 9 && !board[index] && !result(board)
    ? board.map((cell,position)=>position === index ? mark : cell) : board;
}

function score(board:Board,turn:Mark,depth:number):number {
  const terminal = result(board);
  if (terminal) return terminal.winner === 'draw' ? 0 : terminal.winner === 'O' ? 10-depth : depth-10;
  const choices = board.flatMap((cell,index)=>cell === null ? [score(place(board,index,turn),other(turn),depth+1)] : []);
  return turn === 'O' ? Math.max(...choices) : Math.min(...choices);
}

export function choose(board:Board,level:Difficulty,random:()=>number=Math.random) {
  if (result(board)) return undefined;
  const empty = [4,0,2,6,8,1,3,5,7].filter(index=>board[index] === null);
  const first = (mark:Mark)=>empty.find(index=>result(place(board,index,mark))?.winner === mark);
  if (level === 'Easy') return empty[Math.floor(random()*empty.length)];
  if (level === 'Medium') return first('O') ?? first('X') ?? empty[0];
  let best = -Infinity;
  let move: number | undefined;
  for (const index of empty) {
    const value = score(place(board,index,'O'),'X',0);
    if (value > best) { best=value;move=index; }
  }
  return move;
}
