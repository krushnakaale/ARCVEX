import {
  Material, Mesh, PerspectiveCamera, Scene, WebGLRenderer, type BufferGeometry,
} from 'three';
import type { ArcadeAPI } from './session';

export function world(api:ArcadeAPI,label:string) {
  const scene=new Scene(),camera=new PerspectiveCamera(62,1.6,.07,100);
  let renderer:WebGLRenderer;
  try{renderer=new WebGLRenderer({antialias:false,powerPreference:'low-power'});}
  catch{throw new Error('This game needs WebGL 2. Enable hardware acceleration or use a supported browser.');}
  const canvas=renderer.domElement;
  canvas.className='arcade-board';
  canvas.style.width='min(100%, 640px)';
  canvas.setAttribute('aria-label',label);
  api.stage.append(canvas);
  function quality(setting:boolean|number) {
    const width=typeof setting==='number'?setting:setting?320:640;
    renderer.setPixelRatio(1);
    renderer.setSize(width,width/1.6,false);
  }
  quality(false);
  function dispose() {
    const geometries=new Set<BufferGeometry>(),materials=new Set<Material>();
    scene.traverse(object=>{
      if(object instanceof Mesh){
        geometries.add(object.geometry);
        for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);
      }
    });
    geometries.forEach(geometry=>geometry.dispose());
    materials.forEach(material=>material.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {scene,camera,canvas,quality,dispose,render:()=>renderer.render(scene,camera)};
}
