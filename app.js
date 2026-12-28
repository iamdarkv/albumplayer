const $=id=>document.getElementById(id),R=Math.random,{min,max}=Math;
let NAMES=[],MATERIAL_NAMES=[],VISUAL_FACTORIES,MODELS={},loadCustomGLB;
try{({NAMES,MATERIAL_NAMES,VISUAL_FACTORIES,MODELS,loadCustomGLB}=await import('./visuals.js'))}catch(e){console.error(e)}
const tracks=[];let cur=-1,shuffle=false,repeat=false,obj='Đĩa than',matName='Sắc màu',accent='#a5b4fc';
let view,current,token=0;
async function build(){if(!view)return;const id=++token;let next;
try{next=MODELS[obj]?{group:await loadCustomGLB(MODELS[obj],matName),update(){}}:VISUAL_FACTORIES[obj](matName)}catch(e){console.error(e);next=VISUAL_FACTORIES[obj](matName)}
if(id!==token)return;current=next;view.setVisual(next.group)}
const audio=new Audio();let ac,an,freq;
function initAudio(){if(!ac){ac=new AudioContext();an=ac.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.75;ac.createMediaElementSource(audio).connect(an);an.connect(ac.destination);freq=new Uint8Array(an.frequencyBinCount)}ac.resume()}
const band=(a,b)=>{let s=0;for(let i=a;i<b;i++)s+=freq[i];return s/(b-a)/255};

const parseLRC=s=>s.split(/\r?\n/).flatMap(l=>{const x=l.replace(/\[[^\]]*\]/g,'').trim();return[...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)].map(m=>({t:+m[1]*60+ +m[2],x:x||'♪'}))}).sort((a,b)=>a.t-b.t);
let line=-1;
function showLyrics(){line=-1;$('ly').replaceChildren(...(tracks[cur]?.lrc||[]).map(l=>{const p=document.createElement('p');p.textContent=l.x;p.onclick=()=>audio.currentTime=l.t;return p}));$('ly').scrollTop=0}
function list(){$('list').replaceChildren(...tracks.map((x,i)=>{const d=document.createElement('div');d.textContent=x.name;d.className=i==cur?'on':'';d.onclick=()=>load(i,true);return d}))}
function load(i,play){cur=(i+tracks.length)%tracks.length;const x=tracks[cur];audio.src=x.url;obj=x.obj;$('obj').value=obj;$('title').textContent=x.name;build();showLyrics();list();if(play){initAudio();audio.play().catch(()=>{})}}
const next=d=>tracks.length&&load(shuffle&&tracks.length>1?(cur+1+(R()*(tracks.length-1)|0))%tracks.length:cur+d,true);
audio.onended=()=>repeat?(audio.currentTime=0,audio.play()):next(1);
const base=n=>n.replace(/\.[^.]+$/,'');
async function addFiles(fs){fs=[...fs];const first=tracks.length;for(const f of fs)if(!/\.lrc$/i.test(f.name)&&(f.type.startsWith('audio')||/\.(mp3|wav|flac|m4a)$/i.test(f.name)))tracks.push({name:base(f.name),url:URL.createObjectURL(f),obj,lrc:[]});
for(const f of fs)if(/\.lrc$/i.test(f.name)){const t=tracks.find(x=>x.name==base(f.name))||tracks[tracks.length>first?first:cur];if(t)t.lrc=parseLRC(await f.text())}
if(tracks.length>first)load(first,false);else showLyrics();list()}

// demo: tổng hợp âm thanh rồi đóng thành WAV để tua được
async function synth(root,bpm){const sr=22050,len=32,o=new OfflineAudioContext(1,sr*len,sr),beat=60/bpm;
const note=(f,at,d,v,type='sine',end)=>{const s=o.createOscillator(),g=o.createGain();s.type=type;s.frequency.setValueAtTime(f,at);if(end)s.frequency.exponentialRampToValueAtTime(end,at+d);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.02);g.gain.exponentialRampToValueAtTime(.001,at+d);s.connect(g).connect(o.destination);s.start(at);s.stop(at+d)};
for(let i=0;i*beat<len;i++){const at=i*beat,ch=[0,-4,3,-2][(i/8|0)%4],f=s=>root*2**((ch+s)/12);note(120,at,.3,.5,'sine',40);if(i%8==0)[0,7,12,16].forEach(s=>note(f(s),at,beat*8,.07,'triangle'));note(f([12,19,24,19][i%4]),at+beat/2,beat,.08)}
const d=(await o.startRendering()).getChannelData(0),v=new DataView(new ArrayBuffer(44+d.length*2)),w=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));
w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVEfmt ');[[16,16,4],[20,1,2],[22,1,2],[24,sr,4],[28,sr*2,4],[32,2,2],[34,16,2]].forEach(([p,x,n])=>n==4?v.setUint32(p,x,true):v.setUint16(p,x,true));w(36,'data');v.setUint32(40,d.length*2,true);d.forEach((x,i)=>v.setInt16(44+i*2,max(-1,min(1,x))*32767,true));
return URL.createObjectURL(new Blob([v],{type:'audio/wav'}))}
const LINES=['Đêm nay thành phố ngủ yên','Ánh đèn rơi xuống bên thềm','Tôi nghe một khúc nhạc quen','Quay đều như chiếc đĩa đen','Gió đưa câu hát đi xa','Trăng nghiêng soi mái hiên nhà','Còn đây một chút thiết tha','Dịu dàng ở lại cùng ta'];
let demoed=false;
async function demo(){if(demoed)return;demoed=true;const first=tracks.length;for(const[n,r,b,o]of[['Đêm phố (demo)',220,84,'Đĩa than'],['Biển sâu (demo)',174.6,70,'Sứa'],['Tim đập (demo)',196,104,'Trái tim pha lê']])tracks.push({name:n,obj:o,url:await synth(r,b),lrc:LINES.map((x,i)=>({t:1+i*3.8,x}))});load(first,false)}

