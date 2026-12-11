import { gameModule } from '../arcade/session';
import { bestOf,canvas2d,pads } from '../arcade/canvas';
import { clampLane,collision,lanes,pace,vehicles,type Traffic } from './model';

const width=560,height=364,horizon=74;
type Vehicle=(typeof vehicles)[number];

export const module=gameModule({
  instructions:'Dodge the traffic as the circuit speeds up. Use Left and Right, A and D, or tap the steering controls.',
  create(api,progress) {
    const {context,canvas}=canvas2d(api,width,height);
    canvas.setAttribute('aria-label','Turbo Racing track');
    const choice=document.createElement('select');
    choice.setAttribute('aria-label','Vehicle');
    for(const vehicle of vehicles)choice.add(new Option(vehicle.name,vehicle.name));
    const driver=document.createElement('label');driver.append('Vehicle ',choice);api.setup.append(driver);
    let vehicle:Vehicle=vehicles[0];
    let target=0,x=0,meters=0,best=bestOf(progress),next=0,missed=0,lastStats=-1;
    let traffic:Traffic[]=[];

    function trapezoid(top:number,bottom:number,color:string) {
      context.beginPath();context.moveTo(width/2-top,horizon);context.lineTo(width/2+top,horizon);
      context.lineTo(width/2+bottom,height);context.lineTo(width/2-bottom,height);context.closePath();
      context.fillStyle=color;context.fill();
    }
    function car(x:number,y:number,size:number,color:string,kind:number) {
      context.save();context.translate(x,y);context.scale(size,size);
      context.fillStyle='#080d15';context.fillRect(-23,-12,8,24);context.fillRect(15,-12,8,24);
      context.fillStyle=color;context.beginPath();context.moveTo(-21,11);context.lineTo(-17,-8);
      context.lineTo(-8,-14-kind*2);context.lineTo(9,-14-kind*2);context.lineTo(18,-8);context.lineTo(21,11);
      context.quadraticCurveTo(0,17,-21,11);context.fill();
      context.fillStyle='#172735';context.fillRect(-11,-8,22,8);
      context.fillStyle='#ffe3ad';context.fillRect(-16,6,7,3);context.fillRect(9,6,7,3);context.restore();
    }
    function render(){
      const sky=context.createLinearGradient(0,0,0,horizon+58);sky.addColorStop(0,'#171031');sky.addColorStop(1,'#e48769');
      context.fillStyle=sky;context.fillRect(0,0,width,height);
      for(let i=0;i<8;i++){
        const peak=i*95-40;
        context.fillStyle=i%2?'#2e1c3e':'#372044';context.beginPath();context.moveTo(peak-65,horizon+45);
        context.lineTo(peak,horizon-27+Math.sin(i*9)*19);context.lineTo(peak+85,horizon+45);context.fill();
      }
      context.fillStyle='#46334b';context.fillRect(0,horizon+30,width,height);
      trapezoid(23,275,'#ca8074');trapezoid(18,252,'#202d3c');
      for(let marker=0;marker<12;marker++){
        const position=(marker/12+meters*.013)%1;
        const y=horizon+(height-horizon)*position**2;
        const end=Math.min(1,position+.039);
        const nextY=horizon+(height-horizon)*end**2;
        for(const side of [-1,1]){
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
      const whole=Math.floor(meters);
      if(lastStats!==whole){
        lastStats=whole;
        api.stats.textContent=whole+' m / Best '+best+' m / Speed '+Math.round(90*pace(meters)*vehicle.speed)+' km/h';
      }
    }
    function steer(direction:number){target=clampLane(target+direction);}
    function reset(){
      vehicle=vehicles.find(item=>item.name===choice.value)??vehicles[0];
      const personalBest=Math.floor(meters)>best;
      best=Math.max(best,Math.floor(meters));
      target=x=meters=missed=0;next=.75;traffic=[];lastStats=-1;render();
      if(personalBest)api.save();
    }
    pads(api,[['Steer left',()=>steer(-1)],['Steer right',()=>steer(1)]]);
    reset();
    return {
      reset,
      frame(dt){
        const speed=pace(meters)*vehicle.speed;
        meters+=dt*speed*29;
        x+=(target-x)*Math.min(1,vehicle.handling*dt);
        next-=dt;
        if(next<=0) {
          traffic.push({lane:lanes[Math.floor(Math.random()*3)],distance:.06,kind:missed++%3});
          next=Math.max(.44,1.11/speed);
        }
        for(let i=traffic.length-1;i>=0;i--){
          const obstacle=traffic[i];
          obstacle.distance+=dt*.43*speed;
          if(collision(x,obstacle)){best=Math.max(best,Math.floor(meters));render();api.finish('Collision',Math.floor(meters));return;}
          if(obstacle.distance>1.08)traffic.splice(i,1);
        }
        render();
      },
      input(key){
        if(key==='a'||key==='arrowleft')steer(-1);
        else if(key==='d'||key==='arrowright')steer(1);
        else return false;
        return true;
      },
      snapshot:()=>({best:Math.max(best,Math.floor(meters))}),
    };
  },
});
