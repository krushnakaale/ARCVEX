import {BoxGeometry,CircleGeometry,Color,ConeGeometry,Fog,Group,InstancedMesh,Mesh,MeshBasicMaterial,MeshLambertMaterial,Object3D,TorusGeometry,AmbientLight,DirectionalLight} from 'three';
import {gameModule} from '../arcade/session';
import {world} from '../arcade/scene3d';
import {bestOf,pads} from '../arcade/canvas';
import {changeLane,lanePosition,obstacleHit,runnerSpeed,type ObstacleKind} from './model';
import {adaptiveQuality,renderQualities,type RenderQuality} from '../arcade/render-quality';
import release from './game.json';

type Entity={slot:Mesh;lane:number;kind:ObstacleKind|'coin';alive:boolean};
export const module={...gameModule({
  instructions:'Change lanes, jump over blocks and slide under beams. Use arrows or WASD. Swipe on the course or use the controls below.',
  create(api,progress){
    const {scene,camera,canvas,quality,render,dispose}=world(api,'Infinite Runner 3D course');
    canvas.style.width='min(100%,640px,max(220px,calc((100dvh - 170px) * 1.6)))';
    scene.background=new Color('#23314a');scene.fog=new Fog(0x23314a,16,64);
    scene.add(new AmbientLight(0xb0b9f4,1.3));
    const sun=new DirectionalLight(0xffd6bc,2);sun.position.set(4,12,5);scene.add(sun);
    const road=new Mesh(new BoxGeometry(5.5,.16,95),new MeshLambertMaterial({color:0x304353}));
    road.position.set(0,-.09,-40);scene.add(road);
    const ground=new Mesh(new BoxGeometry(75,.15,100),new MeshLambertMaterial({color:0x3b4557}));
    ground.position.set(0,-.18,-43);scene.add(ground);
    const qualityPicker=document.createElement('select');qualityPicker.setAttribute('aria-label','Runner render quality');
    for(const option of renderQualities)qualityPicker.add(new Option(option,option));
    const label=document.createElement('label');label.append('Quality ',qualityPicker);api.setup.append(label);

    const avatar=new Group();
    const suit=new MeshLambertMaterial({color:0x4ac3d6});
    const trim=new MeshLambertMaterial({color:0x183445});
    const avatarPart=(w:number,h:number,d:number,material:MeshLambertMaterial,x:number,y:number,z=0)=>{
      const part=new Mesh(new BoxGeometry(w,h,d),material);
      part.position.set(x,y,z);avatar.add(part);
      return part;
    };
    avatarPart(.40,.42,.30,suit,0,.65);
    avatarPart(.25,.24,.25,suit,0,.98);
    avatarPart(.21,.065,.04,trim,0,1.00,.13);
    const legs=[-.105,.105].map(x=>avatarPart(.13,.39,.15,trim,x,.22));
    const arms=[-.255,.255].map(x=>avatarPart(.105,.35,.13,suit,x,.64));
    scene.add(avatar);
    const shadow=new Mesh(new CircleGeometry(.38,14),new MeshBasicMaterial({color:0x0b1520,transparent:true,opacity:.34,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;scene.add(shadow);
    const transform=new Object3D();
    const stripeGeo=new BoxGeometry(.035,.013,1.35),stripeMaterial=new MeshBasicMaterial({color:0xb4aeca});
    const stripes=new InstancedMesh(stripeGeo,stripeMaterial,36);
    const trees=new InstancedMesh(new ConeGeometry(.85,3.2,6),new MeshLambertMaterial({color:0x4f7e7d}),28);
    const posts=new InstancedMesh(new BoxGeometry(.16,1.15,.16),new MeshLambertMaterial({color:0xf2a967}),16);
    for(const mesh of [stripes,trees,posts]){mesh.frustumCulled=false;scene.add(mesh);}
    const detail=adaptiveQuality(quality,preset=>{
      trees.count=preset==='Low'?12:preset==='Medium'?18:28;
      posts.visible=preset==='High'||preset==='Ultra';
      posts.count=preset==='Ultra'?16:10;
    });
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
      const reduced=api.reduced(),grounded=y===0;
      const stride=reduced||slide>0||!grounded?0:Math.sin(distance*1.8)*.58;
      avatar.position.set(x,y+(reduced?0:Math.abs(stride)*.055),0);
      avatar.scale.y=slide>0?.43:1;
      legs.forEach((leg,index)=>{leg.rotation.x=index===0?stride:-stride;});
      arms.forEach((arm,index)=>{arm.rotation.x=index===0?-stride:stride;});
      shadow.position.set(x,.005,0);shadow.scale.setScalar(1-Math.min(y,.9)*.3);
      camera.position.set(reduced?0:x*.23,3.8+(reduced?0:y*.12),6.2);camera.lookAt(0,.5,-10);
      for(let index=0;index<stripes.count;index++){
        transform.position.set(index%2?.8:-.8,0,wrap(-Math.floor(index/2)*4,72,67));
        transform.rotation.set(0,0,0);transform.scale.setScalar(1);
        transform.updateMatrix();stripes.setMatrixAt(index,transform.matrix);
      }
      stripes.instanceMatrix.needsUpdate=true;
      for(let index=0;index<trees.count;index++){
        const size=.68+(index%5)*.19;
        transform.position.set((index%2?1:-1)*(3.8+(index%4)*.7),1.6*size,wrap(-Math.floor(index/2)*5,70,65));
        transform.rotation.y=index*.71;transform.scale.setScalar(size);
        transform.updateMatrix();trees.setMatrixAt(index,transform.matrix);
      }
      trees.instanceMatrix.needsUpdate=true;
      if(posts.visible){
        for(let index=0;index<posts.count;index++){
          transform.position.set(index%2?2.9:-2.9,.55,wrap(-Math.floor(index/2)*9,72,67));
          transform.rotation.y=0;transform.scale.setScalar(1);
          transform.updateMatrix();posts.setMatrixAt(index,transform.matrix);
        }
        posts.instanceMatrix.needsUpdate=true;
      }
      const label=Math.floor(distance)+' m / Coins '+coins+' / Best '+best+' m';
      if(label!==lastLabel){api.stats.textContent=label;lastLabel=label;}
      render();
    }
    function wrap(start:number,length:number,back:number){
      return ((start+distance)%length+length)%length-back;
    }
    function reset(){
      const record = Math.floor(distance)>best;
      best=Math.max(best,Math.floor(distance));
      lane=x=y=vy=slide=distance=coins=rows=0;next=0;finger=undefined;
      for(const entity of pool)entity.alive=entity.slot.visible=false;
      detail.reset(qualityPicker.value as RenderQuality);draw();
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
        if(detail.shouldRender(dt))draw();
      },
      input:action,snapshot:()=>({best:Math.max(best,Math.floor(distance))}),
      dispose(){stripes.dispose();trees.dispose();posts.dispose();dispose();},
    };
  },
}),version:release.version};
