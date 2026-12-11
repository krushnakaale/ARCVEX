export const columns=9;
export const rows=18;
export const shapes=[
  [[0,1],[1,1],[2,1],[3,1]],[[0,0],[0,1],[1,1],[2,1]],
  [[2,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[0,1],[1,1]],
  [[1,0],[2,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]],
  [[0,0],[1,0],[1,1],[2,1]],
] as const;
export type Piece={kind:number;x:number;y:number;rotation:number};
export type Grid=number[][];
export const empty=()=>Array.from({length:rows},()=>Array<number>(columns).fill(0));
export const spawn=(kind:number):Piece=>({kind,x:3,y:-1,rotation:0});

export function cells(piece:Piece) {
  const size=piece.kind===0 ? 4 : 3;
  return shapes[piece.kind].map(([a,b])=>{
    let x:number=a,y:number=b;
    if(piece.kind!==3)for(let turn=0;turn<piece.rotation;turn++) [x,y]=[size-1-y,x];
    return [piece.x+x,piece.y+y] as const;
  });
}
export function fits(grid:Grid,piece:Piece) {
  return cells(piece).every(([x,y])=>x>=0&&x<columns&&y<rows&&(y<0||grid[y][x]===0));
}
export function rotate(grid:Grid,piece:Piece):Piece {
  for(const [x,y] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1]]) {
    const next={...piece,x:piece.x+x,y:piece.y+y,rotation:(piece.rotation+1)%4};
    if(fits(grid,next))return next;
  }
  return piece;
}
export function drop(grid:Grid,piece:Piece) {
  let ghost=piece;
  while(fits(grid,{...ghost,y:ghost.y+1}))ghost={...ghost,y:ghost.y+1};
  return ghost;
}
export function lock(grid:Grid,piece:Piece) {
  if(cells(piece).some(([,y])=>y<0))return {grid,cleared:[],over:true};
  const next=grid.map(row=>row.slice());
  for(const [x,y] of cells(piece))next[y][x]=piece.kind+1;
  const cleared=next.flatMap((row,index)=>row.every(Boolean)?[index]:[]);
  return {grid:[...empty().slice(0,cleared.length),...next.filter(row=>!row.every(Boolean))],cleared,over:false};
}
export function bag(random=Math.random) {
  const kinds=[0,1,2,3,4,5,6];
  for(let i=kinds.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [kinds[i],kinds[j]]=[kinds[j],kinds[i]];
  }
  return kinds;
}
