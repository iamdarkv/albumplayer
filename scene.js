import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,100);cam.position.set(0,1.2,9);
  scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
  const key=new T.DirectionalLight(0xfff1e0,1.8);key.position.set(4,4,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  const rim=new T.SpotLight(0x66ddff,120,30,.7,.6);rim.position.set(-2,3,-5);
  const rim2=new T.PointLight(0xff4fa8,40);rim2.position.set(3,-1,-3);
  scene.add(key,rim,rim2,new T.AmbientLight(0xffffff,.18),new T.HemisphereLight(0xaaccff,0x221122,.35));
  const orbit=new OrbitControls(cam,canvas);orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=4;orbit.maxDistance=16;
  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));
  const bloom=new UnrealBloomPass(new T.Vector2(1,1),.55,.6,.35);composer.addPass(bloom);composer.addPass(new OutputPass());

  // Phông nền vẽ vào canvas để bloom không làm mất nền CSS
  const bg=document.createElement('canvas');bg.width=bg.height=512;
  const tex=new T.CanvasTexture(bg);tex.colorSpace=T.SRGBColorSpace;scene.background=tex;
  function setBackground({colors,glows=[],image,blur=0,dark=0,flat}){
    const x=bg.getContext('2d'),g=x.createLinearGradient(0,0,0,512);
    g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]||colors[0]);x.fillStyle=g;x.fillRect(0,0,512,512);
    glows.forEach((c,i)=>{const px=[130,400,280][i],py=[150,180,420][i],r=x.createRadialGradient(px,py,0,px,py,220);r.addColorStop(0,c+'40');r.addColorStop(1,c+'00');x.fillStyle=r;x.fillRect(0,0,512,512)});
    if(image){x.filter=`blur(${blur}px)`;x.drawImage(image,-30,-30,572,572);x.filter='none';x.fillStyle=`rgba(0,0,0,${dark})`;x.fillRect(0,0,512,512)}
    tex.needsUpdate=true;bloom.strength=flat?0:.55;
  }
  const bars=[...Array(96)].map((_,i)=>{const a=i/96*Math.PI*2,m=new T.Mesh(new T.BoxGeometry(.05,1,.05),new T.MeshBasicMaterial({color:new T.Color().setHSL(i/96,.85,.6)}));m.position.set(Math.cos(a)*3.6,-2.8,Math.sin(a)*3.6);scene.add(m);return m});
  const floor=new T.Mesh(new T.PlaneGeometry(14,14),new T.ShadowMaterial({opacity:.35}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.85;floor.receiveShadow=true;scene.add(floor);

  const holder=new T.Group();scene.add(holder);
  function setVisual(group){
    holder.children.slice().forEach(c=>{holder.remove(c);c.traverse(o=>{o.geometry?.dispose();[].concat(o.material||[]).forEach(m=>{m.map?.dispose();m.dispose()})})});
    group.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});
    holder.add(group);holder.scale.setScalar(.6);
  }
  function resize(){const w=innerWidth||1,h=innerHeight||1;renderer.setSize(w,h,false);composer.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?58:40;cam.updateProjectionMatrix()}
  addEventListener('resize',resize);resize();
  function render(t,bass,mid,freq){
    bars.forEach((b,i)=>{const k=i<48?i:95-i,v=freq?freq[2+k*3]/255:.08+.05*Math.sin(t*2+i*.3);b.scale.y=.04+v*v*1.4;b.position.y=-2.8+b.scale.y/2});
    rim.intensity=100+bass*300;rim2.intensity=30+mid*100;
    holder.scale.setScalar(Math.min(1,holder.scale.x+.03));
    orbit.update();composer.render();
  }
  return {setVisual,setBackground,render};
}
