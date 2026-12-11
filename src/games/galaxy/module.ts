import { gameModule } from '../arcade/session';
import { bestOf,canvas2d,pads } from '../arcade/canvas';
import { bossWave,enemyHealth,enemyPoints,overlaps,waveSize,type Body,type Enemy } from './model';
import release from './game.json';

const width=440,height=500;
const clamp=(value:number)=>Math.max(20,Math.min(width-20,value));
type Pickup=Body&{rapid:boolean};
type Bolt=Body&{dx:number;dy:number};
type Spark=Body&{time:number};
type Flight=Enemy&{pattern:number};

export const module={...gameModule({
  instructions:'Steer with the arrow keys or drag the ship. Press Space or Fire to shoot. Collect shields and rapid-fire upgrades.',
  create(api,progress) {
    const {context,canvas}=canvas2d(api,width,height);
    canvas.setAttribute('aria-label','Galaxy Defender flight area');
    canvas.style.width='min(100%, 440px, calc(100dvh - 170px))';
    let position=width/2,desired=position,elapsed=0,score=0,best=bestOf(progress),wave=1,shield=3,rapid=0,cooldown=0,delay=0,index=0,intermission=0;
    let enemies:Flight[]=[];
    let bolts:Bolt[]=[],hostile:Bolt[]=[],pickups:Pickup[]=[],sparks:Spark[]=[];
    const pilot=()=>({x:position,y:height-34});
    const nebula=document.createElement('canvas');
    nebula.width=width;nebula.height=height;
    const backdrop=nebula.getContext('2d')!;
    backdrop.fillStyle='#080e1d';backdrop.fillRect(0,0,width,height);
    for(const [x,y,r,color] of [[95,160,190,'#26476c'],[335,320,172,'#492c60']] as const){
      const halo=backdrop.createRadialGradient(x,y,0,x,y,r);
      halo.addColorStop(0,color);halo.addColorStop(1,'#080e1d00');
      backdrop.fillStyle=halo;backdrop.fillRect(0,0,width,height);
    }
    function ship(x:number,y:number,scale:number,color:string,enemy=false,bank=0){
      context.save();context.translate(x,y);context.scale(scale,enemy?-scale:scale);
      context.rotate(bank);
      context.fillStyle=color;context.beginPath();context.moveTo(0,-18);context.lineTo(19,13);
      context.lineTo(5,8);context.lineTo(0,14);context.lineTo(-5,8);context.lineTo(-19,13);context.closePath();context.fill();
      context.fillStyle='#10182788';context.beginPath();
      context.moveTo(0,-18);context.lineTo(19,13);context.lineTo(5,8);context.closePath();context.fill();
      context.fillStyle='#1a2940';context.beginPath();context.ellipse(0,-4,3,7,0,0,Math.PI*2);context.fill();
      context.strokeStyle='#d8edff88';context.beginPath();context.moveTo(0,-13);context.lineTo(-12,9);context.stroke();
      context.fillStyle=enemy?'#ffac9a':'#d6fbff';context.fillRect(-3,12,6,4);
      if(!enemy){context.fillStyle='#76cafe';context.fillRect(-2,16,4,6+(api.reduced()?0:3*Math.sin(elapsed*17)));}
      context.restore();
    }
    function render(){
      context.drawImage(nebula,0,0);
      const reduced=api.reduced();
      for(let i=0;i<78;i++){
        context.fillStyle=i%9?'#2d4868':'#c2e2fa';
        const y=(i*119+(reduced?0:elapsed*(i%3===0?42:18)))%height;
        context.fillRect((i*1927)%width,y,i%3===0?2:1,i%3===0?2:1);
      }
      for(const enemy of enemies){
        ship(enemy.x,enemy.y,enemy.boss?2.5:1,enemy.boss?'#ff9e61':'#d084ff',true);
        if(enemy.boss){
          context.fillStyle='#654047';context.fillRect(enemy.x-42,enemy.y-46,84,4);
          context.fillStyle='#f9846c';context.fillRect(enemy.x-42,enemy.y-46,84*enemy.health/enemyHealth(wave),4);
        }
      }
      for(const [projectiles,color] of [[bolts,'#69edff'],[hostile,'#ff9a76']] as const){
        context.fillStyle=color;for(const shot of projectiles)context.fillRect(shot.x-2,shot.y-5,4,10);
      }
      for(const power of pickups){
        context.fillStyle=power.rapid?'#f3bb6b':'#6cdbad';
        context.beginPath();context.arc(power.x,power.y,8,0,Math.PI*2);context.fill();
        context.fillStyle='#0a1024';context.font='12px system-ui';context.fillText(power.rapid?'>':'+',power.x-4,power.y+4);
      }
      for(const spark of reduced?[]:sparks){
        context.globalAlpha=spark.time/.24;context.strokeStyle='#f1bb91';context.lineWidth=2;
        context.beginPath();context.arc(spark.x,spark.y,22*(1-spark.time/.24),0,Math.PI*2);context.stroke();
      }
      context.globalAlpha=1;
      ship(position,height-34,1.15,'#22d3ee',false,reduced?0:Math.max(-.19,Math.min(.19,(desired-position)*.003)));
      const line='Score '+score+' / Best '+best+' / Wave '+wave+' / Shield '+shield+(rapid>0?' / Rapid fire':'');
      if(api.stats.textContent!==line)api.stats.textContent=line;
    }
    function fire(){
      if(cooldown>0)return;
      bolts.push({x:position,y:height-53,dx:0,dy:-480});
      cooldown=rapid>0?.1:.21;
    }
    function advance(list:Bolt[],dt:number){
      for(let index=list.length-1;index>=0;index--){
        const shot=list[index];shot.x+=shot.dx*dt;shot.y+=shot.dy*dt;
        if(shot.y<0||shot.y>height||shot.x<0||shot.x>width)list.splice(index,1);
      }
    }
    function hitPlayer(){shield--;if(shield<=0){render();api.finish('Ship lost',score);}}
    function reset(){
      best=Math.max(best,score);position=desired=width/2;elapsed=score=index=cooldown=rapid=intermission=0;shield=3;wave=1;delay=.18;
      enemies=[];bolts=[];hostile=[];pickups=[];sparks=[];render();
    }
    function aim(event:PointerEvent){
      if(!api.active())return;
      const box=canvas.getBoundingClientRect();desired=clamp((event.clientX-box.left)*width/box.width);
    }
    canvas.addEventListener('pointerdown',event=>{
      if(!api.active())return;
      canvas.setPointerCapture(event.pointerId);
      aim(event);fire();
    },{signal:api.signal});
    canvas.addEventListener('pointermove',event=>{if(canvas.hasPointerCapture(event.pointerId))aim(event);},{signal:api.signal});
    pads(api,[['Move left',()=>{desired=clamp(desired-65);}],['Fire',fire],['Move right',()=>{desired=clamp(desired+65);}]]);
    reset();
    return {
      reset,
      frame(dt){
        elapsed+=dt;position+=(desired-position)*Math.min(1,dt*12);cooldown-=dt;rapid=Math.max(0,rapid-dt);delay-=dt;
        if(index<waveSize(wave)&&delay<=0){
          const boss=bossWave(wave),x=boss||index===0?width/2:60+((index*103+wave*29)%320);
          enemies.push({x,y:boss?-45:-15,origin:x,health:enemyHealth(wave),boss,cooldown:boss?1.3:2.25,pattern:index===0?0:(index+wave)%3});
          index++;delay=Math.max(.23,.68-wave*.035);
        }
        advance(bolts,dt);advance(hostile,dt);
        for(let i=enemies.length-1;i>=0;i--){
          const enemy=enemies[i];
          enemy.y+=enemy.boss?(enemy.y<95?60*dt:0):dt*(55+wave*8);
          const amplitude=enemy.boss?110:[8,27,40][enemy.pattern];
          const rate=enemy.boss?1.6:[2.3,1.8,2.9][enemy.pattern];
          enemy.x=enemy.origin+Math.sin(elapsed*rate+enemy.pattern)*amplitude;
          enemy.cooldown-=dt;
          if(enemy.cooldown<=0&&enemy.y<height*.75){
            for(const spread of (enemy.boss?[-75,0,75]:[0]))hostile.push({x:enemy.x,y:enemy.y+8,dx:spread,dy:150+wave*6});
            enemy.cooldown=enemy.boss?.63:2.4;
          }
          if(enemy.y>height+14||overlaps(enemy,pilot(),enemy.boss?36:23)){
            enemies.splice(i,1);hitPlayer();if(!api.active())return;continue;
          }
          for(let j=bolts.length-1;j>=0;j--){
            if(!overlaps(enemy,bolts[j],enemy.boss?36:17))continue;
            bolts.splice(j,1);
            if(--enemy.health>0)continue;
            enemies.splice(i,1);score+=enemyPoints(enemy.boss);
            const record=score>best;best=Math.max(best,score);if(record)api.save();
            api.sound();if(!api.reduced())sparks.push({x:enemy.x,y:enemy.y,time:.24});
            if(enemy.boss||score%180===0)pickups.push({x:enemy.x,y:enemy.y,rapid:Math.floor(score/180)%2===1});
            break;
          }
        }
        for(let i=hostile.length-1;i>=0;i--)if(overlaps(hostile[i],pilot(),15)){
          hostile.splice(i,1);hitPlayer();if(!api.active())return;
        }
        for(let i=pickups.length-1;i>=0;i--){
          const pickup=pickups[i];pickup.y+=dt*95;
          if(overlaps(pickup,pilot(),22)){
            if(pickup.rapid)rapid=8;else shield=Math.min(5,shield+1);
            api.sound();pickups.splice(i,1);
          }else if(pickup.y>height)pickups.splice(i,1);
        }
        sparks=sparks.filter(spark=>(spark.time-=dt)>0);
        if(enemies.length===0&&index===waveSize(wave)){
          intermission+=dt;
          if(intermission>=1){wave++;index=0;delay=.15;intermission=0;}
        }
        render();
      },
      input(key){
        if(key===' '||key==='enter')fire();
        else if(key==='arrowleft'||key==='a')desired=clamp(desired-34);
        else if(key==='arrowright'||key==='d')desired=clamp(desired+34);
        else return false;
        return true;
      },
      snapshot:()=>({best}),
    };
  },
}),version:release.version};
