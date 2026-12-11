export type ObstacleKind='barrier'|'beam';
export const lanePosition=(lane:number)=>lane*1.6;
export const changeLane=(lane:number,direction:number)=>Math.max(-1,Math.min(1,lane+direction));
export const runnerSpeed=(distance:number)=>Math.min(24,9+distance/90);
export function obstacleHit(kind:ObstacleKind,x:number,y:number,sliding:boolean,lane:number,z:number) {
  if(Math.abs(x-lanePosition(lane))>.63||z < -1 || z > .58)return false;
  return kind==='barrier'?y<.66:y<1.7 && y+(sliding?.45:1.16)>.96;
}
