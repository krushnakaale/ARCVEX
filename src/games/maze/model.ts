export type Point={x:number;y:number};
export const mazeSizes={Easy:9,Medium:13,Hard:19} as const;
const directions=[[0,-2],[2,0],[0,2],[-2,0]];
export function generateMaze(size:number,random=Math.random) {
  const map=Array.from({length:size},()=>Array<number>(size).fill(1));
  const stack:Point[]=[{x:1,y:1}];
  map[1][1]=0;
  while(stack.length) {
    const {x,y}=stack[stack.length-1];
    const next=directions.filter(([dx,dy])=>x+dx>0&&y+dy>0&&x+dx<size-1&&y+dy<size-1&&map[y+dy][x+dx]===1);
    if(!next.length){stack.pop();continue;}
    const [dx,dy]=next[Math.floor(random()*next.length)];
    const nx=x+dx,ny=y+dy;
    map[y+dy/2][x+dx/2]=0;map[ny][nx]=0;stack.push({x:nx,y:ny});
  }
  return map;
}
export function openAt(map:number[][],x:number,y:number,radius=.16) {
  return [-radius,radius].every(dx=>[-radius,radius].every(dy=>map[Math.floor(y+dy)]?.[Math.floor(x+dx)]===0));
}
