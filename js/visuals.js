import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {basic,BASIC_NAMES} from './basic.js';
const {sin,cos,abs,min,max,PI}=Math,TAU=PI*2,R=Math.random,fr=x=>x-Math.floor(x);
const phys=o=>new T.MeshPhysicalMaterial({side:T.DoubleSide,envMapIntensity:1,...o});

export const MATERIAL_PRESETS={
 'Dark Chrome':()=>phys({color:0x33353c,metalness:1,roughness:.08,clearcoat:1,envMapIntensity:1.6}),
 'Frosted Glass':()=>phys({color:0xe6f2ff,transmission:.92,roughness:.38,ior:1.45,thickness:.8,clearcoat:.5,transparent:true}),
 'Hologram':()=>phys({color:0xbbccff,metalness:.85,roughness:.16,iridescence:1,iridescenceIOR:2,iridescenceThicknessRange:[100,800],envMapIntensity:1.4}),
 'Pure Wireframe':()=>new T.MeshBasicMaterial({color:0x4ef2ff,wireframe:true}),
 'Minimal White':()=>phys({color:0xeeebe6,roughness:.82,clearcoat:.15}),
 'Gold Vintage':()=>phys({color:0xc9973f,metalness:1,roughness:.3,clearcoat:.4})
};
export const MATERIAL_NAMES=['Sắc màu',...Object.keys(MATERIAL_PRESETS)];

// Thêm mô hình riêng: 'Tên vật thể': './assets/models/ten-file.glb'
export const MODELS={};
export async function loadCustomGLB(url,matName){
  const {scene}=await new GLTFLoader().loadAsync(url);
  const box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3()),s=4/(Math.max(size.x,size.y,size.z)||1);
  scene.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-s);scene.scale.setScalar(s);
  if(MATERIAL_PRESETS[matName]){const m=MATERIAL_PRESETS[matName]();scene.traverse(o=>{if(o.isMesh)o.material=m})}
  return new T.Group().add(scene);
}

function canvasTex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function kit(matName){
  const group=new T.Group();
  const skin=(color,o={})=>MATERIAL_PRESETS[matName]?.()??phys({color,roughness:.3,clearcoat:1,...o});
  const glow=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
  const add=(geo,mat,p=[0,0,0],par=group)=>{const m=new T.Mesh(geo,mat);m.position.set(...p);par.add(m);return m};
  const node=(par=group,p=[0,0,0])=>{const g=new T.Group();g.position.set(...p);par.add(g);return g};
  const dot=canvasTex(64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64)});
  const dust=(n,color,size,f,par=group)=>{const a=new Float32Array(n*3),g=new T.BufferGeometry(),seed=[...Array(n)].map(()=>[R(),R(),R()]);g.setAttribute('position',new T.BufferAttribute(a,3));const p=new T.Points(g,new T.PointsMaterial({color,size,map:dot,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));p.frustumCulled=false;par.add(p);return t=>{seed.forEach((s,i)=>a.set(f(s,t,i),i*3));g.attributes.position.needsUpdate=true}};
  const tube=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),48,r,8);
  const lathe=(pts,n=64)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
  return {group,skin,glow,add,node,dust,tube,lathe};
}