const fill=(el,a,fn)=>{a.forEach(([v,t])=>el.add(new Option(t,v)));el.onchange=()=>fn(el.value)};
fill($('obj'),NAMES.map((k,i)=>[k,(i+1)+'. '+k]),v=>{obj=v;if(tracks[cur])tracks[cur].obj=v;build()});
fill($('mat'),MATERIAL_NAMES.map(k=>[k,k]),v=>{matName=v;build()});
const TH={linear:['Linear Dark',['#09090b'],['#52525b','#3f3f46']],vintage:['Vintage Film',['#1a1612'],['#a8672a','#6b3f1d']],ocean:['Midnight Ocean',['#050b18','#0d1f3c'],['#1d6fd8','#22d3ee']],sakura:['Sakura Mist',['#1c1418'],['#d9668a','#e8a070']],mono:['Monochrome Editorial',['#f7f7f5'],[]],cyber:['Cyber Neon',['#0d0517'],['#ff2bd6','#22e8ff','#7c3aed']],custom:['Custom',['#09090b'],[]]};
let themeName='linear',image;
function paint(){const t=TH[themeName],custom=themeName=='custom';view?.setBackground({colors:custom?[$('color').value]:t[1],glows:t[2],image:custom?image:null,blur:+$('blur').value,dark:$('dark').value/100,flat:themeName=='mono'})}
function theme(v){themeName=v;document.body.dataset.theme=v;$('theme').value=v;paint()}
fill($('theme'),Object.entries(TH).map(([k,v])=>[k,v[0]]),theme);
fill($('font'),['Be Vietnam Pro','Inter','Playfair Display','Cormorant Garamond','Space Grotesk','JetBrains Mono','Dancing Script'].map(f=>[f,f]),v=>document.documentElement.style.setProperty('--font',`'${v}'`));
$('color').oninput=()=>theme('custom');
$('img').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{image=i;theme('custom')};i.src=URL.createObjectURL(f)};
$('blur').oninput=$('dark').oninput=paint;
$('files').onchange=e=>addFiles(e.target.files);
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();addFiles(e.dataTransfer.files)});
const toggle=()=>{if(!tracks.length)return;initAudio();audio.paused?audio.play():audio.pause()};
audio.onplay=()=>$('bPlay').textContent='Dừng';audio.onpause=()=>$('bPlay').textContent='Phát';
$('bPlay').onclick=toggle;$('bPrev').onclick=()=>next(-1);$('bNext').onclick=()=>next(1);$('bDemo').onclick=demo;
$('bShuf').onclick=e=>e.target.classList.toggle('on',shuffle=!shuffle);$('bRep').onclick=e=>e.target.classList.toggle('on',repeat=!repeat);
$('bPanel').onclick=()=>$('panel').classList.toggle('hide');
let pos=0;
function setPos(p){pos=p;$('ly').className=['','center','hide'][p];$('bPos').textContent='Lời: '+['bên phải','chính giữa','ẩn'][p];$('bLy').classList.toggle('on',p<2);line=-2}
let last=0;const lyr=()=>{if(pos<2){last=pos;setPos(2)}else setPos(last)};
$('bLy').onclick=lyr;$('bPos').onclick=()=>setPos((pos+1)%3);setPos(0);
const zen=()=>document.body.classList.toggle('zen');$('bZen').onclick=zen;$('three-canvas').ondblclick=zen;
$('vol').oninput=e=>audio.volume=e.target.value;audio.volume=.8;
$('seek').oninput=e=>{if(audio.duration)audio.currentTime=e.target.value/1000*audio.duration};
addEventListener('keydown',e=>{if(e.code=='Space'){e.preventDefault();document.activeElement.blur();toggle()}else if(e.code=='KeyH')zen();else if(e.code=='KeyL')lyr()});

let t=0,prev=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=min((now-prev)/1000,.05);prev=now;let b=0,m=0,h=0,playing=an&&!audio.paused;
if(playing){an.getByteFrequencyData(freq);b=band(1,6)**3;m=band(6,60);h=band(60,200)}
t+=dt*(1+m*.6);if(view){current?.update(t,b,m,h,dt);view.render(t,b,m,playing?freq:null)}
const s=audio.currentTime,d=audio.duration||0;$('time').textContent=`${s/60|0}:${String(s%60|0).padStart(2,'0')}`;if(d&&document.activeElement!=$('seek'))$('seek').value=s/d*1000;
const l=tracks[cur]?.lrc||[];let i=-1;while(i+1<l.length&&l[i+1].t<=s)i++;
if(i!=line){line=i;const box=$('ly');[...box.children].forEach((p,k)=>{p.classList.toggle('cur',k==i);p.style.filter=k==i?'':`blur(${min(3,.6+Math.abs(k-i)*.5)}px)`});const p=box.children[i];if(p)box.scrollTo({top:p.offsetTop-box.clientHeight/2+p.clientHeight/2,behavior:'smooth'})}}
try{const {createScene}=await import('./scene.js');view=createScene($('three-canvas'));paint()}catch(e){console.error(e);$('title').textContent='Không khởi tạo được 3D, trình phát nhạc vẫn dùng được'}
requestAnimationFrame(frame);
build();demo();
