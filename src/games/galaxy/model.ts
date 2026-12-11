export type Body={x:number;y:number};
export type Enemy=Body&{health:number;boss:boolean;origin:number;cooldown:number};
export const overlaps=(a:Body,b:Body,radius:number)=>(a.x-b.x)**2+(a.y-b.y)**2<radius**2;
export const bossWave=(wave:number)=>wave%3===0;
export const waveSize=(wave:number)=>bossWave(wave)?1:Math.min(12,wave+3);
export const enemyHealth=(wave:number)=>bossWave(wave)?5+wave:1+Math.floor(wave/5);
export const enemyPoints=(boss:boolean)=>boss?400:60;
