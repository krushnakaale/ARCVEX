export type Traffic={lane:number;distance:number;kind:number};
export const lanes=[-1,0,1] as const;
export const vehicles=[
  {name:'Pulse',color:'#28dced',handling:3.8,speed:1},
  {name:'Ember',color:'#ff884f',handling:2.9,speed:1.12},
  {name:'Ion',color:'#be9aff',handling:4.4,speed:.92},
] as const;
export const clampLane=(value:number)=>Math.max(-1,Math.min(1,value));
export const pace=(distance:number)=>Math.min(2.65,1+distance/1400);
export function collision(x:number,traffic:Traffic) {
  return traffic.distance>=.86&&traffic.distance<=1.035&&Math.abs(x-traffic.lane)<.41;
}
