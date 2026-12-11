import {BoxGeometry,Color,ConeGeometry,Fog,Mesh,MeshBasicMaterial,MeshLambertMaterial,TorusGeometry,AmbientLight,DirectionalLight} from 'three';
import {gameModule} from '../arcade/session';
import {world} from '../arcade/scene3d';
import {bestOf,pads} from '../arcade/canvas';
import {changeLane,lanePosition,obstacleHit,runnerSpeed,type ObstacleKind} from './model';

type Entity={slot:Mesh;lane:number;kind:ObstacleKind|'coin';alive:boolean};
export const module=gameModule({
  instructions:'Change lanes, jump over blocks and slide under beams. Use arrows or WASD. Swipe on the course or use the controls below.',
  create(api,progress){
    const {scene,camera,canvas,quality,render,dispose}=world(api,'Infinite Runner 3D course');
    scene.background=new Color('#151937');scene.fog=new Fog(0x151937,15,58);
    scene.add(new AmbientLight(0xb0b9f4,1.3));
    const sun=new DirectionalLight(0xffd6bc,2);sun.position.set(4,12,5);scene.add(sun);
    const road=new Mesh(new BoxGeometry(5.5,.16,95),new MeshLambertMaterial({color:0x243d50}));
    road.position.set(0,-.09,-40);scene.add(road);
    const qualityPicker=document.createElement('select');qualityPicker.setAttribute('aria-label','Runner render quality');
    for(const option of ['Standard','Low'])qualityPicker.add(new Option(option,option));
    const label=document.createElement('label');label.append('Quality ',qualityPicker);api.setup.append(label);

    const avatar=new Mesh(new BoxGeometry(.54,1.05,.42),new MeshLambertMaterial({color:0x22d3ee}));
    scene.add(avatar);
    const stripes:Array<{mesh:Mesh;start:number}>=[];
    const stripeGeo=new BoxGeometry(.035,.013,1.35),stripeMaterial=new MeshBasicMaterial({color:0xb4aeca});
    for(let i=0;i<18;i++)for(const x of [-.8,.8]){
      const mesh=new Mesh(stripeGeo,stripeMaterial);mesh.position.set(x,0,-i*4);
      scene.add(mesh);stripes.push({mesh,start:-i*4});
    }
    const palms:Array<{mesh:Mesh;start:number}>=[];
    const treeGeometry=new ConeGeometry(.88,2.8,5),treeMaterial=new MeshLambertMaterial({color:0x54749a});
    for(let i=0;i<24;i++){
      const mesh=new Mesh(treeGeometry,treeMaterial);
      mesh.position.set((i%2?1:-1)*(3.7+(i%4)*.8),1.4,-Math.floor(i/2)*5);
      mesh.rotation.y=i*.71;
      scene.add(mesh);palms.push({mesh,start:mesh.position.z});
    }
    const geometries={
      barrier:new BoxGeometry(1.1,.65,.65),beam:new BoxGeometry(1.32,.34,.7),coin:new TorusGeometry(.21,.07,6,12),
    };
    const materials={
      barrier:new MeshLambertMaterial({color:0xec9378}),beam:new MeshLambertMaterial({color:0xa08df8}),coin:new MeshBasicMaterial({color:0xffd379}),
    };
    const pool:Entity[]=[];
    for(const kind of ['barrier','beam','coin'] as const)for(let i=0;i<15;i++){
      const slot=new Mesh(geometries[kind],materials[kind]);slot.visible=false;scene.add(slot);
      pool.push({slot,lane:0,kind,alive:false});
    }
    let lane=0,x=0,y=0,vy=0,slide=0,distance=0,coins=0,best=bestOf(progress),next=0,rows=0,lastLabel='';
    function spawn(kind:Entity['kind'],lane:number,z:number){
      const entity=pool.find(item=>!item.alive&&item.kind===kind);
      if(!entity)return;
      entity.alive=entity.slot.visible=true;entity.lane=lane;
      entity.slot.position.set(lanePosition(lane),kind==='barrier'?.325:kind==='beam'?1.13:.55,z);
    }
    function jump(){if(y===0&&slide<=0)vy=6.9;}
    function duck(){if(y===0)slide=.7;}
    const change=(offset:number)=>{lane=changeLane(lane,offset);};
    const action=(key:string)=>{
      if(key==='arrowleft'||key==='a')change(-1);
      else if(key==='arrowright'||key==='d')change(1);
      else if(key===' '||key==='arrowup'||key==='w')jump();
      else if(key==='arrowdown'||key==='s')duck();
      else return false;
      return true;
    };
    let finger:{id:number;x:number;y:number}|undefined;
    canvas.addEventListener('pointerdown',event=>{
      if(!api.active()||event.pointerType==='mouse')return;
      finger={id:event.pointerId,x:event.clientX,y:event.clientY};
      canvas.setPointerCapture(event.pointerId);
    },{signal:api.signal});
    canvas.addEventListener('pointermove',event=>{
      if(!finger||finger.id!==event.pointerId)return;
      const dx=event.clientX-finger.x,dy=event.clientY-finger.y;
      if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
      if(Math.abs(dx)>Math.abs(dy))change(Math.sign(dx));else if(dy<0)jump();else duck();
      finger=undefined;
    },{signal:api.signal});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{finger=undefined;},{signal:api.signal});
    pads(api,[['Left',()=>change(-1)],['Right',()=>change(1)],['Jump',jump],['Slide',duck]]);
    function draw(){
      avatar.position.set(x,y+(slide>0?.24:.53),0);
      avatar.scale.y=slide>0?.43:1;
      camera.position.set(x*.23,3.8,6.2);camera.lookAt(0,.5,-10);
      stripes.forEach(({mesh,start})=>mesh.position.z=((start+distance+72)%72+72)%72-67);
      palms.forEach(({mesh,start})=>mesh.position.z=((start+distance+65)%65+65)%65-60);
      const label=Math.floor(distance)+' m / Coins '+coins+' / Best '+best+' m';
      if(label!==lastLabel){api.stats.textContent=label;lastLabel=label;}
      render();
    }
    function reset(){
      const record = Math.floor(distance)>best;
      best=Math.max(best,Math.floor(distance));
      lane=x=y=vy=slide=distance=coins=rows=0;next=0;finger=undefined;
      for(const entity of pool)entity.alive=entity.slot.visible=false;
      quality(qualityPicker.value==='Low');draw();
      if(record)api.save();
    }
    reset();
    return {
      reset,
      frame(dt){
        const step=runnerSpeed(distance)*dt;
        distance+=step;x+=(lanePosition(lane)-x)*Math.min(1,dt*12);slide=Math.max(0,slide-dt);
        if(y>0||vy>0){y+=vy*dt;vy-=15*dt;if(y<0){y=0;vy=0;}}
        next-=step;
        if(next<=0){
          const occupied=Math.floor(Math.random()*3)-1;
          spawn(rows%3===2?'beam':'barrier',occupied,-43);
          if(rows++%2===0){
            const safe=occupied===0?1:0;
            for(let i=0;i<3;i++)spawn('coin',safe,-41+i*2);
          }
          next=Math.max(8,13-distance/160);
        }
        for(const entry of pool){
          if(!entry.alive)continue;
          const position=entry.slot.position;position.z+=step;
          if(entry.kind==='coin'){
            entry.slot.rotation.y+=dt*4;
            if(Math.abs(x-position.x)<.55&&Math.abs(position.z)<.8&&y<.85){
              coins++;entry.alive=entry.slot.visible=false;api.sound();
            }
          }else if(obstacleHit(entry.kind,x,y,slide>0,entry.lane,position.z)){
            best=Math.max(best,Math.floor(distance));draw();api.finish('Run ended',Math.floor(distance)+coins*25);return;
          }
          if(position.z>5)entry.alive=entry.slot.visible=false;
        }
        draw();
      },
      input:action,snapshot:()=>({best:Math.max(best,Math.floor(distance))}),dispose,
    };
  },
});
