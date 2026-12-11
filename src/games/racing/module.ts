import { gameModule } from '../arcade/session';
import { bestOf,canvas2d,pads } from '../arcade/canvas';
import { clampLane,collision,lanes,pace,vehicles,type Traffic } from './model';
import release from './game.json';

const width=560,height=364,horizon=74;
type Vehicle=(typeof vehicles)[number];

export const module={...gameModule({
  instructions:'Dodge traffic with Left and Right or A and D. Press Down or tap Brake to slow the car.',
  create(api,progress) {
    const {context,canvas}=canvas2d(api,width,height);
    canvas.setAttribute('aria-label','Turbo Racing track');
    const choice=document.createElement('select');
    choice.setAttribute('aria-label','Vehicle');
    for(const vehicle of vehicles)choice.add(new Option(vehicle.name,vehicle.name));
    const driver=document.createElement('label');driver.append('Vehicle ',choice);api.setup.append(driver);
    let vehicle:Vehicle=vehicles[0];
    let target=0,x=0,meters=0,best=bestOf(progress),next=0,missed=0,lastStats='';
    let speed=0,braking=0;
    let traffic:Traffic[]=[];

    const background=document.createElement('canvas');
    background.width=width;background.height=height;
    const scenery=background.getContext('2d')!;
    const sky=scenery.createLinearGradient(0,0,0,horizon+58);
    sky.addColorStop(0,'#252444');sky.addColorStop(1,'#db8c6e');
    scenery.fillStyle=sky;scenery.fillRect(0,0,width,height);
    scenery.fillStyle='#ffcb8e';scenery.beginPath();scenery.arc(386,51,22,0,Math.PI*2);scenery.fill();
    for(let i=0;i<10;i++){
      const peak=i*76-24;
      scenery.fillStyle=i%2?'#362e4b':'#4a3a51';scenery.beginPath();
      scenery.moveTo(peak-70,horizon+48);scenery.lineTo(peak,horizon-18+Math.sin(i*9)*22);
      scenery.lineTo(peak+66,horizon+48);scenery.fill();
    }
    scenery.fillStyle='#3b3542';scenery.fillRect(0,horizon+30,width,height);

    function trapezoid(top:number,bottom:number,color:string) {
      context.beginPath();context.moveTo(width/2-top,horizon);context.lineTo(width/2+top,horizon);
      context.lineTo(width/2+bottom,height);context.lineTo(width/2-bottom,height);context.closePath();
      context.fillStyle=color;context.fill();
    }
    function car(x:number,y:number,size:number,color:string,kind:number) {
      context.save();context.translate(x,y);context.scale(size,size);
      context.fillStyle='#080b1266';context.beginPath();context.ellipse(2,10,25,8,0,0,Math.PI*2);context.fill();
      context.fillStyle='#080d15';context.fillRect(-23,-12,8,24);context.fillRect(15,-12,8,24);
      context.fillStyle=color;context.beginPath();context.moveTo(-21,11);context.lineTo(-17,-8);
      context.lineTo(-8,-14-kind*2);context.lineTo(9,-14-kind*2);context.lineTo(18,-8);context.lineTo(21,11);
      context.quadraticCurveTo(0,17,-21,11);context.fill();
      context.fillStyle='#172735';context.fillRect(-11,-8,22,8);
      context.fillStyle='#d0eef755';context.fillRect(-9,-8,18,2);
      context.fillStyle='#0b1620';context.fillRect(-14,10,28,3);
      context.fillStyle='#ff8171';context.fillRect(-16,6,7,3);context.fillRect(9,6,7,3);context.restore();
    }
    function render(){
      context.drawImage(background,0,0);
      trapezoid(25,277,'#b07d69');trapezoid(22,264,'#e2c2a0');trapezoid(18,252,'#26313c');
      for(let marker=0;marker<12;marker++){
        const position=(marker/12+meters*.013)%1;
        const y=horizon+(height-horizon)*position**2;
        const end=Math.min(1,position+.039);
        const nextY=horizon+(height-horizon)*end**2;
        for(const side of [-1,1]){
          const shoulder=side*(20+position*position*238);
          context.fillStyle=marker%2?'#b2675e':'#ad9d86';context.fillRect(width/2+shoulder-2,y,4,Math.max(1,nextY-y));
          const offset=side*(8+position*position*75);
          const to=side*(8+end*end*75);
          context.strokeStyle='#c6bbad';context.lineWidth=Math.max(1,position*3);
          context.beginPath();context.moveTo(width/2+offset,y);context.lineTo(width/2+to,nextY);context.stroke();
        }
      }
      for(const obstacle of traffic){
        const p=Math.max(0,obstacle.distance),scale=.15+p**2*1.25;
        car(width/2+obstacle.lane*(16+p*p*136),horizon+(height-horizon)*p*p,scale,['#ffd166','#97b5ff','#ef8399'][obstacle.kind],obstacle.kind);
      }
      car(width/2+x*151,height-37,1.45,vehicle.color,vehicles.indexOf(vehicle));
      const stats=Math.floor(meters)+' m / Best '+best+' m / Speed '+Math.round(90*speed)+' km/h';
      if(lastStats!==stats){
        lastStats=stats;
        api.stats.textContent=stats;
      }
    }
    function steer(direction:number){target=clampLane(target+direction);}
    function brake(){braking=.68;}
    function reset(){
      vehicle=vehicles.find(item=>item.name===choice.value)??vehicles[0];
      const personalBest=Math.floor(meters)>best;
      best=Math.max(best,Math.floor(meters));
      target=x=meters=missed=braking=0;speed=.36;next=.75;traffic=[];lastStats='';render();
      if(personalBest)api.save();
    }
    pads(api,[['Steer left',()=>steer(-1)],['Brake',brake],['Steer right',()=>steer(1)]]);
    reset();
    return {
      reset,
      frame(dt){
        const cruise=pace(meters)*vehicle.speed;
        const desired=braking>0 ? cruise*.46 : cruise;
        speed+=(desired-speed)*Math.min(1,(braking>0?7:2.4)*dt);
        api.ambience(44+speed*39,.018+Math.min(speed,2.2)*.011,'triangle');
        braking=Math.max(0,braking-dt);
        meters+=dt*speed*29;
        x+=(target-x)*Math.min(1,vehicle.handling*dt);
        next-=dt;
        if(next<=0) {
          traffic.push({lane:lanes[Math.floor(Math.random()*3)],distance:.06,kind:missed++%3});
          next=Math.max(.44,1.11/speed);
        }
        for(let i=traffic.length-1;i>=0;i--){
          const obstacle=traffic[i];
          obstacle.distance+=dt*.43*(speed*.72+cruise*.28);
          if(collision(x,obstacle)){best=Math.max(best,Math.floor(meters));render();api.finish('Collision',Math.floor(meters));return;}
          if(obstacle.distance>1.08)traffic.splice(i,1);
        }
        render();
      },
      input(key){
        if(key==='a'||key==='arrowleft')steer(-1);
        else if(key==='d'||key==='arrowright')steer(1);
        else if(key==='arrowdown')brake();
        else return false;
        return true;
      },
      snapshot:()=>({best:Math.max(best,Math.floor(meters))}),
    };
  },
}),version:release.version};