const DETAILED={
'Đĩa than'(k){
  const deck=k.node();deck.rotation.x=.55;const disc=k.node(deck);
  const groove=canvasTex(1024,(x,s)=>{x.fillStyle='#777';x.fillRect(0,0,s,s);for(let r=170;r<505;r+=3){x.strokeStyle=r%48<4?'#333':r%6?'#bbb':'#555';x.beginPath();x.arc(512,512,r,0,TAU);x.stroke()}for(let i=0;i<5;i++){x.fillStyle='#fff1';x.beginPath();x.moveTo(512,512);x.arc(512,512,505,i*1.3,i*1.3+.25);x.fill()}});
  groove.colorSpace=T.NoColorSpace;
  const vin=k.skin(0x0c0a10,{roughness:.55,roughnessMap:groove,bumpMap:groove,bumpScale:2,iridescence:.35});
  k.add(new T.CylinderGeometry(2,2,.08,128),vin,[0,0,0],disc);
  k.add(new T.TorusGeometry(2,.035,12,128),k.skin(0x222222,{metalness:1}),[0,0,0],disc).rotation.x=PI/2;
  const label=canvasTex(512,x=>{const g=x.createLinearGradient(0,0,512,512);g.addColorStop(0,'#ff4d8d');g.addColorStop(1,'#ffb703');x.fillStyle=g;x.fillRect(0,0,512,512);x.fillStyle='#1b1030';x.textAlign='center';x.font='700 52px serif';x.fillText('Đĩa Nhạc 3D',256,150);x.font='30px sans-serif';x.fillText('Mặt A, 33⅓ vòng/phút',256,385);x.strokeStyle='#fff9';x.lineWidth=5;x.beginPath();x.arc(256,256,225,0,TAU);x.stroke()});
  k.add(new T.CircleGeometry(.68,64),new T.MeshStandardMaterial({map:label,roughness:.6}),[0,.045,0],disc).rotation.x=-PI/2;
  const metal=k.skin(0xdfe4ee,{metalness:1,roughness:.15});
  k.add(new T.CylinderGeometry(.06,.06,.3,24),metal,[0,.15,0],deck);
  const base=k.node(deck,[2.25,.1,-1.3]);k.add(new T.CylinderGeometry(.3,.36,.22,32),metal,[0,0,0],base);
  const arm=k.node(base,[0,.25,0]);k.add(k.tube([[0,0,-.4],[0,0,.6],[-.2,0,1.4],[-.75,-.1,2]],.045),metal,[0,0,0],arm);
  const cw=k.add(new T.CylinderGeometry(.18,.18,.3,32),metal,[0,0,-.5],arm);cw.rotation.x=PI/2;
  k.add(new T.BoxGeometry(.22,.1,.4),k.skin(0x22d3ee),[-.8,-.12,2.05],arm).rotation.y=-.7;
  k.add(new T.ConeGeometry(.03,.14,8),k.glow('#ffd166'),[-.85,-.23,2.1],arm).rotation.x=PI;
  const d=k.dust(220,'#ffd6f0',.07,([a,b,c],t)=>[cos(a*TAU+t*.1)*(2.3+b*1.5),sin(t*.5+c*9)*.4+(c-.5)*2,sin(a*TAU+t*.1)*(2.3+b*1.5)]);
  return (t,b,m,h,dt)=>{disc.rotation.y-=dt*(1.6+m);arm.rotation.x=-b*.06+sin(t*7)*.003;d(t)};
},
'Sứa'(k){
  const body=k.node(k.group,[0,.7,0]);
  const geo=k.lathe([[0,1.05],[.45,1],[.85,.78],[1.18,.4],[1.32,0],[1.22,-.08]],72),base=geo.attributes.position.array.slice();
  k.add(geo,k.skin(0xd98bff,{transparent:true,opacity:.42,transmission:.5,roughness:.15,iridescence:1,emissive:0x40106a}),[0,0,0],body);
  for(let i=0;i<4;i++){const g=k.add(new T.TorusGeometry(.25,.06,12,32,PI*1.5),k.glow('#ff6ad5'),[cos(i*PI/2)*.4,.55,sin(i*PI/2)*.4],body);g.rotation.set(PI/2,0,i*PI/2+PI/4)}
  const arms=[0,1,2,3].map(i=>{const g=new T.PlaneGeometry(.35,2.6,4,40);const n=k.node(body,[0,-1.2,0]);n.rotation.y=i*PI/2;k.add(g,k.skin(0xffa6e7,{transparent:true,opacity:.55,emissive:0x501040}),[0,0,0],n);return[g,g.attributes.position.array.slice()]});
  const lines=[...Array(18)].map((_,i)=>{const g=new T.BufferGeometry().setFromPoints([...Array(40)].map(()=>new T.Vector3()));const l=new T.Line(g,new T.LineBasicMaterial({color:i%2?'#8be9ff':'#c99bff',transparent:true,opacity:.8}));l.frustumCulled=false;body.add(l);return g.attributes.position});
  const d=k.dust(260,'#9fe8ff',.08,([a,b,c],t)=>[(a-.5)*7+sin(t+c*9)*.2,(fr(b+t*.04)-.5)*6,(c-.5)*5]);
  return (t,b)=>{
    const s=sin(t*2)*.09+b*.18,p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2],a=Math.atan2(z,x),rim=max(0,1-y),q=1-s*rim+sin(a*16+t*3)*.035*rim*rim;p.setXYZ(i,x*q,y*(1+s*.6)+sin(a*8-t*2)*.05*rim*rim,z*q)}
    p.needsUpdate=true;geo.computeVertexNormals();
    arms.forEach(([g,o],j)=>{const q=g.attributes.position;for(let i=0;i<q.count;i++){const y=o[i*3+1],v=(1.3-y)/2.6,w=o[i*3]*(1-v*.7)*(1+sin(y*14+t*3)*.3),a=v*5+t*.7+j;q.setXYZ(i,w*cos(a)+sin(t*2-v*5+j)*v*.3,y,w*sin(a)+.12)}q.needsUpdate=true;g.computeVertexNormals()});
    lines.forEach((q,i)=>{const a=i/18*TAU;for(let j=0;j<40;j++){const v=j/39,r=(1.2-s)*(1-v*.35)+sin(t*2.2-v*7+i)*v*.28;q.setXYZ(j,cos(a)*r,-v*3.2,sin(a)*r+cos(t*1.7-v*6+i*2)*v*.25)}q.needsUpdate=true});
    k.group.position.y=sin(t*2-1)*.2;d(t);
  };
},
'Cánh bướm'(k){
  const art=(c1,c2)=>{const t=canvasTex(512,x=>{const g=x.createRadialGradient(0,300,20,0,300,520);g.addColorStop(0,'#160b2e');g.addColorStop(.35,c1);g.addColorStop(.75,c2);g.addColorStop(1,'#10061f');x.fillStyle=g;x.fillRect(0,0,512,512);x.strokeStyle='#10061fcc';x.lineWidth=5;for(let i=0;i<11;i++){x.beginPath();x.moveTo(0,270);x.quadraticCurveTo(200,i*30+100,520,i*62-60);x.stroke()}x.fillStyle='#fff';for(let i=0;i<70;i++){x.beginPath();x.arc(430+R()*70,R()*512,2+R()*5,0,TAU);x.fill()}});t.repeat.set(1/2.2,1/3.3);t.offset.set(0,.48);return t};
  const wing=(pts,tex)=>{const s=new T.Shape();s.moveTo(0,0);s.splineThru(pts.map(p=>new T.Vector2(...p)));s.lineTo(0,0);return[new T.ExtrudeGeometry(s,{depth:.015,bevelEnabled:false,curveSegments:40}),k.skin(0xffffff,{map:tex,emissiveMap:tex,emissive:0x1c1c1c,iridescence:.25,roughness:.6,clearcoat:.2,side:T.DoubleSide})]};
  const fore=wing([[.3,.7],[1.2,1.6],[2.1,1.6],[1.9,.8],[1.2,.15],[.4,0]],art('#22d3ee','#7c3aed')),hind=wing([[.9,.05],[1.6,-.5],[1.4,-1.2],[.8,-1.5],[.35,-1]],art('#ffd166','#ff4d8d'));
  const wings=[1,-1].map(side=>[fore,hind].map(([g,m])=>{const n=k.node();n.scale.x=side;k.add(g,m,[.05,0,0],n);k.add(k.tube([[0,0,.03],[.7,g===fore[0]?.7:-.5,.03],[1.4,g===fore[0]?1.2:-.9,.03]],.012),k.glow('#fff1b8'),[0,0,0],n);return[n,side]}));
  const dark=k.skin(0x2b1650,{metalness:.5});
  k.add(k.lathe([[0,-1.1],[.1,-.8],[.13,-.35],[.07,-.15],[.15,.15],[.07,.35],[.13,.55],[0,.7]],24),dark);
  [-1,1].forEach(s=>{k.add(k.tube([[0,.6,0],[s*.25,1.1,.1],[s*.6,1.45,.05]],.015),dark);k.add(new T.SphereGeometry(.05,12,12),k.glow('#ffd166'),[s*.6,1.45,.05]);k.add(new T.SphereGeometry(.07,16,16),k.glow('#22d3ee'),[s*.09,.6,.09])});
  const d=k.dust(380,'#ffe27a',.08,([a,b,c],t)=>{const q=fr(a+t*.18);return[(b-.5)*6*q+sin(t+c*9)*.2,(c-.5)*3*q-q*q*2,sin(a*30)*q*1.5]});
  return (t,bass,mid,high)=>{const f=.15+(sin(t*2.2)*.5+.5)*1+bass*.3;wings.forEach(w=>w.forEach(([n,s],i)=>n.rotation.y=-s*(f*(i?.85:1)+sin(t*2.2-i*.6)*.08*(1+high*3))));k.group.rotation.x=-.45;k.group.position.y=sin(t*2.2+1)*.18;d(t*(1+mid))};
},
'Hoa nở'(k){
  const flower=k.node(k.group,[0,.4,0]);flower.rotation.x=.75;
  const petalTex=(a,b)=>canvasTex(256,x=>{const g=x.createLinearGradient(0,256,0,0);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,256,256);x.strokeStyle='#fff4';for(let i=0;i<=8;i++){x.beginPath();x.moveTo(128,256);x.quadraticCurveTo(i*32,120,i*32,0);x.stroke()}});
  const petal=(w,l)=>{const g=new T.PlaneGeometry(1,1,12,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=p.getY(i)+.5,x=u*w*sin(PI*min(v*.85+.05,1))**.7;p.setXYZ(i,x,x*x*.55+v*v*.3,v*l)}g.computeVertexNormals();return g};
  const petals=[];[[12,.55,1.8,'#7b2cbf','#ff7ab6',0],[9,.45,1.35,'#c9184a','#ffb3c6',1],[7,.32,.9,'#ff5d8f','#fff0a8',2]].forEach(([n,w,l,a,b,ring])=>{const g=petal(w,l),m=k.skin(0xffffff,{map:petalTex(a,b),emissive:0x2a0a18,roughness:.45,side:T.DoubleSide});for(let i=0;i<n;i++){const o=k.node(flower,[0,ring*.07,0]);o.rotation.y=i/n*TAU+ring*.3;petals.push([k.add(g,m,[0,0,0],o),ring,i])}});
  for(let i=0;i<22;i++){const a=i*2.4,r=.05+i*.012,y=.55+R()*.25;k.add(k.tube([[0,.1,0],[cos(a)*r,y*.7,sin(a)*r],[cos(a)*r*1.8,y,sin(a)*r*1.8]],.012),k.skin(0xffb703),[0,0,0],flower);k.add(new T.SphereGeometry(.04,10,10),k.glow('#ffe45e'),[cos(a)*r*1.8,y,sin(a)*r*1.8],flower)}
  const green=k.skin(0x2d9a54,{roughness:.5,side:T.DoubleSide});
  k.add(k.tube([[0,.4,0],[.15,-.8,-.2],[-.1,-1.8,0],[0,-2.7,0]],.07),green);
  [[1,-1.1],[-1,-1.8]].forEach(([s,y])=>{const l=k.add(petal(.4,1.4),green,[0,y,0]);l.rotation.set(-.4,s*PI/2,0)});
  const d=k.dust(300,'#ffd9ec',.07,([a,b,c],t)=>[sin(a*TAU+t*.2)*(1+b*2),(fr(c+t*.05)-.5)*5,cos(a*TAU+t*.2)*(1+b*2)]);
  return (t,bass,mid)=>{const open=sin(t*.45)*.5+.5;petals.forEach(([p,ring,i])=>p.rotation.x=-(1.45-open*(1.3-ring*.4))+sin(t*1.5+i)*.03*(1+mid*3));flower.scale.setScalar(1+bass*.07);flower.rotation.y=t*.15;d(t)};
},
'Đồng hồ cát'(k){
  const h=k.node();
  k.add(k.lathe([[.95,-1.8],[1,-1.45],[.8,-.85],[.1,-.08],[.1,.08],[.8,.85],[1,1.45],[.95,1.8]]),k.skin(0xbfeaff,{transparent:true,opacity:.2,roughness:0,iridescence:.8,depthWrite:false}),[0,0,0],h);
  const wood=k.skin(0x7a3e1d,{roughness:.35}),gold=k.skin(0xe0a83a,{metalness:1,roughness:.22});
  [-1,1].forEach(s=>{const cap=k.add(k.lathe([[0,0],[1.35,0],[1.4,.08],[1.2,.14],[1.3,.24],[0,.28]]),wood,[0,s*1.8,0],h);cap.scale.y=s;[1.82,2.02].forEach(y=>k.add(new T.TorusGeometry(1.33,.035,10,80),gold,[0,s*y,0],h).rotation.x=PI/2);k.add(new T.SphereGeometry(.14,24,24),k.glow('#22d3ee'),[0,s*2.14,0],h)});
  for(let i=0;i<4;i++){const a=i*PI/2+PI/4;k.add(k.tube([...Array(9)].map((_,j)=>{const q=a+sin(j/8*PI)*.25;return[cos(q)*1.18,-1.8+j*.45,sin(q)*1.18]}),.055),gold,[0,0,0],h)}
  const grain=canvasTex(256,x=>{x.fillStyle='#e8a93c';x.fillRect(0,0,256,256);for(let i=0;i<4000;i++){x.fillStyle=['#fff0b0','#c9781c','#ffd166'][i%3];x.fillRect(R()*256,R()*256,2,2)}});
  const sand=new T.MeshStandardMaterial({map:grain,emissive:0x6a3a00,roughness:.9});
  const top=k.add(k.lathe([[0,0],[.08,.02],[.72,.75],[.4,.68],[0,.55]]),sand,[0,.08,0],h),bottom=k.add(k.lathe([[0,0],[.9,0],[.8,.18],[.35,.55],[0,.85]]),sand,[0,-1.77,0],h);
  const flow=k.dust(120,'#ffd166',.07,([a,b,c],t)=>[(b-.5)*.07,-fr(a+t*.9)*1.6,(c-.5)*.07],h);
  const d=k.dust(240,'#ffe8b0',.07,([a,b,c],t)=>[cos(a*TAU+t*.25)*(1.7+b),sin(t*.4+c*9)*2,sin(a*TAU+t*.25)*(1.7+b)]);
  return (t,bass,mid)=>{const q=fr(t/12),f=max(0,(q-.86)/.14),p=min(1,q/.86);h.rotation.z=PI*f*f*(3-2*f);
    // hết cát thì xoay 180 độ, cát bắt đầu lại
    top.scale.setScalar(max(.02,1-p));bottom.scale.set(.3+p*.7,max(.02,p),.3+p*.7);h.position.y=sin(t*.9)*.12;h.scale.setScalar(1+bass*.04);k.group.rotation.y=t*.2+mid*.2;flow(t);d(t)};
}};

export const NAMES=[...Object.keys(DETAILED),...BASIC_NAMES.filter(n=>!DETAILED[n])];
export const VISUAL_FACTORIES=Object.fromEntries(NAMES.map(n=>[n,matName=>{
  if(!DETAILED[n])return basic(n,matName,MATERIAL_PRESETS[matName]);
  const k=kit(matName);return{group:k.group,update:DETAILED[n](k)};
}]));
