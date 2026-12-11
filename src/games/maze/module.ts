import {BoxGeometry,Color,Fog,InstancedMesh,Mesh,MeshBasicMaterial,MeshLambertMaterial,Object3D,AmbientLight,DirectionalLight} from 'three';
import {gameModule} from '../arcade/session';
import {world} from '../arcade/scene3d';
import {pads} from '../arcade/canvas';
import {generateMaze,mazeSizes,openAt} from './model';

const movement=new Set(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright']);
export const module=gameModule({
  instructions:'Find the cyan exit. Use WASD to move, arrows to turn, or drag to look. On touchscreens, use the joystick below.',
  create(api,progress){
    const {scene,camera,canvas,quality,render,dispose}=world(api,'Maze first-person view');
    canvas.style.width='min(100%,640px,calc((100dvh - 140px) * 1.6))';
    scene.background=new Color('#0b1726');
    scene.fog=new Fog('#0b1726',3,13);
    scene.add(new AmbientLight(0xb5cefd,1.5));
    const sun=new DirectionalLight(0xffffff,1.5);sun.position.set(-3,9,4);scene.add(sun);
    const wallGeometry=new BoxGeometry(1,1.8,1),wallMaterial=new MeshLambertMaterial({color:0x466783});
    const floor=new Mesh(new BoxGeometry(1,.12,1),new MeshLambertMaterial({color:0x192b40}));
    scene.add(floor);
    const exit=new Mesh(new BoxGeometry(.55,1.05,.55),new MeshBasicMaterial({color:0x22d3ee,wireframe:true}));
    scene.add(exit);
    let walls:InstancedMesh | undefined;
    let map=generateMaze(9),x=1.5,z=1.5,direction=0,time=0,complete=0,previousSecond=-1;
    let joystick={x:0,y:0};
    const saved=progress&&typeof progress==='object'?progress as Record<string,unknown>:{};
    complete=typeof saved.complete==='number'&&Number.isSafeInteger(saved.complete)&&saved.complete>=0?saved.complete:0;
    const best:Record<string,number>={};
    const times=saved.best;
    if(times&&typeof times==='object')for(const key of Object.keys(mazeSizes)){
      const value=(times as Record<string,unknown>)[key];
      if(typeof value==='number'&&Number.isFinite(value)&&value>=0)best[key]=value;
    }
    let mode:keyof typeof mazeSizes='Easy';
    api.setup.innerHTML=`<label>Maze <select aria-label="Maze size"><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
      <label>Quality <select aria-label="Render quality"><option>Standard</option><option>Low</option></select></label>`;
    const size=api.setup.querySelector<HTMLSelectElement>('[aria-label="Maze size"]')!;
    const detail=api.setup.querySelector<HTMLSelectElement>('[aria-label="Render quality"]')!;
    const mapCanvas=document.createElement('canvas');mapCanvas.width=114;mapCanvas.height=114;
    mapCanvas.hidden=true;
    mapCanvas.setAttribute('aria-label','Minimap');
    Object.assign(mapCanvas.style,{position:'absolute',top:'6px',right:'8px',maxWidth:'26%',height:'auto',pointerEvents:'none'});
    const mini=mapCanvas.getContext('2d')!;
    api.stage.append(mapCanvas);
    const keys=new Set<string>();
    document.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()),{signal:api.signal});
    window.addEventListener('blur',()=>{keys.clear();joystick={x:0,y:0};},{signal:api.signal});
    canvas.addEventListener('pointerdown',event=>{
      if(api.active())canvas.setPointerCapture(event.pointerId);
    },{signal:api.signal});
    canvas.addEventListener('pointermove',event=>{
      if(canvas.hasPointerCapture(event.pointerId)&&api.active())direction-=event.movementX*.013;
    },{signal:api.signal});
    const stick=document.createElement('button');
    stick.type='button';stick.className='maze-stick';stick.textContent='Move';
    stick.setAttribute('aria-label','Movement joystick');
    stick.style.touchAction='none';
    const stickHelp=document.createElement('div');stickHelp.className='arcade-pads';stickHelp.append(stick);api.root.append(stickHelp);
    const touch=(event:PointerEvent)=>{
      const box=stick.getBoundingClientRect();
      joystick={x:Math.max(-1,Math.min(1,(event.clientX-box.left-box.width/2)/21)),
        y:Math.max(-1,Math.min(1,(event.clientY-box.top-box.height/2)/21))};
    };
    stick.addEventListener('pointerdown',event=>{stick.setPointerCapture(event.pointerId);touch(event);},{signal:api.signal});
    stick.addEventListener('pointermove',event=>{if(stick.hasPointerCapture(event.pointerId))touch(event);},{signal:api.signal});
    for(const action of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(action,()=>{joystick={x:0,y:0};},{signal:api.signal});
    pads(api,[['Turn left',()=>{direction+=Math.PI/2;}],['Turn right',()=>{direction-=Math.PI/2;}],['Minimap',()=>{mapCanvas.hidden=!mapCanvas.hidden;}]]);
    function draw(){
      camera.position.set(x,.72,z);
      camera.lookAt(x+Math.sin(direction),.72,z-Math.cos(direction));
      render();
      if(!mapCanvas.hidden){
        const unit=114/map.length;
        mini.fillStyle='#0a1420';mini.fillRect(0,0,114,114);
        mini.fillStyle='#587990';
        map.forEach((row,yy)=>row.forEach((cell,xx)=>{if(cell)mini.fillRect(xx*unit,yy*unit,unit,unit);}));
        mini.fillStyle='#22d3ee';mini.fillRect((map.length-2)*unit,(map.length-2)*unit,unit,unit);
        mini.fillStyle='#fff';mini.fillRect(x*unit-2,z*unit-2,4,4);
      }
      const second=Math.floor(time);
      if(previousSecond!==second){
        previousSecond=second;
        api.stats.textContent='Size '+mode+' / Time '+second+' s / Cleared '+complete+(best[mode]===undefined?'':' / Best '+best[mode]+' s');
      }
    }
    function reset(){
      mode=size.value as keyof typeof mazeSizes;
      map=generateMaze(mazeSizes[mode]);
      quality(detail.value==='Low');
      keys.clear();joystick={x:0,y:0};
      x=z=1.5;time=0;previousSecond=-1;direction=map[1][2]===0?Math.PI/2:Math.PI;
      if(walls){scene.remove(walls);walls.dispose();}
      walls=new InstancedMesh(wallGeometry,wallMaterial,map.flat().filter(Boolean).length);
      const transform=new Object3D();let wallIndex=0;
      map.forEach((row,yy)=>row.forEach((cell,xx)=>{
        if(cell&&walls){transform.position.set(xx+.5,.9,yy+.5);transform.updateMatrix();walls.setMatrixAt(wallIndex++,transform.matrix);}
      }));
      scene.add(walls);
      floor.position.set(map.length/2,-.06,map.length/2);floor.scale.set(map.length,1,map.length);
      exit.position.set(map.length-1.5,.52,map.length-1.5);
      draw();
    }
    reset();
    return {
      reset,
      frame(dt){
        time+=dt;
        direction+=dt*2.1*((keys.has('arrowleft')||keys.has('q') ? 1 : 0)-(keys.has('arrowright')||keys.has('e')?1:0));
        const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-joystick.y;
        const side=(keys.has('d')?1:0)-(keys.has('a')?1:0)+joystick.x;
        const factor=dt*3.2/Math.max(1,Math.hypot(forward,side));
        const nx=x+(Math.sin(direction)*forward+Math.cos(direction)*side)*factor;
        const nz=z+(-Math.cos(direction)*forward+Math.sin(direction)*side)*factor;
        if(openAt(map,nx,z))x=nx;
        if(openAt(map,x,nz))z=nz;
        if(Math.hypot(x-exit.position.x,z-exit.position.z)<.38){
          complete++;
          const seconds=Math.round(time*10)/10;
          best[mode]=Math.min(best[mode]??Infinity,seconds);previousSecond=-1;
          draw();api.finish('Maze cleared in '+seconds+' seconds',Math.max(1,Math.round(1000/time)));return;
        }
        draw();
      },
      input(key){if(!movement.has(key))return false;keys.add(key);return true;},
      snapshot:()=>({complete,best}),dispose(){walls?.dispose();dispose();},
    };
  },
});
