{
const T=THREE_, $=id=>document.getElementById(id), {sin,cos,abs,min,max,PI,floor:fl,random:rnd,hypot}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)), smooth=t=>t*t*(3-2*t);
const hash=(a,b=0)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-fl(v)};
const noise=(x,y)=>{const i=fl(x),j=fl(y),u=smooth(x-i),v=smooth(y-j);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};

/* ---------- renderer ---------- */
const HAZE=0xffdcae;
const ENV={day:{h:'#ffdcae',m:'#80d6db',t:'#218cc2',hs:'#d6f1ff',hg:'#c98d55',hi:1.75,sc:'#fff0cf',si:2.5,n:38,f:112,st:0},dusk:{h:'#ffb48a',m:'#c585b4',t:'#3d3b86',hs:'#e6c4ff',hg:'#b56a4c',hi:1.7,sc:'#ffc48a',si:2.3,n:34,f:108,st:.5},cave:{h:'#4a3a5c',m:'#33284a',t:'#1a1530',hs:'#b7a8ff',hg:'#6b4a6b',hi:1.9,sc:'#ffd9b0',si:1.25,n:20,f:70,st:0},night:{h:'#41619a',m:'#22397a',t:'#0a1440',hs:'#86a8ff',hg:'#3b4688',hi:1.5,sc:'#a9c6ff',si:1.55,n:32,f:112,st:1},dark:{h:'#10142c',m:'#0c1026',t:'#070916',hs:'#8fa0e0',hg:'#3a3558',hi:1.5,sc:'#ffd9a0',si:1.5,n:4,f:36,st:.35},storm:{h:'#b98a5a',m:'#80573f',t:'#3b2a30',hs:'#e8c8a0',hg:'#7a5440',hi:1.6,sc:'#ffc890',si:1.7,n:22,f:84,st:0}};
const EC={};
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene();scene.background=new T.Color(HAZE);scene.fog=new T.Fog(HAZE,38,112);
const cam=new T.PerspectiveCamera(54,2,.1,420);
const hemi=new T.HemisphereLight(0xd6f1ff,0xc98d55,1.75);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff0cf,2.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-17,right:17,top:20,bottom:-20,near:1,far:70});sun.shadow.bias=-.0012;sun.shadow.normalBias=.04;
scene.add(sun,sun.target);
// The world bends gently away from the viewer, so the path seems to curve and the horizon rolls.
T.ShaderChunk.project_vertex+=`
#ifndef FLAT_WORLD
if(projectionMatrix[2][3]!=0.0){float bz=mvPosition.z*mvPosition.z;mvPosition.y-=bz*.0010;mvPosition.x+=bz*.0011*sin(cameraPosition.z*.011);gl_Position=projectionMatrix*mvPosition;}
#endif
`;
const worldMat=new T.MeshLambertMaterial({vertexColors:true});
worldMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vWP;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vUp=normal.y;');
 s.fragmentShader='varying vec3 vWP;varying float vUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float rp=sin(vWP.z*5.+sin(vWP.x*1.3)*1.6+sin(vWP.z*.7)*2.);
 float g=fract(sin(dot(floor(vWP.xz*9.+vWP.y*9.),vec2(12.9,78.2)))*437.5);
 vec2 wq=vWP.xz*.17;float big=sin(wq.x*2.1+sin(wq.y*1.7)*1.4)*sin(wq.y*1.9+sin(wq.x*1.3)*1.2);
 diffuseColor.rgb*=1.+(vUp>.7?rp*.034+big*.055:big*.03)+(g-.5)*.05;
 if(vUp>.7){float sp=fract(sin(dot(floor(vWP.xz*26.),vec2(39.3,11.1)))*9631.7);diffuseColor.rgb+=step(.9965,sp)*.16;}
 diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.1);`)};
const rimU={value:new T.Color('#ffe2b0')};
const charMat=new T.MeshLambertMaterial({vertexColors:true}),glowMat=new T.MeshBasicMaterial({vertexColors:true});

charMat.onBeforeCompile=s=>{s.uniforms.uRim=rimU;
 s.vertexShader='varying vec3 vNv,vPv;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPv=mvPosition.xyz;vNv=normalize(transformedNormal);');
 s.fragmentShader='varying vec3 vNv,vPv;uniform vec3 uRim;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`vec3 rn=normalize(vNv);if(!gl_FrontFacing)rn=-rn;float rv=1.-max(dot(rn,normalize(-vPv)),0.);outgoingLight+=uRim*pow(rv,3.)*(.35+.65*max(rn.y,0.))*.55;outgoingLight+=diffuseColor.rgb*pow(max(rn.y,0.),4.)*.06;
#include <opaque_fragment>`)};
/* ---------- geometry kit ---------- */
const _o=new T.Object3D(),_c=new T.Color();
function part(geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx,flat=false){
 let g=geo.index&&flat?geo.toNonIndexed():geo.clone();
 _o.position.set(x,y,z);_o.rotation.set(rx,ry,rz);_o.scale.set(sx,sy,sz);_o.updateMatrix();g.applyMatrix4(_o.matrix);
 if(flat)g.computeVertexNormals();
 g.deleteAttribute('uv');
 if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}
 const n=g.attributes.position.count,a=new Float32Array(n*3);_c.set(col);g.computeBoundingBox();const y0=g.boundingBox.min.y,yh=g.boundingBox.max.y-y0,py=g.attributes.position,sh=flat&&yh>.35;
 for(let i=0;i<n;i++){const q=sh?.7+.36*smooth((py.getY(i)-y0)/yh):1;a[i*3]=_c.r*q;a[i*3+1]=_c.g*q;a[i*3+2]=_c.b*(sh?q*.97+.03:1)}
 g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const merge=l=>T.mergeGeometries(l);
const box=new T.BoxGeometry(1,1,1),sph=new T.SphereGeometry(1,18,13),lowS=new T.IcosahedronGeometry(1,0),cone=new T.ConeGeometry(1,1,10),cone4=new T.ConeGeometry(1,1,4),cyl=new T.CylinderGeometry(1,1,1,10),taper=new T.CylinderGeometry(.75,1,1,8),ico1=new T.IcosahedronGeometry(1,1),capL=new T.CapsuleGeometry(1,1.4,2,7),caps=new T.CapsuleGeometry(1,1.4,4,10),tor=new T.TorusGeometry(1,.28,8,16);
const M=(l,m=charMat)=>{const o=new T.Mesh(merge(l),m);o.castShadow=true;return o};

/* ---------- level data ---------- */
const solids=[],jars=[],dates=[],foes=[],spikes=[],cps=[],hints=[],movers=[],rollers=[],tasks=[],winds=[],rides=[],chases=[],CH=40,chunks=[],glow=[];
let LEN=1130,W=new T.Group(),GOAL={s:9999,y:0,c:null};
const goalAt=(s,y,c)=>{GOAL={s,y,c};LEN=s<9000?s:290};
const put=(s,g)=>{const i=clamp(fl(s/CH),0,40);(chunks[i]??=[]).push(g)};
let SEC=[];
const secAt=s=>{let r=SEC[0];for(const q of SEC)if(s>=q.s)r=q;return r};
const LOOK={oasis:{top:'#eebf78',side:'#b9713c',bank:['#e8b46c','#8fb04a']},lake:{top:'#d79a55',side:'#7d4a28',bank:['#ecc684','#7fae4c']},town:{top:'#e3a868',side:'#a8623a',bank:['#d99a5c','#c98650']},gorge:{top:'#dd9259',side:'#8e4930',bank:['#c26a41','#9a4b34']},dunes:{top:'#f3c479',side:'#c5803f',bank:['#f2bd6e','#e6a558']},ruins:{top:'#e9cf9f',side:'#a88258',bank:['#eec283','#d8a866']},street:{top:'#dfb27c',side:'#9b6440',bank:['#d9a368','#c98d58']},cave:{top:'#a98a86',side:'#5b4458',bank:['#7a5c70','#5d4a6b']},cliffs:{top:'#dd9259',side:'#8e4930',bank:['#c97a4a','#a85a3c']},arena:{top:'#d9c39a',side:'#8f7352',bank:['#cfa468','#b98a55']},field:{top:'#e6b970',side:'#a9693a',bank:['#dfae62','#93ad4c']},field2:{top:'#8f7a90',side:'#4b3850',bank:['#6a5068','#54415f']},tower:{top:'#e3b27c',side:'#b0764a',bank:['#d99a5c','#c98650']},river:{top:'#dfa866',side:'#8a5432',bank:['#cf8450','#8fae4e']},canyon:{top:'#dd9f62',side:'#8e4930',bank:['#d98d55','#b8683f']}};
function solid(s0,s1,x0,x1,y,h,o={}){const q={x:(x0+x1)/2,y:y-h/2,z:-(s0+s1)/2,hx:(x1-x0)/2,hy:h/2,hz:(s1-s0)/2,...o};solids.push(q);return q}
function floor(s0,s1,y=0,x=0,w){
 const S=secAt((s0+s1)/2),L=LOOK[S.n];w??=S.n==='town'||S.n==='tower'?1.5:S.w+.1;const h=S.n==='town'?9:S.n==='tower'?2:4;
 solid(s0,s1,x-w,x+w,y,h);
 for(let a=s0;a<s1-.01;a+=6){const b=min(a+6,s1),m=(a+b)/2,l=b-a;
  const tint=new T.Color(L.top).offsetHSL(0,0,(hash(a)-.5)*.035);
  put(m,part(box,L.side,x,y-h/2-.15,-m,0,0,0,w*2,h-.3,l,true));
  put(m,part(box,tint,x,y-.15,-m,0,0,0,w*2+.24,.3,l+(b===s1||a===s0?.18:0),true));}
 // edge stones mark where the ground ends
 for(const e of[s0,s1])for(let i=-w+.3;i<w;i+=.62){const r=.16+hash(i,e)*.13;put(e,part(lowS,hash(e,i)>.5?'#c99a68':'#b88555',x+i,y-.08,-e,hash(i),hash(e),0,r*1.5,r,r,true))}
}
function raft(s0,s1,x,w,y=-.1,o={}){
 if(!o.stone||o.mx)w+=.3;const l=s1-s0,q=solid(s0,s1,x-w,x+w,y,.5,{base:y-.25,bx:x,...o}),g=[];
 const stone=o.stone;
 if(stone){g.push(part(box,'#d9c096',0,0,0,0,0,0,w*2,.5,l,true),part(box,'#4aa7a0',0,.26,0,0,0,0,w*1.2,.03,l*.6,true))}
 else{const n=max(2,fl(w*2/.5));for(let i=0;i<n;i++)g.push(part(cyl,i%2?'#b57a45':'#a0683a',-w+(i+.5)*w*2/n,0,0,PI/2,0,0,w/n*1.05,l,.26));
  for(const k of[-.32,.32])g.push(part(box,'#e9d5a2',0,.1,l*k,0,0,0,w*2+.1,.34,.16))}
 q.mesh=M(g);q.mesh.receiveShadow=true;W.add(q.mesh);q.mesh.position.set(q.x,q.y,q.z);q.dx=q.dy=q.dz=0;movers.push(q);return q}
const jar=(s,x=0,y=0,k='n')=>jars.push({s,x,y,z:-s,k,on:true,hy:.45});
const jarsRow=(s,xs,y=0,k='n')=>xs.forEach(x=>jar(s,x,y,k));
const dline=(s0,s1,n,x=0,y=0,arc=0)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;dates.push({x:typeof x==='function'?x(t):x,y:y+.55+sin(t*PI)*arc,z:-lerp(s0,s1,t),on:true})}};
const foe=(k,s,x0=-2,x1=2,sp=2,y=0)=>foes.push({k,s,x0,x1,sp,y,ph:hash(s)*6,on:true});
const cp=(s,x=0,y=0)=>{cps.push({s,x,y});jar(s,x,y,'c')};
const block=(s,x,w,h,l=1.2,c='#b9774c')=>{solid(s-l/2,s+l/2,x-w,x+w,h,h,{wall:true});put(s,part(box,c,x,h/2,-s,0,0,0,w*2,h,l,true));put(s,part(box,'#e6b27c',x,h,-s,0,0,0,w*2+.16,.18,l+.16,true));for(let i=0;i<3;i++)put(s,part(lowS,'#a8653f',x-w+hash(s,i)*2*w,.15,-s+l*.6*(i%2?1:-1),i,i,0,.3,.25,.3,true))};
function crusher(s,x,w,ph){const q=solid(s-1.1,s+1.1,x-w,x+w,6,2.6,{crush:true,ph,s});q.mesh=M([part(box,'#cdb083',0,0,0,0,0,0,w*2,2.6,2.2,true),part(box,'#8a6a45',0,-1.2,0,0,0,0,w*2+.12,.3,2.3,true),part(box,'#3f9c97',0,.25,1.11,0,0,PI/4,.62,.62,.05,true),part(box,'#f2dfb4',0,.25,1.13,0,0,PI/4,.32,.32,.05,true)]);q.mesh.receiveShadow=true;W.add(q.mesh);q.dx=q.dy=q.dz=0;movers.push(q)}
const spike=(s,x,w,ph,y=0)=>spikes.push({s,x,w,ph,y,up:0});
const rollG=()=>[part(cyl,'#9a6236',0,0,0,0,0,PI/2,.6,2.1,.6),...[-.8,0,.8].map(x=>part(cyl,'#4f4a48',x,0,0,0,0,PI/2,.63,.14,.63)),...[0,1,2,3].map(i=>part(box,'#7a4a28',0,cos(i*PI/2)*.6,sin(i*PI/2)*.6,i*PI/2,0,0,2,.06,.1))];
function roller(a,b,x,T0,ph){const m=M(rollG());W.add(m);rollers.push({a,b,x,T:T0,ph,m})}
// story objectives: water wheel, cage, beacon
const taskKind=()=>LV[G.lv].task;
function task(s,x=0,y=0,auto=0,kk){const g=new T.Group(),k=kk||taskKind(),t={s,x,y,k,auto,g,done:false};g.position.set(x,y,-s);const add=l=>{const m=M(l);g.add(m);return m};
 if(k==='valve'){add([part(box,'#b9875a',0,.25,.1,0,0,0,2.2,.5,1.5,true),part(box,'#7b5434',-.75,1.1,0,0,0,0,.22,1.7,.4,true),part(box,'#7b5434',.75,1.1,0,0,0,0,.22,1.7,.4,true)]);
  t.sp=add([part(tor,'#a8703e',0,0,0,0,PI/2,0,.85,.85,.5),part(cyl,'#5b3a24',0,0,0,0,0,PI/2,.12,1.6,.12),...[...Array(8)].flatMap((_,i)=>[part(box,'#8a5a32',0,cos(i*PI/4)*.45,sin(i*PI/4)*.45,i*PI/4,0,0,.1,.9,.08),part(cyl,'#cf6f3a',0,cos(i*PI/4)*.98,sin(i*PI/4)*.98,i*PI/4,0,0,.17,.34,.17)])]);t.sp.position.y=1.65;
  t.wa=new T.Mesh(merge([part(box,'#7fe6ec',-1.75,.12,0,0,0,0,1.3,.1,9),part(box,'#7fe6ec',1.75,.12,0,0,0,0,1.3,.1,9)]),glowMat);g.add(t.wa)}
 if(k==='cage'){t.sp=add([part(cyl,'#5b3a24',0,.1,0,0,0,0,.8,.2,.8),part(cyl,'#5b3a24',0,1.75,0,0,0,0,.8,.16,.8),part(tor,'#ffd76b',0,1.98,0,0,0,0,.16),...[...Array(9)].map((_,i)=>part(cyl,'#8a8078',cos(i*PI/4.5)*.72,.95,sin(i*PI/4.5)*.72,0,0,0,.05,1.6,.05))]);
  t.pet=add([part(sph,'#d9a566',0,.36,0,0,0,0,.27,.3,.3),part(sph,'#e7bd84',0,.72,-.1,0,0,0,.24,.22,.24),...[-1,1].flatMap(q=>[part(sph,'#e7bd84',q*.17,1.02,-.02,0,0,q*-.3,.1,.24,.05),part(sph,'#f4a48e',q*.17,1.02,-.06,0,0,q*-.3,.06,.17,.03),part(sph,'#120d0a',q*.1,.77,-.3,0,0,0,.05),part(sph,'#c8925a',q*.15,.08,-.08,0,0,0,.09,.07,.2)]),part(sph,'#20140f',0,.68,-.34,0,0,0,.035),part(caps,'#c8925a',0,.35,.5,.9,0,0,.035,.28,.035),part(sph,'#fff1d6',0,.6,.8,0,0,0,.09)]);t.pet.rotation.y=PI}
 if(k==='beacon'){add([part(taper,'#cdb083',0,.7,0,0,0,0,.75,1.4,.75,true),part(box,'#e6cf9f',0,1.45,0,0,PI/4,0,1.3,.2,1.3,true),part(cyl,'#3a2c26',0,1.7,0,0,0,0,.62,.32,.62)]);t.sp=new T.Mesh(merge([part(cone,'#ff8a2b',0,.65,0,0,0,0,.5,1.5,.5),part(cone,'#ffd75a',0,.42,.3,0,0,0,.32,1,.34),part(cone,'#fff3c0',0,.27,.5,0,0,0,.18,.6,.2)]),glowMat);t.sp.position.y=1.8;g.add(t.sp);if(auto)g.scale.setScalar(1.5)}
 if(!auto)t.sol=solid(s-.7,s+.7,x-.8,x+.8,y+1.3,1.3,{tk:t});
 W.add(g);tasks.push(t)}
function door(s,i,x=0,y=0){const w=secAt(s).n==='town'?1.5:secAt(s).w+.3,q=solid(s-.4,s+.4,x-w,x+w,y+5,5,{door:1,ti:i,base:y+2.5});q.mesh=M([part(box,'#7b5434',0,0,0,0,0,0,w*2,5,.6,true),...[...Array(max(2,fl(w*2/.9)))].map((_,k,a)=>part(box,k%2?'#8f6540':'#6b4729',-w+(k+.5)*w*2/a.length,0,.32,0,0,0,w*2/a.length*.86,4.8,.1,true)),...[-1.5,1.5].map(h=>part(box,'#3f3a38',0,h,.4,0,0,0,w*2,.3,.08,true)),part(cyl,'#ffd76b',0,0,.42,PI/2,0,0,.5,.12,.5),part(cyl,'#2f9a98',0,0,.46,PI/2,0,0,.34,.12,.34)]);W.add(q.mesh);q.mesh.position.set(q.x,q.y,q.z);q.dx=q.dy=q.dz=0;movers.push(q)}
const hint=(s,t)=>hints.push({s,t,on:true});

// The five days of the journey. s = metres along the path, x = left/right, y = height.
const crum=(a,b,x,w=1.5,y=0)=>raft(a,b,x,w,y,{stone:1,crum:1});
const high=(a,b,y=3,w=2.6)=>{solid(a,b,-w,w,y,7);for(let q=a;q<b-.01;q+=3.5){const l=min(3.5,b-q),L=LOOK[secAt(q).n];put(q,part(box,L.side,0,y-3.65,-q-l/2,0,0,0,w*2,7,l,true));put(q,part(box,L.top,0,y-.1,-q-l/2,0,0,0,w*2+.3,.26,l+.08,true))}};
const low=s=>block(s,0,secAt(s).w,.75,1),left=s=>block(s,-2.2,2,1.5),right=s=>block(s,2.2,2,1.5),mid=s=>block(s,0,1.5,1.5);
const LV=[
{name:'الواحة الأخيرة',goal:'اتبع أثر الماء واستعد القطرة الأولى',par:150,env:'day',
 sec:[{n:'oasis',s:-40,w:3.6,yaw:0},{n:'lake',s:150,w:5.4,yaw:0},{n:'town',s:312,w:.5,yaw:PI/2},{n:'gorge',s:440,w:3.9,yaw:PI},{n:'dunes',s:664,w:4.4,yaw:2*PI}],
 intro:[['','في ليلة واحدة جفّت آبار الوادي كلها. لم يبقَ ماء إلا في واحة سهم.'],['sahm','رأيته! ريح حارة لها عينان، حملت الماء ومضت جنوبًا.'],['sahm','ما بقي يكفي أهلي خمسة أيام. سألحق بها وأعيد الماء قبل أن ينفد.']],
 outro:[['nada','أخيرًا! أنا ندى، قطرة من النبع الأول.'],['nada','الريح اسمها القبلي. أخذتني أنا وأخويّ غيث وسيل، ومن دوننا لا يجري النبع.'],['sahm','إذن نجد أخويك، ثم نعيدكم جميعًا إلى النبع.']],
 build(){
/* --- 1. oasis path --- */
floor(-14,38);floor(40.6,62);floor(65,69.5,0,-1,1.8);floor(72.3,105);floor(108.4,152);
hint(1,'حرّك العصا إلى الأعلى واركض');hint(9,'اضرب الجرار بالدوران، أو اقفز فوقها');
dline(5,12,5);jarsRow(15,[-1.6,0,1.6]);dline(18,23,4,2);jar(25,-2.2);jar(25,-2.2,.9);jar(25,-1.3);foe('scorp',31,-2.4,2.4,2);
hint(34,'اقفز فوق الحفرة');dline(37,41.6,5,0,.4,1.6);
jarsRow(45,[2.2,2.2+.92]);hint(46,'القنفذ شائك: لا تقفز عليه، اضربه بالدوران');foe('hog',52,-2,2,1.6);jar(57,-1.6,0,'b');dline(57,57,1,-1.6,2.6);dates.push({x:-1.6,y:4,z:-57,on:true},{x:-1.6,y:4.7,z:-57,on:true},{x:-1.6,y:3.3,z:-57,on:true});jar(59,2,0,'q');
dline(61,66,4,-.6,.4,1.4);dline(69,73.5,4,-.5,.4,1.4);
block(81,0,3.6,.9,6,'#c1793f');jarsRow(80,[-2.4,2.4],.9);jarsRow(82,[-.95,0,.95],.9);dline(86,93,5,-1.5);
hint(90,'جرة البارود الحمراء: ابتعد عنها بعد لمسها');jar(97,0,0,'t');jarsRow(97,[-.95,.95]);jarsRow(97.95,[0]);jar(97,0,.9);
foe('scorp',102,-2.6,2.6,2.6);dline(104.4,109.4,5,0,.4,1.7);
jar(114,2.6,0,'s');foe('scorp',119,-2.8,.5,2.4);foe('bird',125,-2.4,2.4,2.2);jarsRow(130,[-2.4,-1.5,1.5,2.4]);foe('hog',136,-2.6,2.6,2.8);dline(138,143,4);cp(146);
/* --- 2. lake --- */
raft(154.4,159,-.6,1.7);dline(155,158,3,-.6);raft(161.6,165.6,1.4,1.4);jar(164.6,1.4,.15);
raft(168.2,171.8,0,1.4,-.1,{mx:2.4,sp:.9});raft(174.6,178.2,0,1.4,-.1,{mx:2.6,sp:-1.05});dline(168.8,177.6,5,0,.9);
raft(181,184,-1.8,1.25);raft(186.4,189.4,.2,1.25);raft(191.8,194.8,2,1.25);jar(193.8,2,.15,'q');dline(182.5,193,5,t=>-1.8+t*3.8,.7);
hint(186,'بعض الأطواف تغرق تحت قدميك، لا تتوقف');
raft(197.4,200,.6,1.2,-.1,{sink:1});
floor(202.4,226);jarsRow(207,[-3,-2.1,-1.2]);jar(207,-2.1,.9);foe('scorp',212,-4,4,3.4);foe('hog',215,-3,3,2.4);jar(210,3.6,0,'s');dline(211,217,4,3);cp(221);
raft(228.6,231.4,-1,1.2,-.1,{sink:1});raft(234,236.8,1,1.2,-.1,{sink:1});raft(239.4,242.2,-1,1.2,-.1,{sink:1});dline(230,241,5,t=>-cos(t*2*PI),.7);
raft(244.8,248.4,0,1.5,-.1,{mz:1,sp:1,my:.9});
floor(251.4,262);jar(261.6,0,0,'b');jarsRow(261.6,[-.95,.95],0,'i');hint(253,'اقفز على الجرة المخططة لترتفع عاليًا');
solid(262.1,277,-2.6,2.6,3,7);put(262.6,part(box,'#a9673b',0,-.65,-262.6,0,0,0,5.2,7,1,true));put(262.6,part(box,'#e6b26c',0,2.9,-262.55,0,0,0,5.5,.26,1.1,true));for(let a=263;a<277;a+=3.5){put(a+1.75,part(box,'#a9673b',0,-.65,-a-1.75,0,0,0,5.2,7,3.5,true));put(a+1.75,part(box,'#e6b26c',0,2.9,-a-1.75,0,0,0,5.5,.26,3.6,true))}
jarsRow(268,[-1.9,-.95,0,.95,1.9],3);foe('bird',273,-1.8,1.8,2,3);dline(276,281,5,0,2,1);
raft(280,283.6,0,1.6,-.1,{mx:1.6,sp:1.2});raft(286.4,290,0,1.5,-.1,{mx:2.4,sp:-1.3});floor(292.6,312);jarsRow(298,[-3.4,-2.5,2.5,3.4]);cp(304);
/* --- 3. old town, side view --- */
hint(309,'هنا ترى من الجانب: ادفع العصا إلى اليمين');
const TW=[[312,326,0],[328.6,335,1.2],[337.4,342,2.5],[345,350,1.2],[353.2,357,2.4],[359.6,372,0],[375,379,1.4],[381.6,385,2.8],[388.2,396,1],[399.2,410,2.2],[413,417,1],[420,441,0]];
TW.forEach(([a,b,y])=>floor(a,b,y));
jarsRow(318,[0]);jar(318.95);jar(318.95,0,.9);foe('scorp',323,0,0,2);dline(326,329.6,4,0,.8,1);jar(333,0,1.2);dline(338,341,3,0,2.5);foe('bird',347.4,0,0,2,1.2);dline(350.4,354,4,0,1.6,1.2);
jar(355.5,0,2.4,'q');foe('hog',364,0,0,2);jar(367,0,0,'t');jar(367.95);jar(368.9);jar(367.95,0,.9);dline(375.6,378.4,3,0,1.4);dline(382,384.6,3,0,2.8);foe('hog',392,0,0,1.8,1);
raft(396.9,398.5,0,1.2,1.5,{my:.7,sp:1.6,stone:1});jar(402,0,2.2,'b');jar(402,0,5.2);jar(402,0,6.1);dline(404,409,4,0,2.2);foe('scorp',407,0,0,2.6,2.2);dline(410,413.6,4,0,1.4,1);spike(425,0,1.4,0);jar(428.5);jar(429.45);cp(434);
/* --- 4. gorge, flood chase --- */
hint(441,'انكسر السد! ادفع العصا إلى الأسفل واهرب');
const GG=[[441,476],[478.8,500],[502.8,528],[531,545],[548,575],[578,600],[603,622],[625,666]];GG.forEach(([a,b])=>floor(a,b));
dline(450,462,6);jarsRow(465,[-1.4,1.4]);block(471,-2.4,1.5,1.7);dline(469,474,3,1.8);dline(476,480,4,1,.4,1.3);
jarsRow(486,[-.95,0,.95]);block(493,2.3,1.6,1.7);dline(491,496,3,-1.8);dline(500,504,4,-1,.4,1.3);
block(511,0,1.3,1.7);dline(508,514,3,2.8);dline(508,514,3,-2.8);jarsRow(519,[-2.6,2.6]);jar(519,0,0,'q');block(524,-2.4,1.5,1.7);dline(528,532,4,1.4,.4,1.3);
block(538,0,3.9,.8,1);jarsRow(541.5,[-1.8,1.8]);dline(545,549,4,0,.4,1.3);
block(555,2.4,1.5,1.7);block(562,-2.4,1.5,1.7);dline(553,564,6,t=>-1.8+3.6*t);jarsRow(568,[-.5,.5]);dline(575,579,4,0,.4,1.3);
block(585,0,3.9,.8,1);block(593,0,1.4,1.7);jarsRow(589,[-2.8,2.8]);dline(600,604,4,2,.4,1.3);block(611,-2.2,1.7,1.7);jarsRow(615,[1.4,2.4]);dline(622,626,4,1,.4,1.3);block(634,2.2,1.7,1.7);dline(632,644,6,-1.6);cp(655);chases.push({a:452,b:652});
floor(666,722);dline(670,690,6);jarsRow(682,[-3,-2,2,3]);foe('scorp',690,-3,3,2.6);goalAt(708,0,'#4fd6f0');}},
{name:'المدينة العطشى',goal:'افتح السواقي الثلاث ليشرب أهل المدينة',par:150,env:'dusk',task:'valve',
 sec:[{n:'street',s:-40,w:3.6,yaw:0},{n:'town',s:189,w:.5,yaw:PI/2},{n:'street',s:331,w:3.6,yaw:0}],
 intro:[['nada','هذه المدينة كانت تسقي الوادي كله. سدّ القبلي سواقيها الثلاث كي لا يصل ماؤها إلى أحد.'],['sahm','أهلها عطشى مثل أهلي. نفتح السواقي أولًا.'],['nada','وغيث محبوس خلف آخر بوابة. أسمعه.']],
 outro:[['ghaith','سمعت الماء يجري في السواقي، فعرفت أن أحدًا جاء من أجلنا.'],['ghaith','القبلي ليس كما تظنون. كان يبكي وهو يحملنا.'],['sahm','يبكي؟ ولماذا يسرق من يبكي؟']],
 build(){
  floor(-14,46);hint(2,'ندى: براميل السوق انفلتت، اقفز فوقها!');dline(6,16,5);jarsRow(12,[-2.6,2.6]);roller(8,45,-1.7,5.2,0);roller(8,45,1.7,5.2,2.6);jarsRow(26,[-2.8]);jarsRow(33,[2.8]);dline(44.8,50.2,5,0,.5,1.5);
  floor(49,92.6);foe('hog',57,-2,2,2);jarsRow(62,[-1,0,1]);hint(63,'ندى: هذه الساقية الأولى! اضربها بالدوران');task(70);door(77,0);foe('scorp',84,-2.4,2.4,2.8);
  jar(92.1,0,0,'b');jarsRow(92.1,[-.95,.95],0,'i');high(92.6,112);jarsRow(97,[-1.9,0,1.9],3);foe('bird',103,-1.8,1.8,2.2,3);jar(108,0,3,'q');dline(111,116,4,0,2,1);
  floor(114.5,140);cp(118);roller(120,139,0,3.4,0);jarsRow(130,[-2.8,2.8]);dline(139,144,4,0,.5,1.3);
  raft(142.8,146,0,1.6,0,{mx:1.9,sp:1.1,stone:1});raft(148.6,151.8,0,1.6,.4,{mx:1.9,sp:-1.2,stone:1});floor(154.6,189);spike(161,-1.8,1.8,0);spike(161,1.8,1.8,1.3);jarsRow(167,[-2.4,2.4]);foe('hog',171,-2.4,2.4,2.6);jar(175,0,0,'t');jarsRow(175,[-.95,.95]);cp(183);
  hint(190,'ندى: السطوح أقصر طريق. إلى اليمين');
  [[189,204,0],[206.6,212,1.2],[214.6,219,2.4],[222,227,3.4],[230,241,2.2],[243.6,247,3.2],[250,254,1.8],[257,268,.4],[270.6,274,1.6],[276.6,280,2.8],[283,296,1.6],[299,303,2.7],[306,310,1.4],[313,331,0]].forEach(([a,b,y])=>floor(a,b,y));
  jar(196);jar(196.95);jar(196.95,0,.9);foe('scorp',201,0,0,2);dline(204,207.4,4,0,.8,1);jar(210,0,1.2);dline(215,218.4,3,0,2.4);foe('bird',224.6,0,0,2,3.4);
  hint(230,'سهم: الساقية الثانية!');task(234,0,2.2);door(239,1,0,2.2);dline(244,246.4,3,0,3.2);jar(252,0,1.8,'q');foe('hog',262,0,0,2,.4);jar(266,0,.4);jar(266,0,1.3);dline(271,273.6,3,0,1.6);dline(277,279.6,3,0,2.8);spike(288,0,1.4,.6,1.6);jar(292,0,1.6);jar(292.95,0,1.6);dline(300,302.4,3,0,2.7);foe('scorp',320,0,0,2.4);cp(326);
  floor(331,372);crusher(345,-1.85,1.8,0);crusher(345,1.85,1.8,1.5);jarsRow(350,[0]);crusher(355,0,3.6,.6);foe('hog',361,-2.4,2.4,3);jarsRow(366,[-2.6,-1.7,1.7,2.6]);dline(371,376,4,0,.5,1.4);
  raft(374.6,377.6,0,1.5,0,{mx:2,sp:1.3,stone:1});raft(380.2,383.2,0,1.5,.5,{my:.7,sp:1.4,stone:1});floor(385.8,430);cp(388);roller(391,409,-1.7,3,0);roller(391,409,1.7,3,1.5);
  hint(410,'ندى: آخر ساقية، وبعدها غيث!');task(414);door(421,2);jarsRow(425,[-1,0,1]);floor(432.8,462,.7);foe('scorp',440,-2.6,2.6,3.4,.7);foe('bird',444,-2.4,2.4,2.6,.7);spike(450,0,3.6,0,.7);jarsRow(455,[-2.6,2.6],.7);floor(462,468,1.4);floor(468,500,2.1);jarsRow(471,[-2.6,2.6],2.1);dline(472,480,5,0,2.1);goalAt(484,2.1,'g')}},
{name:'كهوف الصدى',goal:'حرّر صغار الجرابيع من أقفاص القبلي',par:145,env:'cave',task:'cage',
 sec:[{n:'cave',s:-40,w:3.6,yaw:0,env:'cave'},{n:'gorge',s:300,w:3.9,yaw:PI,env:'day'},{n:'cliffs',s:500,w:3.8,yaw:2*PI,env:'day'}],
 intro:[['ghaith','صغار الجرابيع احتمت بالكهوف، فحبسها القبلي كي لا تدل أحدًا على طريقه.'],['nada','وسيل في آخر الوادي. نستطيع أن نمضي إليه مباشرة.'],['sahm','لن أمرّ بصغير محبوس وأتركه خلفي.']],
 outro:[['sayl','أنا سيل، وأعرف حكايته. كان القبلي سحابة تمطر على الوادي كل عام.'],['sayl','نسيه الناس فجفّ، وصار ريحًا. يجمع الماء ليعود سحابة، ولا يعود.'],['sahm','إذن لا يكفي أن نهزمه. علينا أن نعيد إليه المطر.']],
 build(){
  floor(-14,30);dline(5,14,5);jarsRow(12,[-2.4,2.4]);foe('hog',20,-2.4,2.4,2);hint(26,'ندى: الصخور المشققة تسقط بسرعة، لا تقف');
  crum(32.6,35.8,0);crum(38.2,41.2,-1.3);crum(43.6,46.6,1.1);crum(49,52,0);dline(33,51,7,t=>-sin(t*2*PI)*1.1,.2);
  floor(54.6,92);jarsRow(58,[-2.6,-1.7]);hint(63,'ندى: اسمع! أحدهم محبوس هنا. اكسر القفص');task(70);door(77,0);foe('scorp',83,-2.4,2.4,3);jar(87,2.4,0,'s');dline(91,96,4,0,.5,1.4);
  raft(94.6,97.6,0,1.6,0,{my:.8,sp:1.3,stone:1});raft(100.2,103.2,-1,1.6,.8,{my:.8,sp:-1.4,stone:1});raft(105.8,108.8,1,1.6,.8,{my:.8,sp:1.5,stone:1});
  floor(111.4,152);cp(114);spike(121,0,3.6,0);jarsRow(124,[-2.4,2.4]);spike(127,0,3.6,.9);spike(133,0,3.6,1.8);jar(136.5,0,0,'q');task(142);door(149,1);
  crum(154.6,157.6,0);crum(160,162.6,1.3,1.4);crum(165,167.6,-1,1.4);floor(170,186.5);foe('hog',176,-2.6,2.6,3);jarsRow(180,[-2.6,-1.7,1.7]);jar(186,0,0,'b');jarsRow(186,[-.95,.95],0,'i');high(186.5,200);jarsRow(191,[-1.9,-.95,.95,1.9],3);foe('bird',196,-1.8,1.8,2.4,3);dline(199,204.6,4,0,2,1);
  floor(202.6,242);cp(206);crusher(213,0,3.6,0);crusher(219,-1.85,1.8,.8);crusher(219,1.85,1.8,2.3);crusher(225,0,3.6,1.4);jarsRow(229,[-1,0,1]);jar(229,0,.9);foe('scorp',235,-2.6,2.6,3.6);
  crum(244.6,247.4,-1);crum(249.8,252.6,1);crum(255,257.8,-1);crum(260.2,263,0);floor(265.4,300);foe('bird',270,-2.4,2.4,2.4);jarsRow(273,[-2.6,2.6]);task(279);door(286,2);cp(292);
  hint(300,'سهم: أطلق الماء علينا! إلى الأسفل، اركض!');
  floor(300,330);floor(332.8,356);floor(358.8,384);floor(387,410);floor(412.8,436);floor(439,462);floor(464.8,500);chases.push({a:311,b:490});
  dline(308,322,6);block(326,-2.4,1.5,1.7);jarsRow(326,[1.4,2.4]);dline(329,334,4,1,.4,1.3);block(341,2.3,1.6,1.7);block(349,-2.3,1.6,1.7);dline(339,351,6,t=>-1.8+3.6*t);dline(355,360,4,0,.4,1.3);
  block(368,0,3.9,.8,1);jarsRow(373,[-1.9,0,1.9]);block(378,0,1.4,1.7);dline(383,388,4,-1.6,.4,1.3);block(396,2.4,1.5,1.7);block(403,0,3.9,.8,1);dline(409,414,4,0,.4,1.3);jarsRow(419,[-.95,0,.95]);block(424,-2.2,1.7,1.7);block(431,2.2,1.7,1.7);dline(422,433,5,t=>1.8-3.6*t);dline(435,440,4,-1,.4,1.3);
  block(447,0,1.4,1.7);jarsRow(447,[-2.8,2.8]);block(455,0,3.9,.8,1);dline(461,466,4,0,.4,1.3);block(474,-2.3,1.6,1.7);jarsRow(480,[-1,0,1]);
  floor(500,528);cp(505);foe('hog',512,-2.6,2.6,3.2);foe('bird',517,-2.6,2.6,3);task(521);door(526,3);dline(527,532,4,0,.5,1.3);
  raft(530.6,533.8,0,1.5,.2,{mx:2.1,sp:1.4,stone:1});crum(536.4,539.2,0,1.5,.5);raft(541.8,545,0,1.5,.8,{mx:2.1,sp:-1.4,stone:1});floor(547.6,562,.8);jarsRow(553,[-2.4,-1.5,1.5,2.4],.8);foe('scorp',558,-2.4,2.4,3.6,.8);floor(562,590,1.5);jarsRow(566,[-2.6,2.6],1.5);dline(566,574,5,0,1.5);goalAt(578,1.5,'g')}},
{name:'قافلة التائهين',goal:'أشعل المنارات لتهتدي القافلة في الليل',par:165,env:'night',task:'beacon',
 sec:[{n:'dunes',s:-40,w:4.4,yaw:0},{n:'ruins',s:338,w:3.8,yaw:0},{n:'dunes',s:522,w:4.4,yaw:0},{n:'ruins',s:806,w:3.8,yaw:0}],
 intro:[['nada','قافلة خرجت تطلب الماء لأهلها، فأطفأ القبلي المنارات وتاهت في الظلام.'],['sahm','كم بقي من الأيام؟'],['nada','يومان. وطريق القافلة هو طريقنا إلى النبع.'],['sahm','نشعل المنارات كلها، ونصل معًا.']],
 outro:[['elder','رأينا النار فعرفنا الطريق. أعدت إلينا أولادنا يا صغير.'],['elder','النبع خلف تلك العاصفة. لم يعد منها أحد.'],['sahm','معي ثلاث قطرات تعرف طريق بيتها.']],
 build(){
  floor(-14,40);dline(5,14,5);foe('scorp',18,-3,3,3);jarsRow(23,[-2.6,0,2.6]);hint(24,'ندى: المنارة الأولى. دُر حولها لتشتعل');task(31);door(38,0);floor(42.8,84);foe('hog',50,-3,3,3);foe('scorp',56,-3,3,3.6);jarsRow(61,[-1,0,1]);cp(66);
  hint(68,'سهم: مهري القافلة! هيا بنا');rides.push({a:76,b:326,m:'المنارة تشتعل كلما مررت بها'});
  floor(84,118);floor(123,152);floor(157.5,186);floor(191.5,222);floor(228,256);floor(261.5,290);floor(296,338);
  dline(88,100,6,t=>sin(t*6)*2);left(106);jarsRow(106,[1.8,2.8]);dline(117,124,5,0,.8,1.8);right(133);jarsRow(133,[-1.8,-2.8]);task(143,-4.6,0,1);dline(151,158.5,5,0,.8,1.8);
  mid(163);jarsRow(163,[-3,3]);low(173);dline(185,192.5,5,1,.8,1.8);left(202);right(212);dline(200,214,7,t=>2.4-4.8*t);dline(221,229,5,0,.8,1.8);jarsRow(234,[-1.9,-.95,.95,1.9]);low(241);task(249,4.6,0,1);dline(255,262.5,5,-1,.8,1.8);
  right(272);left(281);dline(270,283,6,t=>-2.4+4.8*t);dline(289,297,5,0,.8,1.8);mid(307);jar(307,3,0,'q');jarsRow(316,[-1,0,1]);
  floor(338,366);cp(341);hint(343,'ندى: هبّات القبلي تدفعك جانبًا، قاومها');winds.push({a:343,b:470,f:4.4});spike(350,-1.9,1.9,0);spike(350,1.9,1.9,1.3);foe('hog',357,-2.8,2.8,3);jarsRow(361,[-2.6,2.6]);
  raft(368.8,372.4,0,2,0,{stone:1});raft(375,378.6,-.8,2,.3,{stone:1});raft(381.2,384.8,.8,2,.6,{stone:1});floor(387.4,424);cp(390);crusher(398,-1.95,1.9,0);crusher(398,1.95,1.9,1.5);jarsRow(404,[-2.8,-1.9,1.9,2.8]);foe('bird',408,-2.6,2.6,3);task(414);door(421,3);
  crum(426.6,430,0,1.9);crum(432.4,435.8,-1,1.9);crum(438.2,441.6,1,1.9);floor(444,522);spike(452,0,3.8,0);foe('scorp',459,-3,3,4);jar(466,0,0,'t');jarsRow(466,[-.95,.95]);jarsRow(476,[-2.4,2.4]);foe('hog',482,-3,3,3.4);cp(505);
  hint(510,'سهم: القافلة قريبة، أسرع!');rides.push({a:528,b:796,m:'انظر! القافلة أمامك'});
  floor(522,560);floor(565,592);floor(597.5,624);floor(630,660);floor(665.5,690);floor(696,726);floor(732,762);floor(767.5,806);
  dline(536,548,5,t=>-2+4*t);right(552);jarsRow(552,[-1.8,-2.8]);dline(559,566,5,0,.8,1.8);low(573);left(586);dline(591,598.5,5,1,.8,1.8);mid(607);right(616);dline(605,618,6,-2.9);dline(623,631,5,0,.8,1.8);task(638,-4.6,0,1);jarsRow(642,[-1,0,1]);left(650);dline(659,666.5,5,0,.8,1.8);
  low(674);jarsRow(682,[-3,3]);dline(689,697,5,0,.8,1.8);right(705);left(714);dline(703,716,6,t=>-2.4+4.8*t);dline(725,733,5,0,.8,1.8);mid(738);jarsRow(738,[-3,3]);low(748);dline(761,768.5,5,0,.8,1.8);left(778);right(787);jarsRow(787,[-2.4]);
  floor(806,860);jarsRow(814,[-2.4,-1.5,1.5,2.4]);foe('scorp',820,-3,3,4);foe('hog',826,-3,3,3.4);hint(826,'ندى: المنارة الكبرى! ستراها القافلة كلها');task(833);door(840,5);goalAt(850,0,null)}},
{name:'قلب العاصفة',goal:'أعد القطرات الثلاث إلى النبع الأول',par:130,env:'storm',boss:1,
 sec:[{n:'ruins',s:-40,w:3.8,yaw:0},{n:'arena',s:252,w:8.6,yaw:0}],
 intro:[['nada','هذا هو النبع. إذا عدنا إليه جرى الماء في الوادي كله.'],['nada','لكنني لن أبقى معك بعدها يا سهم.'],['sahm','أعرف. وأهلي ينتظرون.'],['nada','ستجدني في كل بئر.']],
 outro:[['gibli','كنت أظن أن الماء يُؤخذ.'],['nada','الماء يُعطى يا قبلي، فيعود.'],['','أمطرت السماء على الوادي سبع ليالٍ. امتلأت الآبار، وعاد القبلي سحابة لا ينساها أحد.'],['','وكل صباح يقف سهم على حافة البئر، ويسمع من يضحك في الماء.']],
 build(){
  floor(-14,44);winds.push({a:14,b:236,f:4.8});hint(3,'ندى: القبلي يعرف أننا هنا. تماسك');dline(5,13,4);foe('hog',18,-2.8,2.8,3.2);roller(22,43,-1.8,3,0);roller(22,43,1.8,3,1.5);jarsRow(31,[-2.9,2.9]);
  crum(46.6,50,0,1.9);crum(52.4,55.8,1,1.9);crum(58.2,61.6,-1,1.9);floor(64,100);cp(67);spike(74,0,3.8,0);crusher(80,-1.95,1.9,0);crusher(80,1.95,1.9,1.5);spike(86,0,3.8,1.2);jarsRow(90,[-1.9,-.95,.95,1.9]);foe('bird',95,-2.8,2.8,3.4);
  raft(102.6,106.2,0,1.9,.2,{mx:1.5,sp:1.3,stone:1});raft(108.8,112.4,0,1.9,.6,{my:.8,sp:1.4,stone:1});raft(115,118.6,0,1.9,.6,{mx:1.5,sp:-1.3,stone:1});floor(121.2,166.5);cp(125);foe('scorp',132,-3,3,4.2);foe('hog',137,-3,3,3.6);jar(142,0,0,'t');jarsRow(142,[-.95,.95]);roller(146,160,0,2.6,0);jar(166,0,0,'b');jarsRow(166,[-.95,.95],0,'i');high(166.5,180);jarsRow(171,[-1.9,1.9],3);jar(171,0,3,'q');foe('bird',176,-1.8,1.8,2.6,3);
  crum(182.6,186,0,1.9,1.2);crum(188.4,191.8,-.8,1.9,.6);floor(194.4,252);cp(198);crusher(206,0,3.8,0);spike(212,0,3.8,.8);crusher(218,0,3.8,1.5);jarsRow(224,[-2.8,-1.9,1.9,2.8]);jar(230,0,0,'s');cp(238);floor(252,290);jar(255,-6,0,'s');goalAt(9999,0,null)}}
];

const picks=[];
/* ---------- shop ---------- */
const SHOP={scarf:['الأوشحة',[['red','وشاح الجدة',0,'#d23b34'],['teal','وشاح البحر',40,'#1f9aa0'],['gold','وشاح الشمس',70,'#f0b429'],['violet','وشاح السوق',90,'#8a4fc8'],['night','وشاح الليل',120,'#26356e']]],
 hat:['القبعات',[['none','بلا قبعة',0,''],['shash','شاشية حمراء',90,'#b3201e'],['turb','عمامة القافلة',140,'#fff1cf'],['crown','تاج ملك العقارب',320,'#ffd05c']]],
 trail:['الأثر',[['none','بلا أثر',0,''],['petal','بتلات',100,'#ff9ab8'],['star','نجوم',160,'#ffe27a'],['drop','قطرات',220,'#6fe0f5']]],
 perk:['قدرات',[['life','قلبان إضافيان',120,'#e2483d'],['magnet','مغناطيس التمر',150,'#a3491f'],['charm','تميمة البداية',200,'#2c6fd0'],['ear','أذن الذكريات',100,'#b48cff']]]};
const PINFO={life:'تبدأ كل مرحلة بحياتين أكثر',magnet:'التمر القريب يطير إليك',charm:'تبدأ كل مرحلة محميًا من ضربة',ear:'تلمع البلورة كلما اقتربت من ذكرى'};
const SET0={df:1,vib:1,mus:1,btn:1};
const own=(c,k)=>c!=='perk'&&!SHOP[c][1].find(i=>i[0]===k)[2]||!!save.own[c+k],perk=k=>!!save.own['perk'+k];
const DF=()=>[.82,1,1.2][save.set.df],buzz=p=>{if(save.set.vib)try{navigator.vibrate?.(p)}catch(e){}};
const persist=()=>{try{localStorage.setItem('sahm.v3',JSON.stringify(save))}catch(e){}};

const OLD=LV.slice();
Object.assign(OLD[0],{title:'استعدت ندى'});OLD[0].intro[2]=['sahm','ما بقي يكفي أهلي عشرين يومًا. سألحق بها وأعيد الماء قبل أن ينفد.'];
Object.assign(OLD[1],{title:'المدينة تشرب من جديد',intro:[['nada','هذه المدينة كانت تسقي الوادي كله. سدّ القبلي سواقيها الثلاث كي لا يصل ماؤها إلى أحد.'],['sahm','أهلها عطشى مثل أهلي. نفتح السواقي أولًا.'],['nada','تذكّر قفزة الريح: اضغط القفز مرة ثانية وأنت في الهواء.']],outro:[['nada','المدينة تشرب! لكن غيث ليس هنا، وأثره ينتهي عند السوق.'],['sahm','رأيت ابن آوى يجري ومعه شيء يلمع.']]});
Object.assign(OLD[2],{title:'الصغار في بيوتهم',intro:[['ghaith','صغار الجرابيع احتمت بالكهوف، فحبسها القبلي كي لا تدل أحدًا على طريقه.'],['nada','نستطيع أن نمضي إلى سيل مباشرة.'],['sahm','لن أمرّ بصغير محبوس وأتركه خلفي.']],outro:[['ghaith','يقول الصغار إن في عمق الكهف بابًا لا يفتحه إلا من يحفظ لحنه.'],['sahm','أذناي كبيرتان. دعوا اللحن لي.']]});
Object.assign(OLD[3],{title:'القافلة وصلت',intro:[['nada','قافلة خرجت تطلب الماء لأهلها، فأطفأ القبلي المنارات وتاهت في الظلام.'],['sahm','كم بقي من الأيام؟'],['nada','سبعة. وطريق القافلة هو طريقنا إلى النبع.'],['sahm','نشعل المنارات كلها، ونصل معًا.']],outro:[['elder','رأينا النار فعرفنا الطريق. أعدت إلينا أولادنا يا صغير.'],['sahm','وجهك... ألم أحمل إليك الماء في الواحة؟'],['elder','الوجوه تتشابه في الصحراء يا بني. أمامك بئر القوافل، آخر بئر قبل العاصفة. والقبلي يرسل إليها جنوده الليلة.']]});
Object.assign(OLD[4],{title:'عاد الماء إلى الوادي'});
const refill=(s,x=0,y=0)=>refills.push({x,y:y+.7,z:-s,on:true}),refills=[],slows=[],pads=[];
const quick=(a,b)=>{slows.push({a,b});for(let q=a;q<b;q+=3)put(q,part(box,'#a8763c',0,.01,-min(q+1.5,b),0,0,0,secAt(q).w*2+.1,.05,min(3,b-q)+.02,true));for(let i=0;i<(b-a)*1.4;i++)put(a,part(tor,'#c79350',(hash(i,a)-.5)*secAt(a).w*1.8,.05,-a-hash(a,i)*(b-a),PI/2,0,0,.3+hash(i)*.4,.3+hash(i)*.3,.12))};
const PC=['#e2483d','#ffc23d','#3fc98a','#4c8dff'],PN=[293.7,370,440,587.3];
function song(s,seq,y=0){const t={s,x:0,y,k:'song',auto:0,g:new T.Group(),done:false,seq,i:0,st:'idle',t:0,pd:[]};t.g.position.set(0,y,-s);PC.forEach((c,i)=>{const m=new T.Mesh(new T.CylinderGeometry(.78,.85,.16,20),new T.MeshLambertMaterial({color:c}));m.position.set(-2.7+i*1.8,.05,0);m.receiveShadow=true;t.g.add(m);t.pd.push({m,f:0});});for(const k of[-1,1])t.g.add(M([part(taper,'#6b5064',k*3.5,1.2,0,0,0,0,.35,2.6,.35,true),part(sph,'#ffe08a',k*3.5,2.7,0,0,0,0,.28)]));W.add(t.g);tasks.push(t)}
const wfloor=(a,b)=>solid(a,b,-5.6,5.6,-1.2,1);
const rockW=(s,x,r=1.2)=>{solid(s-r*.8,s+r*.8,x-r,x+r,1.6,3.4,{wall:true});for(let i=0;i<4;i++)put(s,part(lowS,['#a8653f','#b9774c','#8e5538'][i%3],x+(hash(i,s)-.5)*r*.7,-.5+i*.45,-s+(hash(s,i)-.5)*r*.6,i,s,0,r*(1.05-i*.16),.95,r*(.95-i*.14),true))};
const logW=s=>{solid(s-.35,s+.35,-5.5,5.5,-.5,.9,{wall:true});put(s,part(cyl,'#8a5a32',0,-.85,-s,0,0,PI/2,.38,11,.38));for(let i=-4;i<5;i+=2)put(s,part(cone4,'#5f9438',i,-.4,-s,0,i,.4,.12,.6,.12,true))};
const tower=(s,x,w=1.3,h=26)=>{solid(s-w,s+w,x-w,x+w,h-4,h,{wall:true});for(let i=0;i<6;i++)put(s,part(lowS,['#b2603c','#c97a4a','#a5583a'][i%3],x+(hash(i,s)-.5)*.5,-2+i*4.4,-s+(hash(s,i)-.5)*.5,hash(i)*.4,i*1.3,0,w*(1.15-i*.05),2.9,w*(1.15-i*.05),true))};
const ring=(s,x,y)=>refills.push({x,y,z:-s,on:true,ring:1});
const D=(n,s,w=3.8,yaw=0,env)=>({n,s,w,yaw,env});
const N=[
{name:'القطيع الهارب',title:'عاد القطيع',goal:'أعد الماعز الستة إلى الحظيرة قبل الغروب',par:60,env:'dusk',mode:'herd',ar:[-3,45],sec:[D('field',-40,12)],
 intro:[['','أرعبت العاصفة ماعز الواحة فتفرقت، ومن لبنها يشرب الصغار.'],['sahm','لن أرحل وأترك صغارنا بلا لبن.'],['nada','هي تهرب منك، فقف خلفها لتدفعها نحو الحظيرة.']],
 outro:[['','ربطت الجدة وشاحها الأحمر على عنق سهم، وقالت: عُد ومعك المطر.']],
 build(){floor(-14,52);for(const x of[-7.8,7.8])for(let i=-4;i<5;i++)put(36,part(cyl,'#8a5a32',x+i,.7,-36,0,0,0,.09,1.4,.09));for(const x of[-7.8,7.8])for(const h of[.5,1.05])put(36,part(box,'#a8703e',x,h,-36,0,0,0,8.6,.12,.1));solid(35.8,36.2,-12,-3.5,1.4,1.4);solid(35.8,36.2,3.5,12,1.4,1.4);house(43,-9.5,0,4,3,5,'#d99e63');for(const[s,x]of[[14,-5],[20,5.5],[27,-3]])jarsRow(s,[x,x+.95]);foe('scorp',24,-6,-1,2);foe('hog',12,2,8,2);goalAt(9999,0,null);LEN=48}},
{name:'ساعي الماء',title:'وصل الماء إلى الشيخ',goal:'أوصل جرة الماء قبل أن تفرغ',par:75,env:'day',mode:'carry',sec:[D('oasis',-40,3.6),D('lake',138,5.4),D('oasis',252,3.6)],
 intro:[['nada','شيخ في طرف الواحة لا يقوى على المشي، وبئره جفّت أمس.'],['sahm','سأحمل إليه جرة على رأسي.'],['nada','الجرة مشقوقة! التقط قطراتي الزرقاء لتبقى ممتلئة.']],
 outro:[['elder','ملأت جرتي، فملأ الله أيامك خيرًا يا بني.'],['elder','احذر طريق الوادي. ملك العقارب نام عليه منذ جفّ الماء.']],
 build(){floor(-14,34);dline(5,14,4);refill(18,1.8);foe('scorp',23,-2.4,2.4,2.6);jarsRow(28,[-2.4,2.4]);floor(36.8,60);foe('hog',44,-2.4,2.4,2.4);refill(50,-1.8);roller(40,59,1.7,3.6,0);floor(62.8,66.5,.5,-1.2,1.7);floor(69.2,73,.9,1.2,1.7);refill(71,1.2,.9);floor(75.8,104);cp(78);block(86,-2,1.6,1.7);block(92,2,1.6,1.7);refill(89,0);jarsRow(97,[-1,0,1]);foe('bird',100,-2.4,2.4,2.6);floor(107,138);spike(114,-1.8,1.8,0);spike(114,1.8,1.8,1.3);refill(120,2);foe('scorp',125,-2.6,2.6,3.2);jarsRow(131,[-2.6,2.6]);
  raft(141,145,0,1.6);raft(147.6,151,-1.4,1.4);raft(153.6,157,.8,1.4);refill(155.4,.8,-.1);raft(159.8,163,0,1.4,-.1,{mx:2,sp:1.1});raft(165.8,169,0,1.4,-.1,{mx:2,sp:-1.2});floor(171.8,190);cp(174);refill(180,3);foe('hog',184,-4,4,3);
  raft(192.6,195.6,-1.4,1.3,-.1,{sink:1});raft(198.2,201.2,0,1.3,-.1,{sink:1});raft(203.8,206.8,1.4,1.3,-.1,{sink:1});refill(205.4,1.4,-.1);raft(209.4,212.4,0,1.3,-.1,{sink:1});floor(215,252);foe('scorp',222,-4,4,4);jarsRow(228,[-3.4,-2.5,2.5,3.4]);refill(236,0);roller(231,250,-2,3,0);roller(231,250,2,3,1.5);
  floor(252,284);cp(255);foe('hog',262,-2.4,2.4,3);refill(268,-2);spike(274,0,3.6,.4);jar(279,0,0,'q');floor(287,330);foe('bird',293,-2.4,2.4,3);refill(299,1.6);jarsRow(304,[-1.9,-.95,.95,1.9]);dline(306,316,5);goalAt(322,0,'g')}},
{name:'ملك العقارب',title:'فُتح طريق الوادي',goal:'اجعله ينطح الأعمدة، ثم اضربه وهو دائخ',par:70,env:'dusk',mode:'king',ar:[-3,45],pals:1,sec:[D('field',-40,12)],
 intro:[['','على باب الوادي ينام عقرب بحجم بيت، والطريق إلى المدينة يمر تحته.'],['nada','درعه لا ينكسر. لكنه يندفع كالأعمى!'],['sahm','إذن أقف أمام عمود، وأقفز في آخر لحظة.']],
 outro:[['nada','أحسنت! صرت خفيفًا كالريح. سأعلّمك قفزتها.'],['','قدرة جديدة: قفزة الريح. اضغط القفز مرة ثانية وأنت في الهواء.']],
 build(){floor(-14,52);for(const[s,x]of[[10,-6.5],[10,6.5],[32,-6.5],[32,6.5]]){solid(s-.6,s+.6,x-.6,x+.6,5,5,{pil:1});column(s,x,0,4.6,false)}jar(2,-4,0,'s');foe('scorp',21,-5,5,2.6);jarsRow(44,[-9,-8,8,9]);jarsRow(3,[8,9]);goalAt(9999,0,null);LEN=48}},
0,
{name:'لص السوق',title:'القبض على اللص',goal:'الحق بابن آوى واضربه ثلاث مرات',par:70,env:'dusk',mode:'thief',sec:[D('street',-40,3.8)],
 intro:[['','ابن آوى سرق غيث ليبيعه لمن يدفع أكثر.'],['sahm','قف! ليس لك أن تبيع الماء!'],['nada','يرمي جرار البارود خلفه، فابتعد عنها.']],
 outro:[['jackal','توقف، توقف! لم يعد معي. خسرته في رهان مع سيد السباق.'],['jackal','بابه وراء برج السقاية. وعندي لك نصيحة: لا تراهنه على شيء.']],
 build(){floor(-14,48);jarsRow(20,[-2.6,2.6]);dline(5,18,5);foe('scorp',30,-2.6,2.6,2.6);floor(51,84);block(60,-2.2,1.5,1.7);block(67,2.2,1.5,1.7);jarsRow(74,[-1,0,1]);dline(83,88,4,0,.5,1.4);floor(87,126);cp(90);foe('hog',98,-2.6,2.6,3);jarsRow(105,[-2.6,-1.7,1.7,2.6]);block(114,0,1.4,1.7);dline(125,130,4,0,.5,1.4);floor(129,170);foe('bird',136,-2.6,2.6,2.8);spike(144,-1.95,1.8,0);spike(144,1.95,1.8,1.3);jarsRow(152,[0]);roller(154,168,0,2.8,0);floor(173,214);cp(176);block(186,2.2,1.5,1.7);block(193,-2.2,1.5,1.7);jarsRow(200,[-1,0,1]);foe('scorp',206,-2.6,2.6,3.6);floor(217,262);foe('hog',226,-2.6,2.6,3.4);jarsRow(233,[-2.6,2.6]);spike(240,0,3.8,.5);jar(247,0,0,'q');floor(265,330);cp(268);foe('bird',277,-2.6,2.6,3);jarsRow(284,[-1.9,1.9]);block(292,0,1.4,1.7);jarsRow(300,[-2.8,2.8]);solid(329,330,-4,4,6,6);put(326,part(box,'#c98d58',0,3,-329.6,0,0,0,8.4,6,1,true));goalAt(9999,0,null);LEN=326}},
{name:'برج السقاية',title:'وصلت إلى القمة',goal:'اصعد البرج قبل أن يغمره الماء',par:75,env:'day',mode:'rise',sec:[D('tower',-40,.5,PI/2)],
 intro:[['','حين دخل سهم برج السقاية انكسرت قناته، وبدأ الماء يصعد من تحته.'],['nada','لا تنظر إلى الأسفل! إلى الأعلى واليمين.']],
 outro:[['sahm','من هنا أرى مضمار السباق، وأرى زرقة غيث.'],['nada','وهو يرانا أيضًا. أسرع.']],
 build(){let s=12,y=0;floor(-14,12);jarsRow(6,[0]);const st=[[4.5,1.5],[4,1.6],[4.5,1.4],[3.6,1.7],[5,1.5],[4,1.6],[3.6,1.8],[6,1.2],[4,1.7],[3.6,1.6],[4,1.8],[7,1.3],[3.6,1.7],[3.6,1.8],[4,1.6],[4.4,1.7],[3.4,1.8],[7,1.4],[3.4,1.8],[3.6,1.7],[3.4,1.8],[4,1.8],[3.4,1.8],[9,1.4]];
  st.forEach(([l,r],i)=>{s+=2.3+(i%3)*.15;y+=r;const c=[3,9,15,20].includes(i)&&l<4.6;if(c)crum(s,s+l,0,1.2,y);else floor(s,s+l,y);if(i===7||i===11||i===17)cp(s+1.6,0,y);else if(i%3===1)jar(s+l*.5,0,y);else if(i%4===2&&!c)foe(i%8===2?'scorp':'hog',s+l*.5+.6,0,0,1.6,y);if(i%2)dline(s+.6,s+l-.6,2,0,y);if(i===11)jar(s+5.4,0,y,'q');s+=l});goalAt(s-3,y,'g')}},
{name:'سباق المهاري',title:'فزت بغيث',goal:'اسبق سيد السباق إلى خط النهاية',par:60,env:'dusk',mode:'race',sec:[D('dunes',-40,4.4)],
 intro:[['jackal','سيد السباق لم يخسر يومًا. الرهان: قطرته مقابل وشاحك.'],['sahm','الوشاح لجدتي. لن أخسره.'],['nada','كل تمرة تأكلها تزيد مهريك سرعة!']],
 outro:[['ghaith','رأيتك تركض من أجلي ولم تعرفني بعد!'],['ghaith','القبلي ليس كما تظنون. كان يبكي وهو يحملنا.'],['sahm','يبكي؟ ولماذا يسرق من يبكي؟'],['','قدرة جديدة: دوران غيث، أطول وأوسع.']],
 build(){rides.push({a:14,b:770,m:''});const f=[-14,96,190,284,378,472,566,660];f.forEach((a,i)=>floor(i?a+5.4:a,i<7?f[i+1]:800));
  const pat=[b=>{left(b+26);dline(b+16,b+34,7,2.4);right(b+44);dline(b+38,b+54,7,-2.4);low(b+66)},b=>{mid(b+24);dline(b+14,b+32,7,-3);low(b+42);dline(b+48,b+72,9,t=>sin(t*6)*2.4)},b=>{right(b+22);dline(b+12,b+28,6,-2.6);left(b+36);dline(b+30,b+44,6,2.6);right(b+52);dline(b+46,b+60,6,-2.6)},b=>{low(b+20);dline(b+24,b+36,5);low(b+42);mid(b+58);dline(b+48,b+66,7,3)}];
  [0,1,2,3,2,1,0].forEach((k,i)=>pat[k](i?f[i]+6:6));for(const s of[60,150,250,340,430,530,620,715])jarsRow(s,[-1,0,1]);dline(690,750,14,t=>sin(t*9)*2);for(const x of[-5.2,5.2])put(772,part(box,'#c8433a',x,2.4,-772,0,0,0,.5,5.4,.5,true));for(let i=0;i<12;i++)put(772,part(box,i%2?'#fff6e0':'#2a2024',-4.95+i*.9,4.9,-772,0,0,0,.9,.9,.2,true));goalAt(786,0,'#7fe3a0')}},
{name:'نهر الوادي',title:'جمعت خريطة النبع',goal:'اعبر النهر والتقط قطع خريطة النبع',par:75,env:'day',mode:'boat',pals:2,sec:[D('river',-40,5.2)],
 intro:[['ghaith','مزّق القبلي خريطة النبع ورماها في النهر.'],['sahm','عندي قارب، وعندي مجداف. ما ينقصني إلا الشجاعة.'],['ghaith','الصخور لا ترحم. وجّه القارب واقفز فوق الجذوع!']],
 outro:[['nada','الخريطة تشير إلى كهوف الصدى.'],['ghaith','هناك حبس القبلي سيل. وهناك من هو أصغر منه أيضًا.']],
 build(){floor(-14,16);wfloor(16,610);floor(610,650);rides.push({a:12,b:606,v:12.5,boat:1,m:'وصلنا! الكهوف أمامنا'});
  const R=[[40,-3],[52,2.6],[66,0],[78,-3.4],[78,3.4],[102,-1.6],[114,2.4],[140,3],[150,-3],[160,0],[190,-3.4],[190,0],[206,3.4],[206,0],[232,-2],[246,2],[262,-3.2],[262,3.2],[290,0],[302,3.4],[302,-3.4],[330,-2.6],[342,1],[354,3.6],[384,3.2],[384,0],[402,-3.2],[402,0],[430,2],[442,-2],[454,2],[482,-3.4],[482,3.4],[494,0],[522,-3.4],[522,0],[538,3.4],[538,0],[562,-2],[574,2.2]];R.forEach(([s,x])=>rockW(s,x));
  [90,127,173,218,276,316,368,416,468,508,550,588].forEach(logW);[[59,-2.6],[121,-2.8],[195,3.4],[254,0],[348,-2.6],[411,3],[501,3],[568,-2.8]].forEach(([s,x])=>picks.push({x,y:-.1,z:-s,on:true}));
  for(let s=30;s<600;s+=21)dline(s,s+8,4,sin(s*1.7)*2.6,-1.1);jarsRow(625,[-1,0,1]);goalAt(640,0,'g')}},
0,
{name:'أغنية الصخور',title:'انفتح باب الأعماق',goal:'احفظ لحن الصخور واعزفه بالدوران',par:110,env:'cave',mode:'song',pals:2,sec:[D('cave',-40,3.6)],
 intro:[['','في عمق الكهف أبواب نسي الناس مفاتيحها. مفتاحها لحن.'],['ghaith','اسمع واحفظ، ثم قف على اللون ودُر.'],['sahm','ولو أخطأت؟'],['ghaith','تعيده الصخور. هي صبورة جدًا.']],
 outro:[['','ارتجّ الكهف كله. خلف الباب الأخير فتح شيء ضخم عينيه.']],
 build(){floor(-14,40);dline(4,12,4);foe('hog',14,-2.4,2.4,2.4);song(24,[0,2,1]);door(33,0);jarsRow(37,[-2,2]);crum(42.8,46,0);crum(48.6,51.8,-1.2);crum(54.4,57.6,1.2);floor(60.2,104);cp(63);crusher(70,0,3.6,0);foe('scorp',77,-2.6,2.6,3.4);song(88,[3,1,0,2]);door(97,1);spike(101,0,3.6,0);
  raft(106.6,109.8,0,1.5,0,{mx:1.9,sp:1.3,stone:1});raft(112.4,115.6,0,1.5,.6,{my:.8,sp:1.5,stone:1});raft(118.2,121.4,0,1.5,.6,{mx:1.9,sp:-1.4,stone:1});floor(124,176);cp(127);crusher(134,-1.85,1.8,0);crusher(134,1.85,1.8,1.5);roller(138,151,0,2.4,0);jarsRow(153,[-2.6,2.6]);song(162,[2,0,3,3,1]);door(170,2);
  crum(178.6,181.6,1);crum(184.2,187.2,-1);crum(189.8,192.8,1);crum(195.4,198.4,0);floor(201,250);cp(204);foe('bird',210,-2.6,2.6,3.4);foe('hog',214,-2.6,2.6,3.6);jarsRow(219,[-1,0,1]);song(230,[1,3,0,2,1,0]);door(239,3);floor(250,266);goalAt(258,0,'g')}},
{name:'حارس الأعماق',title:'استيقظ الحارس',goal:'حطّم البلورات الخمس وتجنّب الشعاع',par:60,env:'cave',mode:'golem',ar:[1,41],pals:2,sec:[D('field2',-40,12)],
 intro:[['','تمثال من حجر يحرس سيل منذ ألف عام. البلورات تحرّكه، لا قلبه.'],['ghaith','حطّم البلورات واقفز فوق شعاعه!']],
 outro:[['sayl','أنا سيل، وأعرف حكايته. كان القبلي سحابة تمطر على الوادي كل عام.'],['sayl','نسيه الناس فجفّ، وصار ريحًا. يجمع الماء ليعود سحابة، ولا يعود.'],['sahm','إذن لا يكفي أن نهزمه. علينا أن نعيد إليه المطر.'],['','قدرة جديدة: أذنا سهم. استمر بالضغط على القفز لتهبط ببطء.']],
 build(){floor(-14,48);jarsRow(3,[-8,-7,7,8]);jar(40,-9,0,'s');for(let i=0;i<14;i++){const a=i/14*2*PI;for(let q=0;q<3;q++)glow.push(part(cone4,['#6ff0e4','#c79bff'][i%2],cos(a)*13.4+q*.3,.6+q*.3,-21+sin(a)*24,0,q,(q-1)*.4,.25,1.6+hash(i,q),.25,true))}goalAt(9999,0,null);LEN=44}},
{name:'بحر الرمال',title:'عبرت بحر الرمال',goal:'اعبر الرمال المتحركة ولا تقف عليها',par:75,env:'day',pals:3,sec:[D('dunes',-40,4.4)],
 intro:[['sayl','بعد الكهوف بحر من رمل يبتلع من يقف.'],['nada','اقفز عليه ولا تتوقف. وأذناك تحملانك أبعد.'],['sahm','أخيرًا تنفع هاتان الأذنان!']],
 outro:[['sayl','انظر إلى الأفق. أضواء تتحرك ثم تنطفئ.'],['sahm','ليست أضواء، بل قافلة ضاعت.']],
 build(){floor(-14,34);dline(4,14,4);hint(14,'سيل: رمال متحركة! اقفز ولا تقف');quick(20,31);floor(37,72);foe('scorp',42,-3,3,3.4);quick(47,64);jar(55,0);jar(55,-1);jarsRow(69,[-2.8,2.8]);raft(75,78.6,0,1.8,.2,{stone:1});raft(81.4,85,-1,1.6,.6,{stone:1});floor(88,132);cp(91);winds.push({a:94,b:130,f:4.2});foe('bird',97,-3,3,3);quick(101,113);spike(118,0,4.4,0);foe('hog',124,-3,3,3.6);jarsRow(129,[-1,0,1]);
  crum(134.8,138,0,1.8);crum(140.8,144,-1.4,1.8);crum(146.8,150,1.4,1.8);floor(153,204);cp(156);roller(160,176,-2,2.8,0);roller(160,176,2,2.8,1.4);quick(180,196);block(188,0,1.2,.7,1.6);jar(200,0,0,'q');floor(207,252);foe('scorp',212,-3.2,3.2,4);foe('scorp',216,-3.2,3.2,3.4);quick(221,232);crusher(238,0,4.4,0);jarsRow(243,[-2.6,2.6]);cp(247);
  raft(254.8,258.4,0,1.7,0,{mx:2,sp:1.4,stone:1});raft(261.2,264.8,0,1.7,.6,{mx:2,sp:-1.5,stone:1});crum(267.6,270.8,0,1.7,.6);floor(273.6,330);winds.push({a:276,b:318,f:5});quick(284,300);foe('bird',292,-3,3,3.4);foe('hog',306,-3,3,4);jarsRow(311,[-1.9,-.95,.95,1.9]);goalAt(322,0,'g')}},
0,
{name:'بئر القوافل',title:'صمدت البئر',goal:'احمِ البئر من جنود العاصفة ثلاث موجات',par:85,env:'night',mode:'defend',ar:[-3,45],pals:3,sec:[D('field',-40,12)],
 intro:[['elder','إن سقطت هذه البئر عطشت كل قافلة في الصحراء.'],['sahm','لن تسقط.'],['nada','القنافذ شائكة: اضربها بالدوران ولا تقفز عليها.']],
 outro:[['elder','وقفتَ وحدك أمامهم. من اليوم لك صديق يحملك حيث لا طريق.'],['','صفّر شيخ القافلة، فنزل من السماء صقر عظيم.']],
 build(){floor(-14,52);jarsRow(4,[-9,9]);jarsRow(40,[-9,9]);jar(8,-8,0,'s');jar(34,8,0,'s');goalAt(9999,0,null);LEN=48}},
{name:'جناح الصقر',title:'وصلت فوق السحاب',goal:'حلّق عبر الحلقات لتبقى الريح تحت جناحيه',par:65,env:'day',mode:'fly',pals:3,sec:[D('canyon',-40,9)],
 intro:[['sahm','أنا... أطير؟'],['nada','لا تنظر إلى الأسفل. الحلقات تعطي الصقر قوة، والأعمدة لا ترحم.'],['sayl','دُر في الهواء لتبعد النسور!']],
 outro:[['sahm','أرى العاصفة. إنها أكبر من الجبل.'],['nada','بقي أربعة أيام. من هنا نمشي في الظلام.']],
 build(){floor(-14,10);floor(716,760);
  for(let i=0,s=36;s<700;i++,s+=17){const x=sin(i*.9)*6.2,y=6+sin(i*1.37)*3.4;ring(s,x,y);if(i>2&&i%2)tower(s+8,x>0?x-5.4:x+5.4,1.3+(i%3)*.2);if(i>8&&i%3===0)tower(s+8.5,x>0?-8:8,1.5);if(i%4===3)foes.push({k:'bird',s:s+9,x0:x-3,x1:x+3,sp:3,y:y-1,ph:i,on:true});dline(s+4,s+13,3,x,y-.6)}
  jarsRow(735,[-1,0,1]);goalAt(748,0,'g')}},
{name:'ليلة بلا قمر',title:'خرجت من الظلام',goal:'أبقِ الفانوس مشتعلًا حتى آخر الطريق',par:80,env:'dark',mode:'lamp',pals:3,sec:[D('ruins',-40,3.8),D('cave',150,3.6),D('ruins',270,3.8)],
 intro:[['','أكلت العاصفة القمر. لا ضوء إلا فانوس شيخ القافلة.'],['nada','زيته قليل. التقط قطرات الزيت المضيئة قبل أن ينطفئ.'],['sahm','ابقوا قريبين مني.']],
 outro:[['sayl','هل تسمعون؟ كأن أحدًا يبكي في الريح.'],['nada','إنه هو.']],
 build(){floor(-14,36);refill(8,0);foe('scorp',17,-2.8,2.8,3);refill(24,1.8);jarsRow(30,[-2.6,2.6]);floor(38.8,74);spike(46,0,3.8,0);refill(52,-1.8);crusher(58,0,3.8,.6);foe('hog',66,-2.8,2.8,3.4);refill(71,0);crum(76.6,79.8,0,1.7);crum(82.4,85.6,-1,1.7);refill(84,-1);crum(88.2,91.4,1,1.7);floor(94,150);cp(97);refill(104,2);roller(108,124,-1.8,2.8,0);roller(108,124,1.8,2.8,1.4);refill(128,0);foe('bird',134,-2.8,2.8,3.2);jarsRow(139,[-1,0,1]);refill(146,-2);
  floor(150,176);cp(154);crusher(161,-1.85,1.8,0);crusher(161,1.85,1.8,1.5);refill(167,0);foe('scorp',172,-2.6,2.6,4);raft(178.6,181.8,0,1.6,0,{mx:1.8,sp:1.3,stone:1});raft(184.4,187.6,0,1.6,.6,{mx:1.8,sp:-1.4,stone:1});refill(186,0,.6);crum(190.2,193.2,0,1.6,.6);floor(196,240);cp(199);spike(206,0,3.6,0);refill(211,1.8);spike(216,0,3.6,1);foe('hog',223,-2.6,2.6,4);jarsRow(229,[-1.9,1.9]);refill(234,0);
  crum(242.6,245.6,1);crum(248.2,251.2,-1);refill(249.8,-1);crum(253.8,256.8,0);floor(259.4,330);cp(262);winds.push({a:272,b:320,f:4.6});refill(274,-1.8);foe('scorp',281,-3,3,4);foe('hog',286,-3,3,4);refill(292,1.8);crusher(300,0,3.8,0);jar(306,0,0,'q');refill(311,0);goalAt(322,0,'g')}},
{name:'الهروب الكبير',title:'نجوت من فم العاصفة',goal:'اهرب! الأرض تنهار والعاصفة خلفك',par:62,env:'storm',pals:3,wc:1,sec:[D('ruins',-40,3.8),D('gorge',24,3.9,PI),D('ruins',470,3.8,2*PI)],
 intro:[['gibli','من يقترب من مائي؟!'],['sahm','رآنا! اركضوا!'],['nada','نحو الشاشة، ولا تتوقف لأي شيء!']],
 outro:[['sahm','صوته لم يكن غضبًا فقط. كان خوفًا.'],['sayl','يخاف أن يختفي. مثلنا جميعًا.']],
 build(){floor(-14,60);chases.push({a:34,b:458});dline(28,44,6);block(50,-2.4,1.5,1.7);jarsRow(50,[1.6,2.6]);floor(62.8,92);block(70,2.4,1.5,1.7);block(78,-2.4,1.5,1.7);dline(68,80,6,t=>-1.8+3.6*t);block(86,0,3.9,.8,1);crum(94.6,99,0,2.2);crum(101.6,106,0,2.2);crum(108.6,113,0,2.2);floor(115.6,146);block(124,0,1.4,1.7);dline(121,127,3,2.8);jarsRow(130,[-1,0,1]);block(138,-2.3,1.6,1.7);floor(149,178);block(156,0,3.9,.8,1);block(164,2.3,1.6,1.7);block(171,-2.3,1.6,1.7);crum(180.6,185,0,2.2);crum(187.6,192,0,2.2);floor(194.6,232);cp(198);block(207,2.4,1.5,1.7);jarsRow(207,[-1.6,-2.6]);block(214,0,3.9,.8,1);block(222,0,1.4,1.7);dline(230,235,4,0,.4,1.3);floor(234.8,262);block(243,-2.4,1.5,1.7);block(250,2.4,1.5,1.7);dline(241,252,5,t=>1.8-3.6*t);crum(264.6,269,0,2.2);crum(271.6,276,0,2.2);crum(278.6,283,0,2.2);crum(285.6,290,0,2.2);floor(292.6,330);cp(296);block(305,0,3.9,.8,1);jarsRow(311,[-1,0,1]);block(318,2.3,1.6,1.7);block(325,-2.3,1.6,1.7);floor(332.8,362);block(341,0,1.4,1.7);jarsRow(341,[-2.8,2.8]);block(350,0,3.9,.8,1);floor(364.8,394);block(373,-2.3,1.6,1.7);block(380,2.3,1.6,1.7);block(388,-2.3,1.6,1.7);crum(396.6,401,0,2.2);crum(403.6,408,0,2.2);floor(410.6,470);block(419,0,3.9,.8,1);block(427,0,1.4,1.7);block(435,2.3,1.6,1.7);dline(433,452,7,-1.6);floor(470,506);jarsRow(480,[-2,2]);goalAt(496,0,'g')}},
{name:'بوابات الريح الأربع',title:'فُتحت البوابات الأربع',goal:'اجتز امتحانات البوابات الأربع',par:125,env:'storm',pals:3,tx:['بوابة الماء انفتحت','بوابة الرحمة انفتحت','بوابة النار انفتحت','بوابة اللحن انفتحت. لم يبقَ إلا هو'],sec:[D('ruins',-40,3.8),D('cave',210,3.6),D('ruins',330,3.8)],
 intro:[['','أربع بوابات بناها أهل الوادي قديمًا حول النبع: للماء، وللرحمة، وللنار، وللحن.'],['sayl','كل ما تعلمته في الطريق ستحتاجه هنا.'],['sahm','ساقية، وقفص، ومنارة، ولحن. كأن الطريق كان يعلّمنا.']],
 outro:[['nada','خلف هذا الباب بيتنا.'],['sahm','بقي يوم واحد. ننام الليلة هنا، معًا.']],
 build(){floor(-14,40);winds.push({a:10,b:100,f:4.8});roller(10,30,-1.8,2.6,0);roller(10,30,1.8,2.6,1.3);jarsRow(35,[-2.6,2.6]);crum(42.6,46,0,1.8);crum(48.6,52,1,1.8);crum(54.6,58,-1,1.8);floor(60.8,104);cp(64);crusher(71,-1.95,1.9,0);crusher(71,1.95,1.9,1.5);spike(77,0,3.8,.6);foe('hog',82,-2.8,2.8,4);task(90,0,0,0,'valve');door(98,0);
  raft(106.6,110,0,1.7,.2,{mx:2,sp:1.5,stone:1});raft(112.6,116,0,1.7,.8,{my:.9,sp:1.6,stone:1});raft(118.6,122,0,1.7,.8,{mx:2,sp:-1.6,stone:1});floor(124.8,166.5);cp(128);foe('scorp',134,-3,3,4.4);foe('bird',138,-2.8,2.8,3.6);crusher(144,0,3.8,0);spike(149,0,3.8,1);jarsRow(155,[-2.4,2.4]);jar(166,0,0,'b');jarsRow(166,[-.95,.95],0,'i');high(166.5,190);jarsRow(171,[-1.9,1.9],3);foe('hog',176,-1.8,1.8,2.4,3);task(182,0,3,0,'cage');door(188,1,0,3);
  floor(192.6,210);floor(210,246);cp(214);roller(220,236,0,2.2,0);foe('scorp',240,-2.6,2.6,4.4);crum(248.6,251.6,0);crum(254.2,257.2,1.2);crum(259.8,262.8,-1.2);crum(265.4,268.4,0);floor(271,330);cp(274);crusher(281,0,3.6,0);crusher(287,0,3.6,1);crusher(293,0,3.6,2);jar(298,0,0,'q');foe('hog',303,-2.6,2.6,4.2);task(312,0,0,0,'beacon');door(321,2);
  floor(330,372);cp(334);winds.push({a:338,b:372,f:5});spike(342,-1.9,1.9,0);spike(342,1.9,1.9,1.3);spike(348,-1.9,1.9,1.3);spike(348,1.9,1.9,0);foe('bird',355,-2.8,2.8,3.8);jarsRow(362,[-1.9,-.95,.95,1.9]);raft(374.8,378.2,0,1.7,.2,{mx:2,sp:-1.5,stone:1});crum(380.8,384,0,1.7,.4);raft(386.6,390,0,1.7,.4,{mx:2,sp:1.6,stone:1});floor(392.8,446);cp(396);foe('scorp',402,-3,3,4.6);song(414,[3,0,2,1,3]);door(424,3);jarsRow(430,[-2,2]);goalAt(438,0,'g')}},
0];
{const map=[0];let o=1;LV.length=0;LV.push(OLD[0]);for(const n of N)LV.push(n||OLD[o++]);LV[4].pals=1;LV[5].pals=1;LV[6].pals=1;LV[7].pals=1;LV[9].pals=2;LV[13].pals=3;LV[19].pals=3;LV[1].pals=1;LV[2].pals=1}
const CHP=[['الواحة','أهل عطشى وطريق طويل'],['المدينة','غيث في يد اللصوص'],['الكهوف','سر القبلي'],['الصحراء','قافلة وبئر وصقر'],['العاصفة','الطريق إلى النبع']];

/* ---------- scenery ---------- */
const TH={oasis:{e:3.8,a:1.1,b:4.5,r:1.3},lake:{e:12,a:-.4,b:4,r:1.4},town:{e:3.2,a:-2.4,b:3,r:.6},gorge:{e:4,a:6.5,b:10,r:2.6},dunes:{e:4.6,a:1,b:8,r:3},ruins:{e:4.2,a:.8,b:5,r:1.6},street:{e:4,a:-.3,b:2,r:.3},cave:{e:4,a:8,b:9,r:3},cliffs:{e:4.4,a:-2.6,b:16,r:4},arena:{e:9.4,a:-2.2,b:9,r:2},field:{e:12.6,a:.7,b:7,r:1.4},field2:{e:12.6,a:7,b:8,r:3},tower:{e:3.2,a:-2.6,b:2,r:.5},river:{e:6.4,a:4.5,b:9,r:2.4},canyon:{e:12,a:3,b:20,r:5}};
function terr(s){const o={e:0,a:0,b:0,r:0};let c1=new T.Color(0),c2=new T.Color(0);for(const d of[-6,-3,0,3,6]){const n=secAt(s+d).n,t=TH[n];for(const k in o)o[k]+=t[k]/5;c1.add(new T.Color(LOOK[n].bank[0]).multiplyScalar(.2));c2.add(new T.Color(LOOK[n].bank[1]).multiplyScalar(.2))}o.c1=c1;o.c2=c2;return o}
function bankH(s,side,d,t=terr(s)){ // d: distance beyond the edge
 const k=clamp(d/2.2,0,1),far=clamp((d-2)/18,0,1);
 let h=lerp(-3.2,t.a,smooth(k))+far*far*t.b+(noise(s*.16+side*40,d*.3)-.4)*t.r*k;
 if((secAt(s).n==='town'||secAt(s).n==='tower')&&side>0)h=min(h,-2.6);return h}
const XS=[0,.7,1.5,2.4,4,6.5,10,15,22,32];
const LEAF=(()=>{const P=[],n=5;const pt=i=>{const t=i/n;return[t*2.5,.55*sin(t*2.2)-t*t*1.35,.34*sin(min(1,t*1.15)*PI)+.05]};for(let i=0;i<n;i++){const[a,b,w]=pt(i),[c,d,v]=pt(i+1);P.push(a,b,0,c,d,0,a,b-.16,w, c,d,0,c,d-.16,v,a,b-.16,w, a,b,0,a,b-.16,-w,c,d,0, c,d,0,a,b-.16,-w,c,d-.16,-v);
  P.push(a,b,0,a,b-.16,w,c,d,0, c,d,0,a,b-.16,w,c,d-.16,v, a,b,0,c,d,0,a,b-.16,-w, c,d,0,c,d-.16,-v,a,b-.16,-w)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));return g})();
function palm(s,x,y,k=1){const h=(4+hash(s,x)*2.6)*k,lx=(hash(x,s)-.5)*1.4;let px=x;for(let i=0;i<5;i++){const t=(i+.5)/5;px=x+lx*t*t;put(s,part(taper,i%2?'#9a6a3e':'#87592f',px,y+h*t,-s,0,0,-lx*t*.22,.24*k*(1.2-t*.4),h/5*1.08,.24*k*(1.2-t*.4),true))}
 for(let i=0;i<9;i++)put(s,part(LEAF,['#4f9a3c','#3f8637','#6db046'][i%3],px,y+h,-s,0,i/9*2*PI+s,(i%2)*.32,k*1.05));
 for(let i=0;i<4;i++)put(s,part(ico1,'#a3491f',px+cos(i*1.6)*.3,y+h-.35,-s+sin(i*1.6)*.3,0,0,0,.16*k,.26*k,.16*k))}
function tuft(s,x,y,c='#7fae3f'){for(let i=0;i<5;i++)put(s,part(cone4,i%2?c:'#5f9438',x+(hash(i,s)-.5)*.7,y+.35,-s+(hash(s,i)-.5)*.7,(hash(i)-.5)*.6,0,(hash(i,x)-.5)*.7,.07,.7+hash(s,i)*.5,.07,true))}
function rock(s,x,y,r,c='#bd8453'){put(s,part(lowS,c,x,y,-s,hash(s)*3,hash(x)*3,0,r*1.2,r*.85,r,true))}
function house(s,x,y,w,h,d,c){put(s,part(box,c,x,y+h/2,-s,0,0,0,w,h,d,true));put(s,part(box,'#f3d6a4',x,y+h,-s,0,0,0,w+.25,.28,d+.25,true));
 for(const k of[-1,1])for(const j of[-1,1])put(s,part(cone4,'#f3d6a4',x+k*w/2,y+h+.42,-s+j*d/2,0,PI/4,0,.32,.7,.32,true));
 const f=x>0?-1:1;put(s,part(box,'#2f7f86',x+f*w/2,y+.85,-s,0,0,0,.08,1.7,.95,true));put(s,part(box,'#5b3a24',x+f*w/2,y+h*.72,-s+d*.28,0,0,0,.08,.55,.5,true));put(s,part(box,'#5b3a24',x+f*w/2,y+h*.72,-s-d*.28,0,0,0,.08,.55,.5,true));
 for(let i=-1;i<2;i++)put(s,part(cyl,'#7a4d2c',x+f*(w/2+.2),y+h-.4,-s+i*d*.3,0,0,PI/2,.07,.6,.07))}
function column(s,x,y,h,broken){put(s,part(box,'#d8bd90',x,y+.2,-s,0,0,0,1.15,.4,1.15,true));put(s,part(cyl,'#efdcb4',x,y+.4+h/2,-s,0,0,0,.4,h,.4,true));for(let i=0;i<6;i++)put(s,part(box,'#d5ba8b',x+cos(i*PI/3)*.4,y+.4+h/2,-s+sin(i*PI/3)*.4,0,-i*PI/3,0,.07,h,.12,true));if(!broken){put(s,part(taper,'#e2c899',x,y+h+.6,-s,PI,0,0,.62,.45,.62,true));put(s,part(box,'#d8bd90',x,y+h+.95,-s,0,0,0,1.25,.3,1.25,true))}else put(s,part(lowS,'#dcc296',x,y+h+.4,-s,s,0,0,.38,.3,.38,true))}
let chunkMeshes=[];
function scenery(){
for(let c=-1;c<=fl(LEN/CH)+1;c++)for(const side of[-1,1]){
 const P=[],C=[],I=[],n=16;for(let i=0;i<=n;i++){const s=c*CH+i*CH/n,t=terr(s);XS.forEach((d,j)=>{const jd=j&&j<9?d+(hash(i+c*n,j+side)-.5)*.5:d,h=j===0?-3.4:bankH(s,side,jd,t);P.push(side*(t.e+jd),h,-s-(i&&i<n?(hash(j,i+c)-.5)*.9:0));
  const g=clamp((noise(s*.12+9,d*.35+side*5)-.42)*4,0,1);const q=t.c1.clone().lerp(t.c2,j===0?1:g);q.offsetHSL(0,0,(hash(s,j)-.5)*.05-(h<-1.4?.1:0));C.push(q.r,q.g,q.b)})}
 const m=XS.length;for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+1,d=a+m,e=d+1;side>0?I.push(a,b,d,b,e,d):I.push(a,d,b,b,d,e)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
 let f=g.toNonIndexed();f.computeVertexNormals();f.setIndex([...Array(f.attributes.position.count).keys()]);put(max(0,c*CH+1),f)}
for(let s=-10;s<LEN+30;s+=2.2)for(const side of[-1,1]){const S=secAt(s).n,r=hash(s,side),r2=hash(side*3,s),t=terr(s),at=d=>[side*(t.e+d),bankH(s,side,d,t)];let x,y;
 if(S==='oasis'){[x,y]=at(1.9+r2*1.3);if(r<.32)palm(s,x,y-.2);else if(r<.65)tuft(s,x,y);else if(r<.8)rock(s,x,y,.5);if(r2<.25){[x,y]=at(8+r*9);palm(s,x,y-.3,1.25)}if(r2>.93){[x,y]=at(7);house(s,x,y-.4,3.6,3,4,'#d99e63')}}
 if(S==='lake'){[x,y]=at(2+r2*2);if(r<.36)palm(s,x,y-.2,1.2);else if(r<.7)tuft(s,x,y);x=side*(6.6+r2*4);if(r>.55)for(let i=0;i<3;i++)put(s,part(cyl,i%2?'#5fae4e':'#4a9a48',x+cos(i*2)*.8,-1.42,-s+sin(i*2)*.8,0,0,0,.6,.05,.6));if(r<.2)tuft(s,x,-1.5,'#93b851');if(r>.9)put(s,part(sph,'#ff8fb0',x,-1.2,-s,0,0,0,.22,.2,.22))}
 if(S==='field'){[x,y]=at(2+r2*3);if(r<.4)palm(s,x,y-.2,1.1);else if(r<.7)tuft(s,x,y);else rock(s,x,y,.6)}
 if(S==='river'){[x,y]=at(2+r2*2);if(r<.3)palm(s,x,y-.2);else if(r<.6)tuft(s,x,y);x=side*(5.9+r2*.6);if(r>.6)tuft(s,x,-1.5,'#93b851')}
 if(S==='canyon'&&r<.4){[x,y]=at(5+r2*6);rock(s,x,y,1.6+r2*1.5,'#b2603c')}
 if(S==='gorge'){if(r<.5){[x,y]=at(1.6+r2);rock(s,x,y,1+r2,'#b2603c')}else if(r<.62){[x,y]=at(3);tuft(s,x,y+.1,'#b7a04a')}}
 if(S==='cliffs'){[x,y]=at(6+r2*3);if(r<.4)rock(s,x,y,1.4+r2,'#b2603c')}
 if(S==='dunes'){[x,y]=at(2.4+r2*3);if(r<.1)palm(s,x,y-.2,.9);else if(r<.28)tuft(s,x,y,'#b3a24b');else if(r<.42)rock(s,x,y,.8,'#cf9556')}
 if(S==='ruins'){[x,y]=at(1.2);if(fl(s/2.2)%3===0)column(s,x,y-.4,r<.45?1.3+r*2:4.6,r<.45);else if(r<.3)put(s,part(box,'#d9bf92',x,y+.2,-s,r,r2*3,0,1.1,.7,.8,true));if(r2<.14){[x,y]=at(9);palm(s,x,y-.3,1.2)}}
}
for(let zi=0;zi<SEC.length;zi++){const z0=SEC[zi].s,z1=SEC[zi+1]?.s??LEN+30,th=SEC[zi].n;
if(th==='town'){for(let s=z0+2;s<z1-2;s+=5.6){const h=5+hash(s)*4;house(s,-5.4-hash(s,2)*.8,-2.4,4,h+2,5.4,['#d08f58','#dfa56c','#c78350'][fl(hash(s,5)*3)]);if(hash(s,9)<.45)palm(s+2.7,-9,-1,1.9);for(let i=0;i<2;i++)put(s,part(box,['#c8433a','#2f8f94','#f0c04c'][fl(hash(s,i)*3)],-3.1,2.2+i*1.4+hash(s,4),-s+(i-.5)*2.2,0,0,0,.06,.9,1.2,true))}
for(let i=0;i<4;i++)palm(z0+18+i*28,-11,0,2.3)}
if(th==='tower'){for(let q=-10;q<LEN+16;q+=8)for(let k=0;k<6;k++){put(q,part(box,['#cf9259','#d8a066','#c4854e'][fl(hash(q,k)*3)],-4.6,k*8+1,-q,0,0,0,3.4,8.1,8.1,true));put(q,part(box,'#efcf9c',-3,k*8+5,-q,0,0,0,.5,.35,8.1,true));if(hash(k,q)<.6)put(q,part(box,'#5b3a24',-2.88,k*8+2,-q+hash(q,k)*3-1.5,0,0,0,.08,1.5,.9,true));if(hash(k+3,q)<.25)put(q,part(box,'#49b9c4',-2.84,k*8-1,-q+2.6,0,0,0,.1,8,.7,true))}}
if(th==='gorge'){for(const x of[-5.4,5.4]){put(z0+1,part(box,'#a95d3b',x,2.4,-z0-1,0,0,0,3,9,2,true));put(z1-5,part(box,'#c98650',x,2.4,-z1+4,0,0,0,3,9,2.2,true))}put(z1-5,part(box,'#e0b277',0,7.4,-z1+4,0,0,0,14,1.4,2.6,true))}
const arch=(s,y,w=4.4)=>{for(const x of[-w,w])put(s,part(box,'#e2cc9f',x,y+2.6,-s,0,0,0,1.6,6,1.8,true));put(s,part(box,'#efdcb4',0,y+6,-s,0,0,0,w*2+2.2,1.1,2.2,true));put(s,part(box,'#2f9a98',0,y+6,-s+1.12,0,0,0,7,.5,.06,true));put(s,part(cone4,'#e2cc9f',0,y+7.2,-s,0,PI/4,0,3.4,1.4,1.2,true))};
if((th==='ruins'&&zi)||th==='arena')arch(z0+3,0);if(zi===SEC.length-1&&GOAL.c&&th!=='tower'&&(th!=='dunes'||!G.lv))arch(GOAL.s-15,GOAL.y-.7);
if(th==='street')for(let s=max(-8,z0);s<z1;s+=6.4)for(const k of[-1,1]){const h=4.4+hash(s,k)*3;house(s,k*(6.6+hash(s,2)*.5),-.8,4.2,h,6,['#d99e63','#e0ab72','#cb8a55','#d4a06f'][fl(hash(s,k+4)*4)]);if(hash(s,k+7)<.45){put(s,part(box,['#c8433a','#2f8f94','#f0c04c'][fl(hash(s,k)*3)],k*4.1,2.7,-s,0,0,k*.35,1.5,.07,2.6,true));for(const q of[-1.1,1.1])put(s,part(cyl,'#7a4d2c',k*3.75,1.2,-s+q,0,0,0,.05,2.5,.05))}if(hash(s,k+11)<.25)palm(s+3.2,k*9.4,0,1.9)}
if(th==='cave')for(let s=max(-8,z0);s<z1;s+=4.6)for(const k of[-1,1]){const c=['#6ff0e4','#c79bff','#ffb86b'][fl(hash(s,k)*3)],b=4+hash(s,k+1)*1.2;for(let i=0;i<4;i++)glow.push(part(cone4,c,k*(b+hash(i,s)*.7),.5+hash(s,i)*1.4+i*.25,-s+(hash(i,k)-.5)*1.5,0,i,k*(.35+hash(i)*.5),.17+hash(i,s)*.14,1+hash(s,i+3)*1.1,.2,true));if(hash(s,k+9)<.5)put(s,part(cone4,'#6b5064',k*(5+hash(s)*2),13,-s,PI,0,0,1.6,7,1.6,true))}
if(th==='arena'){const c=(z0+LEN)/2+2;for(let i=0;i<14;i++){const a=i/14*2*PI,x=cos(a)*11.5;if(abs(x)>5||sin(a)>0)column(c+sin(a)*20,x,-.6,i%3===1?2+hash(i)*2:6,i%3===1)}}}
if(glow.length){const m=new T.Mesh(merge(glow),glowMat);m.frustumCulled=false;W.add(m)}
chunkMeshes=chunks.map((l,i)=>{if(!l)return null;const m=new T.Mesh(merge(l),worldMat);m.receiveShadow=true;m.castShadow=true;m.frustumCulled=false;m.userData.z=-(i+.5)*CH;W.add(m);return m});

}

/* sky, sun, far dunes */
const sky=new T.Mesh(new T.SphereGeometry(380,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uh:{value:new T.Color()},um:{value:new T.Color()},ut:{value:new T.Color()},us:{value:new T.Color()},st:{value:0}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform vec3 uh,um,ut,us;uniform float st;float hs(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(uh,um,smoothstep(-.02,.26,h));c=mix(c,ut,smoothstep(.2,.8,h));
 vec3 L=normalize(vec3(.45,.34,-.8));float a=max(dot(d,L),0.);c+=us*(smoothstep(.9965,.9975,a)*.8+(pow(a,180.)*.5+pow(a,24.)*.3+pow(a,5.)*.12)*(1.-st*.6));
 vec2 g=vec2(atan(d.x,d.z)*60.,h*70.);float k=hs(floor(g));c+=st*smoothstep(.985,1.,k)*smoothstep(.45,.1,length(fract(g)-.5))*smoothstep(.05,.3,h);
 vec2 cq=d.xz/(h+.22)*1.5;float w=0.,am=.5;for(int i=0;i<4;i++){vec2 ip=floor(cq),fp=fract(cq);fp=fp*fp*(3.-2.*fp);w+=am*mix(mix(hs(ip),hs(ip+vec2(1.,0.)),fp.x),mix(hs(ip+vec2(0.,1.)),hs(ip+vec2(1.,1.)),fp.x),fp.y);cq=cq*2.03+7.1;am*=.5;}float cl=smoothstep(.5,.78,w)*smoothstep(.04,.22,h);c=mix(c,mix(mix(uh,um,.25),mix(uh,vec3(1.),.75),smoothstep(.52,.86,w)),cl*.8*(1.-st*.8));gl_FragColor=linearToOutputTexel(vec4(c,1.));}`}));sky.renderOrder=-2;scene.add(sky);
let ridgeM;const ridge=(()=>{const P=[],C=[],I=[],n=96;[[250,26,'#f0b67c'],[215,17,'#e79f62']].forEach(([r,h,c],k)=>{const b=P.length/3;_c.set(c);for(let i=0;i<=n;i++){const a=i/n*2*PI,y=-14+h*(.45+.55*noise(cos(a)*3+9+k*7,sin(a)*3+9))+(noise(i*.5,k)*3);P.push(cos(a)*r,y,sin(a)*r,cos(a)*r,-60,sin(a)*r);for(let q=0;q<2;q++)C.push(_c.r,_c.g,_c.b);if(i<n)I.push(b+i*2,b+i*2+1,b+i*2+2,b+i*2+1,b+i*2+3,b+i*2+2)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}));ridgeM=m.material;m.material.defines={FLAT_WORLD:1};m.renderOrder=-1;m.frustumCulled=false;scene.add(m);return m})();
const waterU={t:{value:0},sky:{value:new T.Color()},sun:{value:new T.Color()}};
const waterMat=new T.MeshLambertMaterial({color:0x2fb3b5});waterMat.onBeforeCompile=s=>{s.uniforms.uT=waterU.t;s.uniforms.uSky=waterU.sky;s.uniforms.uSunC=waterU.sun;s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='uniform float uT;uniform vec3 uSky,uSunC;varying vec3 vWP;\n'+s.fragmentShader.replace('#include <color_fragment>',`vec2 q=vWP.xz;float a=sin(q.x*1.1+uT+sin(q.y*.8+uT*.7)*1.5),b=sin(q.y*1.5-uT*1.2+sin(q.x*1.2)*1.3);float f=smoothstep(.72,.95,a*b);diffuseColor.rgb=mix(mix(vec3(.015,.3,.4),vec3(.05,.55,.56),a*.5+.5),vec3(.72,.95,.9),f*.85);`).replace('#include <opaque_fragment>',`vec3 vd=normalize(cameraPosition-vWP);vec3 wn=normalize(vec3(cos(vWP.x*1.7+uT*1.3)*.13+cos(vWP.z*3.1-uT*2.)*.08,1.,sin(vWP.z*1.9+uT)*.13+sin(vWP.x*2.7+uT*1.6)*.08));float fr=pow(1.-max(dot(vd,wn),0.),3.5);outgoingLight=mix(outgoingLight,uSky,clamp(fr*.8,0.,.72));float gl2=pow(max(dot(reflect(-vd,wn),normalize(vec3(.45,.4,-.8))),0.),70.);outgoingLight+=uSunC*gl2*.9;
#include <opaque_fragment>`)};
const water=new T.Mesh(new T.PlaneGeometry(90,170,18,60).rotateX(-PI/2),waterMat);water.position.y=-1.5;water.receiveShadow=true;water.frustumCulled=false;scene.add(water);

/* ---------- pooled props ---------- */
function inst(geo,n,mat=charMat,sh=true){const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=sh;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;scene.add(m);return m}
const JP=[[0,0],[.24,0],[.4,.2],[.44,.42],[.36,.64],[.2,.74],[.2,.8],[.27,.88],[.2,.9],[0,.84]].map(a=>new T.Vector2(...a)),lathe=new T.LatheGeometry(JP,12);
const band=(c,y,r,h=.08)=>part(cyl,c,0,y,0,0,0,0,r,h,r);
const JG={n:[part(lathe,'#cf6f3a'),band('#f4d9a0',.42,.45),band('#2f8f94',.56,.415,.06)],
 b:[part(lathe,'#e8b13c'),band('#c8433a',.24,.43),band('#c8433a',.44,.452),band('#c8433a',.62,.39),band('#fff1cf',.88,.29,.05)],
 t:[part(lathe,'#b3201e'),band('#2b1a16',.42,.455,.16),part(cyl,'#f0dba8',0,1,0,0,0,.3,.035,.28,.035),part(sph,'#ffb52e',-.05,1.15,0,0,0,0,.08)],
 q:[part(lathe,'#2f9a98'),band('#ffe08a',.42,.455,.1),part(sph,'#ffe08a',0,.95,0,0,0,0,.13)],
 s:[part(lathe,'#2c5fae'),band('#ffffff',.42,.455,.2),part(sph,'#7fd4ff',0,.98,0,0,0,0,.17),part(sph,'#123',0,.98,.12,0,0,0,.07)],
 g:[part(lathe,'#ffd34a'),band('#fff6cf',.42,.455,.1),band('#e09a1a',.24,.43),part(sph,'#fff6cf',0,.95,0,0,0,0,.12)],
 i:[part(box,'#8d8478',0,.45,0,0,0,0,.88,.9,.88,true),part(box,'#6d655c',0,.45,0,0,0,0,.92,.16,.92,true)],
 c:[part(lathe,'#fff0cf'),band('#c8433a',.42,.455,.14),band('#1f7a4d',.6,.4,.1),band('#1b1b1b',.25,.43,.08)]};
const JM={};for(const k in JG){JM[k]=inst(merge(JG[k]),150);JM[k].receiveShadow=true}
const DM=inst(merge([part(capL,'#8f3f17',0,0,0,0,0,.35,.13),part(capL,'#d98a3d',-.05,.05,.03,0,0,.35,.07),part(cyl,'#6aa03e',-.13,.27,0,0,0,.35,.05,.09,.05)]),90,charMat,false);
const PM=inst(merge([part(lowS,'#ffffff',0,0,0,0,0,0,1,1,1,true)]),200,new T.MeshLambertMaterial({}),false);PM.setColorAt(0,new T.Color(1,1,1));
const parts=[];const burst=(x,y,z,c,n=10,sp=5,sz=.14,life=.7,g=14)=>{for(let i=0;i<n&&parts.length<200;i++){const a=rnd()*2*PI,u=rnd();parts.push({x,y,z,vx:cos(a)*sp*u,vy:sp*(.3+rnd()*.8),vz:sin(a)*sp*u,c:Array.isArray(c)?c[fl(rnd()*c.length)]:c,sz:sz*(.6+rnd()*.8),life,t:life,g,r:rnd()*6})}};
const SPM=inst(merge([-.75,-.25,.25,.75].flatMap(x=>[-.4,0,.4].map(z=>part(cone4,'#8b8f95',x,.4,z,0,.6,0,.13,.8,.13,true)))),60);
const FG={
 scorp:[part(sph,'#7c2f2a',0,.32,0,0,0,0,.42,.24,.55),part(sph,'#993d33',0,.36,.42,0,0,0,.3,.2,.26),...[0,1,2,3].map(i=>part(sph,i>2?'#ffb52e':'#8c362f',0,.5+i*.24,-.5+(i>1?(i-1)*.17:-.08*i),0,0,0,.17-.02*i)),...[-1,1].flatMap(k=>[part(caps,'#7c2f2a',k*.46,.3,.62,PI/2,0,k*.5,.08),part(sph,'#b34b3c',k*.56,.32,.88,0,0,0,.17,.12,.24),part(sph,'#fff',k*.13,.54,.6,0,0,0,.1),part(sph,'#111',k*.13,.55,.68,0,0,0,.055),...[0,1,2].map(i=>part(caps,'#5f221f',k*.5,.18,-.25+i*.25,0,0,k*.9,.05))])],
 hog:[part(sph,'#6b4a35',0,.44,-.05,0,0,0,.48,.42,.56),part(sph,'#e9c79c',0,.36,.42,0,0,0,.28,.25,.3),part(sph,'#1a1210',0,.38,.73,0,0,0,.075),...[-1,1].flatMap(k=>[part(sph,'#fff',k*.13,.5,.62,0,0,0,.085),part(sph,'#111',k*.13,.5,.69,0,0,0,.045),part(sph,'#4d3324',k*.24,.08,.2,0,0,0,.12)]),...[...Array(26)].map((_,i)=>{const a=(i%7)/7*PI-PI/2+(i>12?.2:0),b=-1.2+fl(i/7)*.62;const x=sin(a)*cos(b*.8),y=cos(a),z=sin(b)*1.05;return part(cone4,i%2?'#f1dfbd':'#3c281d',x*.5,.44+y*.42*cos(b*.7),z*.52-.08,b*.8,0,-a,.075,.42,.075,true)})],
 bird:[part(sph,'#3b3340',0,0,0,.2,0,0,.34,.3,.5),part(sph,'#e7dccb',0,.1,.42,0,0,0,.2),part(sph,'#d86a4a',0,.3,.6,0,0,0,.17),part(cone,'#ffc247',0,.24,.82,PI/2,0,0,.08,.26,.08),...[-1,1].flatMap(k=>[part(sph,'#fff',k*.09,.36,.7,0,0,0,.06),part(sph,'#111',k*.09,.36,.75,0,0,0,.032)]),part(box,'#2a2430',0,0,-.55,0,0,0,.36,.05,.4)]};
const FGm={};for(const k in FG)FGm[k]=merge(FG[k]);const wingG=merge([part(box,'#4b4152',.5,0,0,0,0,0,1,.06,.5),part(box,'#2a2430',1.1,0,-.06,0,0,0,.4,.05,.4)]);
charMat.side=T.DoubleSide;
// goal: the stolen drop
const dropG=new T.LatheGeometry([[0,-.7],[.42,-.55],[.58,-.2],[.45,.2],[.2,.62],[0,1]].map(a=>new T.Vector2(...a)),20);
const mkDrop=(c,f)=>{const g=new T.Group(),m=new T.Mesh(dropG,new T.MeshLambertMaterial({color:c,emissive:new T.Color(c).multiplyScalar(.45),transparent:true,opacity:.93}));g.add(m);g.m=m;if(f){const e=M([...[-1,1].flatMap(k=>[part(sph,'#fff',k*.2,-.05,-.47,0,0,0,.13,.17,.08),part(sph,'#0c2233',k*.19,-.05,-.535,0,0,0,.07,.11,.04),part(sph,'#fff',k*.17,0,-.57,0,0,0,.028),part(sph,'#ff9aa8',k*.34,-.24,-.42,0,0,0,.075,.045,.04)]),part(sph,'#0c2233',0,-.25,-.53,0,0,0,.07,.04,.03)]);g.add(e)}return g};
const drop=mkDrop('#4fd6f0',1);{const r=new T.Mesh(new T.TorusGeometry(1.05,.05,8,40),new T.MeshBasicMaterial({color:0xfff3c4}));r.rotation.x=PI/2;drop.add(r);scene.add(drop)}
const ped=M([part(cyl,'#e2cc9f',0,.25,0,0,0,0,1.3,.5,1.3),part(cyl,'#2f9a98',0,.52,0,0,0,0,1,.06,1)]);scene.add(ped);
const vase=new T.Mesh(merge([part(lathe,'#e8b13c',0,0,0,0,0,0,1.7),part(cyl,'#2f9a98',0,.72,0,0,0,0,.77,.16,.77),part(cyl,'#4fd6f0',0,1.5,0,0,0,0,.36,.06,.36)]),charMat);vase.castShadow=true;scene.add(vase);
const pals=[mkDrop('#4fd6f0',1),mkDrop('#7fe3a0',1),mkDrop('#5fa8ff',1)];pals.forEach((p,i)=>{p.scale.setScalar(i?.3:.42);scene.add(p)});
// flood wave
const wave=new T.Group();{const g=new T.PlaneGeometry(15,9,26,14);const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3));wave.m=new T.Mesh(g,m);wave.b=g.attributes.position.array.slice();wave.add(wave.m);wave.visible=false;wave.m.frustumCulled=false;scene.add(wave)}

/* ---------- hero: Sahm the fennec ---------- */
const FUR='#eeb468',CR='#fff0d2',DK='#5a3421';
const hero=new T.Group(),H={};{const add=(n,l,x,y,z,p)=>{const m=M(l);m.position.set(x,y,z);p.add(m);return H[n]=m};
 const body=H.body=new T.Group();hero.add(body);
 add('torso',[part(sph,FUR,0,0,0,0,0,0,.3,.36,.26),part(sph,CR,0,-.03,-.09,0,0,0,.22,.28,.2),part(tor,'#d23b34',0,.27,0,PI/2,0,0,.21,.21,.3),part(box,'#d23b34',.14,.1,.25,.35,0,.2,.13,.42,.04),part(box,'#a92a28',.0,.12,.27,.45,0,-.15,.12,.36,.04)],0,.62,0,body);
 const hd=H.head=new T.Group();hd.position.set(0,1.02,0);body.add(hd);
 hd.add(M([part(sph,FUR,0,.16,0,0,0,0,.37,.33,.34),part(sph,CR,-.19,.07,-.16,0,0,0,.2,.17,.2),part(sph,CR,.19,.07,-.16,0,0,0,.2,.17,.2),part(sph,CR,0,.06,-.34,0,0,0,.14,.11,.2),part(sph,'#20140f',0,.12,-.53,0,0,0,.065,.05,.05),part(sph,'#8c2f2a',0,-.02,-.38,0,0,0,.07,.035,.08),
  ...[-1,1].flatMap(k=>[part(sph,'#fff',k*.145,.25,-.26,0,k*-.25,0,.105,.13,.08),part(sph,'#2b7f58',k*.125,.25,-.325,0,0,0,.062,.085,.04),part(sph,'#0c0a0a',k*.12,.25,-.35,0,0,0,.038,.058,.03),part(sph,'#fff',k*.105,.285,-.372,0,0,0,.017),part(box,DK,k*.15,.41,-.27,.2,0,k*-.28,.15,.035,.05)]),part(cone,FUR,0,.5,-.05,-.5,0,0,.09,.24,.09)]));
 for(const k of[-1,1]){const e=M([part(cone,FUR,0,.36,0,0,0,0,.2,.78,.09),part(cone,'#f4a48e',0,.31,-.045,0,0,0,.125,.58,.06),part(cone,DK,0,.68,0,0,0,0,.055,.18,.05)]);e.position.set(k*.23,.36,.02);e.rotation.z=-k*.42;hd.add(e);H[k<0?'eL':'eR']=e;
  const a=M([part(caps,FUR,0,-.15,0,0,0,0,.075,.1,.075),part(sph,DK,0,-.33,0,0,0,0,.105,.1,.115)]);a.position.set(k*.3,.8,0);body.add(a);H[k<0?'aL':'aR']=a;
  const l=M([part(caps,FUR,0,-.13,0,0,0,0,.09,.08,.09),part(sph,DK,0,-.3,-.07,0,0,0,.115,.085,.2)]);l.position.set(k*.15,.38,0);hero.add(l);H[k<0?'lL':'lR']=l}
 const t=M([part(caps,FUR,0,0,.22,PI/2,0,0,.11,.13,.11),part(sph,FUR,0,.04,.52,0,0,0,.18,.18,.3),part(sph,CR,0,.07,.78,0,0,0,.12,.12,.17)]);t.position.set(0,.5,.2);body.add(t);H.tail=t}
hero.scale.setScalar(1.06);scene.add(hero);
const HATS={shash:M([part(sph,'#b3201e',0,.5,-.03,0,0,0,.25,.2,.25),part(cyl,'#8f1715',0,.45,-.03,0,0,0,.26,.09,.26),part(caps,'#1b1a3a',.1,.62,.12,.6,0,-.5,.025,.1,.025)]),turb:M([part(tor,'#fff1cf',0,.43,-.02,PI/2,0,0,.27,.27,.42),part(tor,'#e8d3a0',0,.52,-.02,PI/2+.2,0,0,.2,.2,.36),part(sph,'#fff1cf',0,.56,-.02,0,0,0,.17,.12,.17),part(sph,'#2f9a98',0,.47,-.33,0,0,0,.06)]),crown:M([part(cyl,'#ffd05c',0,.5,-.03,0,0,0,.24,.14,.24),...[0,1,2,3,4].map(i=>part(cone4,'#ffd05c',cos(i*1.257)*.2,.64,-.03+sin(i*1.257)*.2,0,0,0,.07,.2,.07,true)),part(sph,'#e2483d',0,.5,-.27,0,0,0,.05)])};
for(const k in HATS)H.head.add(HATS[k]);const SCF=(()=>{const a=H.torso.geometry.attributes.color,o=[];for(const[h,d]of[['#d23b34',1],['#a92a28',.78]]){_c.set(h);for(let i=0;i<a.count;i++)if(abs(a.getX(i)-_c.r)<.002&&abs(a.getY(i)-_c.g)<.002&&abs(a.getZ(i)-_c.b)<.002)o.push([i,d])}return{a,o}})();
const dress=()=>{for(const k in HATS)HATS[k].visible=save.eq.hat===k;_c.set(SHOP.scarf[1].find(i=>i[0]===save.eq.scarf)[3]);for(const[i,d]of SCF.o)SCF.a.setXYZ(i,_c.r*d,_c.g*d,_c.b*d);SCF.a.needsUpdate=true};
const swirl=new T.Mesh(new T.CylinderGeometry(1.05,.7,1.15,24,1,true),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},a:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t,a;void main(){float s=fract(v.x*3.+v.y*.7-t*3.);float k=smoothstep(.45,1.,s)*sin(v.y*3.14);gl_FragColor=vec4(vec3(1.,.78,.42)*k*a,k*a);}'}));scene.add(swirl);
const amulet=M([part(sph,'#2c6fd0',0,0,0,0,0,0,.2,.2,.08),part(sph,'#fff',0,0,-.05,0,0,0,.13,.13,.06),part(sph,'#123',0,0,-.1,0,0,0,.06,.06,.04),part(tor,'#ffd76b',0,0,0,0,0,0,.2,.2,.1)]);scene.add(amulet);
const blob=new T.Mesh(new T.CircleGeometry(.42,20).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x4a2412,transparent:true,opacity:.42,depthWrite:false}));scene.add(blob);
const boom=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:0xffc04a,transparent:true}));boom.visible=false;scene.add(boom);
// Mahri camel
const mahri=new T.Group(),MH={};{const c='#f0dcb8',d='#d9bd8c';const b=MH.b=new T.Group();mahri.add(b);b.add(M([part(sph,c,0,1.75,0,0,0,0,.5,.5,.98),part(sph,c,0,2.2,.05,0,0,0,.34,.42,.42),part(box,'#b72f35',0,2.18,.05,0,0,0,.95,.1,.85),part(box,'#2f8f94',.49,1.85,.05,0,0,0,.05,.62,.8),part(box,'#2f8f94',-.49,1.85,.05,0,0,0,.05,.62,.8),part(box,'#ffd76b',.52,1.62,.05,0,0,0,.05,.09,.8),part(box,'#ffd76b',-.52,1.62,.05,0,0,0,.05,.09,.8),part(caps,d,0,1.7,1,.4,0,0,.06,.25,.06)]));
 const n=MH.n=new T.Group();n.position.set(0,1.75,-.8);b.add(n);n.add(M([part(caps,c,0,.45,-.35,-.75,0,0,.18,.5,.2),part(caps,c,0,1.05,-.62,-.1,0,0,.15,.32,.16),part(sph,c,0,1.55,-.8,.2,0,0,.2,.2,.38),part(sph,d,0,1.47,-1.1,0,0,0,.15,.13,.17),...[-1,1].flatMap(k=>[part(sph,'#1b1310',k*.17,1.63,-.85,0,0,0,.05),part(cone,d,k*.16,1.78,-.6,0,0,-k*.6,.06,.2,.05)]),part(tor,'#b72f35',0,1.5,-.95,0,0,0,.17,.17,.12)]));
 for(let i=0;i<4;i++){const l=M([part(caps,c,0,-.4,0,0,0,0,.14,.28,.14),part(caps,d,0,-1.02,0,0,0,0,.09,.3,.09),part(sph,'#b9935e',0,-1.42,-.05,0,0,0,.17,.08,.2)]);l.position.set(i%2?.28:-.28,1.5,i<2?-.6:.62);mahri.add(l);MH['l'+i]=l}scene.add(mahri)}

// Gibli: the storm, and the cloud he used to be
const boss=new T.Group(),B={};{B.r=[...Array(9)].map((_,i)=>{const m=new T.Mesh(merge([part(tor,i%2?'#c98f55':'#a86c40',0,0,0,PI/2,0,0,1,1,1.5),...[0,1,2].map(k=>part(lowS,'#8a5a38',cos(k*2.1+i)*1.05,0,sin(k*2.1+i)*1.05,k,i,0,.16,.12,.16))]),charMat);m.castShadow=true;boss.add(m);return m});
 B.f=new T.Group();boss.add(B.f);B.f.add(M([part(sph,'#c98f55',0,0,0,0,0,0,1.75,1.35,1.4),part(sph,'#5c3826',0,-.55,1.15,0,0,0,.55,.26,.3)]));B.eye=new T.Mesh(merge([-1,1].flatMap(k=>[part(sph,'#fff2b8',k*.62,.18,1.2,0,0,k*.35,.4,.26,.2),part(sph,'#c8301f',k*.55,.16,1.38,0,0,0,.13,.17,.06)])),glowMat);B.f.add(B.eye);B.f.add(M([-1,1].map(k=>part(box,'#5c3826',k*.62,.56,1.3,0,0,k*.42,.95,.17,.2))));
 B.c=new T.Group();scene.add(B.c);B.c.add(M([part(sph,'#ffffff',0,0,0,0,0,0,2.3,1.5,1.5),part(sph,'#f4fbff',-1.9,-.3,0,0,0,0,1.5,1.05,1.2),part(sph,'#f4fbff',1.9,-.3,0,0,0,0,1.5,1.05,1.2),part(sph,'#ffffff',-.9,.8,-.2,0,0,0,1.3,1.1,1.1),part(sph,'#ffffff',1,.7,-.2,0,0,0,1.2,1,1),...[-1,1].flatMap(k=>[part(sph,'#22384a',k*.62,.12,1.45,0,0,0,.16,.23,.08),part(sph,'#fff',k*.58,.2,1.53,0,0,0,.05),part(sph,'#ff9aa8',k*1.05,-.25,1.3,0,0,0,.2,.12,.08)]),part(sph,'#22384a',0,-.25,1.47,0,0,0,.22,.09,.05)]));B.c.visible=false;scene.add(boss);boss.visible=false}
const RK=inst(merge([part(lowS,'#8a5f45',0,0,0,0,0,0,1,1,1,true)]),14),MK=inst(new T.RingGeometry(.72,1,28).rotateX(-PI/2),14,new T.MeshBasicMaterial({color:0xd2261c,transparent:true,opacity:.8,depthWrite:false}),false);
const RG=[0,1,2,3].map(()=>{const m=new T.Mesh(new T.TorusGeometry(1,.035,6,56).rotateX(PI/2),new T.MeshBasicMaterial({color:0xffe2a0}));m.visible=false;m.frustumCulled=false;scene.add(m);return m});
const orb=new T.Mesh(new T.SphereGeometry(.62,20,14),new T.MeshLambertMaterial({color:0x4fd6f0,emissive:0x1b86b8,transparent:true,opacity:.92}));orb.visible=false;scene.add(orb);
const spring=new T.Group();spring.add(M([part(tor,'#e6d3a6',0,.15,0,PI/2,0,0,3,3,1.4),...[-1,0,1].map(k=>part(cyl,'#d2b98a',k*2.2,.5,3,0,0,0,.42,1,.42))]));const pool=new T.Mesh(new T.CircleGeometry(2.9,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x49d3e6}));spring.add(pool);const lamps=[0,1,2].map(i=>{const m=mkDrop(['#4fd6f0','#7fe3a0','#5fa8ff'][i]);m.scale.setScalar(.45);m.position.set((i-1)*2.2,1.45,3);spring.add(m);return m});scene.add(spring);
const RF=inst(merge([part(new T.LatheGeometry([[0,-.35],[.21,-.27],[.29,-.1],[.22,.1],[.1,.31],[0,.5]].map(a=>new T.Vector2(...a)),12),'#ffffff')]),40,new T.MeshBasicMaterial({}),false),RF2=inst(new T.TorusGeometry(1.7,.13,8,32),50,new T.MeshBasicMaterial({color:0xffe08a}),false),PK=inst(merge([part(cyl,'#fff1cf',0,.35,0,0,0,PI/2,.2,1,.2),part(cyl,'#c8433a',0,.35,0,0,0,PI/2,.22,.2,.22)]),10);
const HL=inst(new T.PlaneGeometry(2,2),60,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec2 v;varying vec3 k;void main(){v=uv*2.-1.;k=instanceColor;vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float z2=m.z*m.z;m.y-=z2*.0010;m.x+=z2*.0011*sin(cameraPosition.z*.011);m.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 v;varying vec3 k;void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(k*a*a,a*a);}'}),false);HL.setColorAt(0,new T.Color(1,1,1));HL.renderOrder=3;
const AIR=inst(new T.PlaneGeometry(.2,.13),70,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity:.85}),false);AIR.setColorAt(0,new T.Color(1,1,1));
const FLK=inst(merge([part(box,'#4a3b46',-.32,.06,0,0,0,.3,.7,.04,.2),part(box,'#4a3b46',.32,.06,0,0,0,-.3,.7,.04,.2),part(box,'#4a3b46',0,0,.05,0,0,0,.14,.08,.5)]),9,glowMat,false);
let hn=0;const halo=(x,y,z,r,c)=>{if(hn<60&&abs(z-P.z)<80){HL.setMatrixAt(hn,_m.compose(_p.set(x,y,z),_q.identity(),_s.set(r,r,r)));HL.setColorAt(hn++,_c.set(c))}};
const airDraw=()=>{hn=0;for(const t of tasks){if(t.k==='beacon'&&t.done)halo(t.x,t.y+(t.auto?3.6:2.5),-t.s,(t.auto?5:3.4)+sin(time*13+t.s)*.25,'#c8601c');if(t.k==='song')t.pd.forEach((p,i)=>p.f>.05&&halo(-2.7+i*1.8,t.y+.4,-t.s,2.4*p.f+.6,PC[i]))}
 if(shard.visible)halo(shard.position.x,shard.position.y,shard.position.z,2.2+sin(time*3)*.2,'#5b36b0');if(drop.visible)halo(0,drop.position.y,-GOAL.s,3.2,'#1c6f8c');if(vase.visible)halo(0,GOAL.y+1.4,-GOAL.s,3+sin(time*2)*.2,'#8a5a14');pals.forEach(p=>p.visible&&halo(p.position.x,p.position.y,p.position.z,.95,'#15506a'));if(orb.visible)halo(orb.position.x,orb.position.y,orb.position.z,2.8,'#1a7fae');
 const L=LV[G.lv];if(L.mode==='lamp')halo(P.x+.45,hero.position.y+.75,P.z-.2,2.2+G.mt?.v*.02+sin(time*11)*.1,'#9a5a16');for(const q of refills)if(q.on&&!q.ring)halo(q.x,q.y,q.z,1.2,L.mode==='lamp'?'#8a5c14':'#1c6f8c');HL.count=hn;HL.instanceMatrix.needsUpdate=true;if(hn)HL.instanceColor.needsUpdate=true;
 const env=G.clear?'day':secAt(-P.z).env||L.env,N={day:34,dusk:44,cave:50,night:56,dark:40,storm:70}[env];for(let i=0;i<N;i++){const a=hash(i,1),b=hash(i,2),c=hash(i,3);let x,y,z=P.z+((c*46-P.z*1+time*(env==='storm'?0:.4))%46+46)%46-32,k=1,ry=0,rz=0,col;
  if(env==='storm'){x=((a*34+time*(13+b*6))%34)-17;y=.3+b*7;k=.7+a;col='#f3cf96';rz=.2}else if(env==='day'||env==='dusk'){x=(a-.5)*24+sin(time*.6+i)*1.6;y=.8+b*4+sin(time*1.1+i*2)*.5;if(i%4===0){k=1.5;ry=sin(time*13+i)*1.1;col=['#ffb347','#ff8fb0','#9fe0ff'][i%3]}else{k=.35;ry=time+i;col='#fff3cf'}}else{x=(a-.5)*22+sin(time*.5+i)*1.4;y=.5+b*4.5+sin(time*.8+i)*.6;k=.28+.4*max(0,sin(time*2+i*1.7));col=env==='cave'?['#8ff5ea','#d3b5ff'][i%2]:'#ffe98a'}
  setI(AIR,i,x,y+(camY||0),z,0,ry,rz,k);AIR.setColorAt(i,_c.set(col))}AIR.count=N;AIR.instanceMatrix.needsUpdate=true;AIR.instanceColor.needsUpdate=true;
 const f=env==='day'||env==='dusk';FLK.count=f?9:0;if(f){for(let i=0;i<9;i++){const r=fl((i+1)/2),q=i%2?1:-1;setI(FLK,i,((time*4+20)%130)-65+r*-1.5,24+sin(time*.7+i)*.4+camY,P.z-52+q*r*1.6,0,-PI/2,sin(time*6+i)*.22,1.5)}FLK.instanceMatrix.needsUpdate=true}};
const shard=new T.Mesh(merge([part(cone4,'#d9c4ff',0,.3,0,0,0,0,.26,.6,.26,true),part(cone4,'#9a6bff',0,-.3,0,PI,0,0,.26,.6,.26,true)]),glowMat);scene.add(shard);
const RN=inst(merge([part(box,'#bfeaff',0,0,0,0,0,0,.025,.6,.025)]),260,glowMat,false);

/* ---------- audio ---------- */
let AC,master,musicG,muted=false;try{muted=localStorage.getItem('sahm.mute')==='1'}catch(e){}
function initAudio(){if(AC){AC.resume();return}try{AC=new(window.AudioContext||webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:.8;const cmp=AC.createDynamicsCompressor();master.connect(cmp);cmp.connect(AC.destination);musicG=AC.createGain();musicG.gain.value=.34;musicG.connect(master);nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;nextT=AC.currentTime+.1}catch(e){AC=null}}
let nb,nextT=0,stepN=0;
function tone(f0,f1,d,type='sine',v=.3,t=0,out=master){if(!AC)return;const n=AC.currentTime+t,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(max(20,f1),n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(out);o.start(n);o.stop(n+d+.02)}
function hiss(f,q,d,v=.3,t=0,type='bandpass',out=master,abst){if(!AC)return;const n=abst??AC.currentTime+t,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nb;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(b);b.connect(g);g.connect(out);s.start(n,rnd()*.5);s.stop(n+d+.02)}
const sfx={jump:()=>tone(280,620,.16,'triangle',.28),spin:()=>{hiss(900,1.2,.3,.4);tone(200,520,.25,'sawtooth',.05)},jar:()=>{hiss(1900,1.5,.16,.5);hiss(700,2,.1,.5);tone(520,180,.1,'square',.08)},date:()=>{tone(880,1180,.07,'sine',.13);tone(1320,1320,.08,'sine',.09,.05)},foe:()=>{tone(420,90,.2,'square',.13);hiss(500,1,.12,.35)},boing:()=>tone(180,820,.28,'triangle',.32),die:()=>{[520,440,350,230].forEach((f,i)=>tone(f,f*.9,.2,'triangle',.28,i*.13))},hurt:()=>tone(500,150,.25,'sawtooth',.14),cp:()=>[523,659,784,1046].forEach((f,i)=>tone(f,f,.25,'triangle',.2,i*.09)),boom:()=>{hiss(160,.6,.7,1,0,'lowpass');tone(120,35,.5,'sine',.6)},tick:()=>tone(1100,1100,.06,'square',.12),slam:()=>{hiss(120,.7,.25,.5,0,'lowpass');tone(80,40,.2,'sine',.35)},life:()=>[659,784,988,1318].forEach((f,i)=>tone(f,f,.18,'square',.08,i*.08)),win:()=>[523,659,784,1046,784,1046,1318].forEach((f,i)=>tone(f,f,.4,'triangle',.22,i*.14)),land:()=>hiss(260,1,.07,.18)};
// original tune on a Hijaz scale over a maqsum beat
const _=-1,SC={hijaz:[0,1,4,5,7,8,10,12],bayati:[0,1.5,3,5,7,8,10,12],nahawand:[0,2,3,5,7,8,11,12],rast:[0,2,3.5,5,7,9,10.5,12],kurd:[0,1,3,5,7,8,10,12]};
const MUS={0:{b:118,r:293.7,s:'hijaz',t:[4,_,5,4,3,_,2,_,3,2,1,_,0,_,_,_,0,_,2,3,4,_,4,5,6,5,4,_,3,2,1,2,7,_,7,6,5,_,4,_,5,6,5,4,3,_,_,_,4,3,2,_,3,2,1,_,2,1,0,_,0,_,_,_]},
1:{b:126,r:261.6,s:'rast',t:[0,_,2,_,4,_,4,5,4,3,2,_,4,_,_,_,5,_,5,6,7,_,6,5,4,_,5,4,3,_,2,_,4,4,_,4,5,_,4,3,2,_,3,2,1,_,_,_,0,1,2,3,4,_,2,_,1,2,1,_,0,_,_,_]},
2:{b:100,r:220,s:'nahawand',t:[0,_,_,_,4,_,_,_,3,_,2,_,1,_,_,_,2,_,_,3,4,_,_,_,6,_,5,_,4,_,_,_,7,_,_,_,6,_,5,_,4,_,3,_,2,_,_,_,3,_,2,_,1,_,2,_,0,_,_,_,_,_,_,_]},
3:{b:108,r:246.9,s:'bayati',t:[0,1,2,_,3,_,2,1,0,_,_,_,4,_,3,_,2,3,4,_,4,_,5,4,3,_,2,_,1,_,_,_,7,_,6,_,5,_,4,_,5,4,3,_,2,_,_,_,3,_,2,1,2,_,1,_,0,_,_,_,0,_,_,_]},
4:{b:132,r:220,s:'kurd',t:[0,_,0,1,2,_,1,0,4,_,_,3,2,_,1,_,0,_,0,1,2,_,3,4,5,_,4,_,3,_,_,_,7,_,7,_,6,5,_,4,5,_,5,_,4,3,_,2,3,_,2,1,2,_,1,0,1,_,0,_,0,_,_,_]},
boss:{b:150,r:196,s:'hijaz',t:[0,0,_,0,1,_,0,_,0,0,_,0,2,_,1,_,0,0,_,0,3,_,2,1,2,_,1,_,0,_,_,_,4,4,_,4,5,_,4,_,4,4,_,3,2,_,1,_,2,2,_,1,3,_,2,_,1,2,1,0,0,_,_,_]},
hub:{b:84,r:293.7,s:'rast',t:[0,_,_,_,2,_,_,_,4,_,_,3,2,_,_,_,3,_,_,_,2,_,1,_,0,_,_,_,_,_,_,_,4,_,_,_,5,_,_,_,6,_,5,_,4,_,_,_,3,_,2,_,1,_,2,_,0,_,_,_,_,_,_,_]}};
const songKey=()=>{const L=LV[G.lv];if(G.mode==='title'||G.mode==='map'||G.lv===20)return'hub';return L.mode==='king'||L.mode==='golem'||(L.boss&&B.st&&B.st!=='wait'&&B.st!=='end')?'boss':fl(G.lv/4)};
function pluck(f,t,v){const o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain(),b=AC.createBiquadFilter();o.type='sawtooth';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2.003;b.type='lowpass';b.frequency.setValueAtTime(3200,t);b.frequency.exponentialRampToValueAtTime(500,t+.3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+.42);o.connect(b);o2.connect(b);b.connect(g);g.connect(musicG);o.start(t);o2.start(t);o.stop(t+.45);o2.stop(t+.45)}
function dum(t,v){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(62,t+.13);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(musicG);o.start(t);o.stop(t+.26)}
function music(){if(!AC||AC.state!=='running'||!save.set.mus)return;if(nextT<AC.currentTime)nextT=AC.currentTime+.05;const key=songKey(),m=MUS[key],calm=G.calm>time||key==='hub',fast=(G.chase||G.ride)&&!calm,sp=60/(m.b*(fast?1.22:1))/2;
 while(nextT<AC.currentTime+.15){const b=stepN%8,k=fl(stepN/64)%2,sc=SC[m.s],v=G.mode==='pause'?.35:1;if(!calm){if(b===0||b===4)dum(nextT,.95*v);if(b===1||b===3||b===6)hiss(2300,1.2,.06,.55*v,0,'bandpass',musicG,nextT);if(key==='boss'&&b%2===0)dum(nextT,.45*v);if(fast||stepN%2)hiss(7000,1,.03,.15*v,0,'highpass',musicG,nextT)}else if(b===0)dum(nextT,.3*v);
  const n=m.t[stepN%64];if(n>=0){const f=m.r*2**(sc[n]/12);pluck(f*(k||calm?1:.5),nextT,.34*v);if(k&&b===0)pluck(f*1.5,nextT,.12*v)}if(b===0)pluck(m.r/4*(stepN%32>=24?2**(sc[4]/12)/2*1:1),nextT,.46*v);stepN++;nextT+=sp}}

/* ---------- state ---------- */
const NC={i:1,c:1,b:1};
const G={wl:-1.5,lv:0,mode:'title',lives:5,dates:0,time:0,chase:false,ride:false,cp:0,deaths:0,best:null,shake:0};
let TOTAL=0,save={done:0,lv:{}};const firstOpen=()=>{let i=0;while(i<20&&save.lv[i])i++;return i};
try{const g=k=>JSON.parse(localStorage.getItem(k)||'null'),v3=g('sahm.v3'),v2=g('sahm.v2'),v1=g('sahm.l1');if(v3)save=v3;else{if(v2)for(const k in v2.lv)save.lv[[0,4,9,13,19][k]]=v2.lv[k];else if(v1)save.lv[0]=v1;save.done=firstOpen()}}catch(e){}
if(!save.r4){save.r4=1;if(save.lv[0])save.lv[0]={time:0,jars:0}}for(const[k,v]of Object.entries({mem:{},own:{},eq:{scarf:'red',hat:'none',trail:'none'},set:SET0,wallet:0}))save[k]??=structuredClone(v);
let flags=[],caravan=[];
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,face:0,gr:false,co:0,jb:0,spin:0,sc:0,inv:0,shield:false,dead:0,held:false,on:null,run:0,land:0,air:0};
const In={x:0,y:0,jump:false,jp:false,sp:false,ax:0,ay:0};
let memT=0,camYaw=0,inYaw=0,camY=0,camX=0,latA=null,waveS=0,time=0,hintT=0;
const SPAWN={s:0,x:0,y:0};
const ui=()=>{$('nd').textContent=G.dates;$('nj').textContent=jars.filter(j=>!j.on&&!j.tmp&&!NC[j.k]).length+'/'+TOTAL;$('nl').textContent=G.lives;tasks.length&&taskUI()};
const say=t=>{if(!t){hintT=.01;return}$('hint').textContent=t;$('hint').className=secAt(-P.z).n==='arena'?'on low':'on';hintT=3.6};
const parkMahri=s=>{const r=rides.find(r=>r.b>s);mahri.userData.run=0;mahri.visible=!!r&&!r.boat;boat.visible=!!r&&!!r.boat;if(boat.visible)boat.position.set(0,-1.2,-r.a-8);mahri.rotation.y=0;if(r)mahri.position.set(0,0,-r.a-1.6);mahri.userData.r=r};
function place(s,x,y){G.wl=-1.5;G.fly=false;G.bst=0;G.mt=null;$('mt').hidden=true;P.sk=0;P.dj=false;refills.forEach(q=>q.on=true);for(let i=jars.length;i--;)if(jars[i].tmp)jars.splice(i,1);Object.assign(P,{x,y,z:-s,vx:0,vy:0,vz:0,dead:0,gr:true,inv:1.2,spin:0,on:null,face:0});const S=secAt(s+4);camYaw=S.yaw;inYaw=camYaw;camY=y;camX=x;G.chase=null;G.ride=false;chases.forEach(c=>c.done=false);wave.visible=false;wave.end=0;parkMahri(s);latA=null;if(B.st&&B.st!=='end')Object.assign(B,{st:'wait',t:0,sh:[],ri:[],orb:0});B.sh=[];B.ri=[];MD?.reset(s)}
let mem=null;const SHG=new Set([dropG]);
function load(i){
 G.lv=i;const L=LV[i];scene.remove(W);W.traverse(o=>{if(o.geometry&&!SHG.has(o.geometry))o.geometry.dispose()});W=new T.Group();scene.add(W);
 for(const a of[solids,jars,dates,foes,spikes,cps,hints,movers,rollers,tasks,winds,rides,chases,chunks,glow,parts,refills,slows,picks])a.length=0;MD=null;hintT=.01;near=[];
 SEC=L.sec;L.build();scenery();
 foes.forEach(f=>{f.g=new T.Group();const m=new T.Mesh(FGm[f.k],charMat);m.castShadow=true;f.g.add(m);if(f.k==='bird'){f.w=[1,-1].map(k=>{const w=new T.Mesh(wingG,charMat);w.position.set(k*.25,.08,0);w.scale.x=k;w.castShadow=true;f.g.add(w);return w})}else f.g.scale.setScalar(1.15);W.add(f.g)});
 flags=cps.map(c=>{const g=new T.Group();g.add(M([part(cyl,'#7a4d2c',0,1.5,0,0,0,0,.06,3,.06),part(sph,'#ffd76b',0,3.05,0,0,0,0,.12)]));const f=M([part(box,'#2f9a98',.6,0,0,0,0,0,1.2,.7,.05),part(sph,'#fff1cf',.6,0,0,0,0,0,.2,.2,.06)]);f.position.y=.4;g.add(f);g.position.set(secAt(c.s).n==='town'?-1.1:(secAt(c.s).w-.5),c.y,-c.s);g.f=f;W.add(g);return g});
 {const c=jars.filter(j=>j.k==='n'&&!j.y);if(c.length>2&&i<20)c[fl(rnd()*c.length)].k='g'}
 mem=i<20?{x:MP[i][1],y:MP[i][2]+.75,z:-MP[i][0],on:true}:null;G.mem=false;
 TOTAL=jars.filter(j=>!NC[j.k]).length;
 MD=MODES[L.mode]?Object.create(MODES[L.mode]):null;MD?.init();vase.visible=GOAL.c==='g';drop.visible=!!GOAL.c&&GOAL.c!=='g';ped.visible=!!GOAL.c;ped.position.set(0,GOAL.y,-GOAL.s);if(drop.visible){drop.m.material.color.set(GOAL.c);drop.m.material.emissive.set(GOAL.c).multiplyScalar(.45);ped.position.set(0,GOAL.y,-GOAL.s)}
 caravan=[];if(L.task==='beacon')for(const[x,s,a]of[[-2.6,853,.5],[0,857,0],[2.7,854,-.6]]){const c=mahri.clone();c.visible=true;c.position.set(x,0,-s);c.rotation.y=PI+a;W.add(c);caravan.push(c)}
 pals.forEach((p,k)=>p.visible=k<(L.pals||0));
 Object.assign(B,{st:L.boss?'wait':'',ph:0,t:0,sh:[],ri:[],orb:0});boss.visible=!!L.boss;boss.scale.setScalar(1.35);boss.position.set(0,3.5,-285);B.c.visible=false;spring.visible=!!L.boss;spring.position.set(0,0,-284);G.clear=0;
 for(const k in EC)delete EC[k];Object.assign(EC,mkEnv(L.env));envTick(1);
 $('tk').hidden=!tasks.length;reset()}
const mkEnv=n=>{const e=ENV[n],o={};for(const k in e)o[k]=typeof e[k]==='string'?new T.Color(e[k]):e[k];return o},EO={};for(const n in ENV)EO[n]=mkEnv(n);
function envTick(k){const e=EO[G.clear?'day':secAt(-P.z).env||LV[G.lv].env];for(const q in e)if(e[q].isColor)EC[q].lerp(e[q],k);else EC[q]=lerp(EC[q],e[q],k);
 scene.background.copy(EC.h);scene.fog.color.copy(EC.h);scene.fog.near=EC.n;scene.fog.far=EC.f;hemi.color.copy(EC.hs);hemi.groundColor.copy(EC.hg);hemi.intensity=EC.hi;sun.color.copy(EC.sc);sun.intensity=EC.si;const u=sky.material.uniforms;u.uh.value.copy(EC.h);u.um.value.copy(EC.m);u.ut.value.copy(EC.t);u.us.value.copy(EC.sc);u.st.value=EC.st;waterU.sky.value.copy(EC.m);waterU.sun.value.copy(EC.sc);rimU.value.copy(EC.sc).lerp(EC.m,.35);ridgeM.color.copy(EC.h).multiplyScalar(1+EC.st*.7)}
const taskUI=()=>$('nt').textContent=tasks.filter(t=>t.done).length+'/'+tasks.length;
function reset(){G.lives=[9,5,3][save.set.df]+(perk('life')?2:0);G.got=0;G.stk=0;G.far=0;G.fail=0;if(mem)mem.on=true;G.mem=false;G.dates=G.lv===20?save.wallet:0;G.time=0;G.deaths=0;P.shield=perk('charm');jars.forEach(j=>{j.on=true;j.sv=false;j.fuse=0});foes.forEach(f=>{f.on=true;f.sv=false;f.fly=0});dates.forEach(d=>{d.on=true;d.sv=false;if(d.ox!=null){d.x=d.ox;d.y=d.oy;d.z=d.oz}});tasks.forEach(t=>{t.done=t.sv=false});hints.forEach(h=>h.on=true);cps.forEach(c=>c.hit=false);if(LV[G.lv].boss)Object.assign(B,{st:'wait',ph:0});Object.assign(SPAWN,{s:0,x:0,y:0});place(0,0,0);ui()}
function respawn(){jars.forEach(j=>{if(!j.sv){j.on=true;j.fuse=0}});foes.forEach(f=>{if(!f.sv){f.on=true;f.fly=0}});dates.forEach(d=>{if(!d.sv){d.on=true;if(d.ox!=null){d.x=d.ox;d.y=d.oy;d.z=d.oz}}});tasks.forEach(t=>{if(!t.sv)t.done=false});movers.forEach(m=>{m.sk=0;m.ct=0});place(SPAWN.s,SPAWN.x,SPAWN.y);ui()}
const TX={song:['انفتح الباب! أذنك لا تخطئ','لحن ثانٍ حفظته','الصخور تغني معك','اكتمل النشيد'],valve:['جرت الساقية! عاد الماء إلى الحي','اشرب يا حي! ساقية أخرى تجري','السواقي الثلاث تجري. المدينة تشرب'],cage:['حرّ! اركض إلى أمك','واحد آخر عاد إلى أهله','لا أحد يبقى في الظلام','كلهم أحرار الآن'],beacon:['أول منارة. ضوء في الظلام','منارة أخرى! تراها القافلة','القافلة تتحرك نحو الضوء','صارت الطريق واضحة','اقتربوا! أسمع الأجراس','اشتعلت المنارة الكبرى!']};
function doTask(t){if(t.done)return;t.done=true;t.dt=0;const n=tasks.filter(q=>q.done).length;sfx.cp();sfx.win();G.shake=.2;say((LV[G.lv].tx||TX[t.k])[n-1]||'');const c=t.k==='valve'?['#7fe6ec','#fff']:t.k==='cage'?['#8a8078','#ffd76b','#5b3a24']:['#ff8a2b','#ffd75a'];burst(t.x,t.y+1.6,-t.s,c,30,7,.17,1);ui()}
function die(){if(P.dead||G.mode!=='play')return;buzz(90);P.dead=.001;P.vy=9;P.shield=false;G.deaths++;G.shake=.4;sfx.die();burst(P.x,P.y+.8,P.z,['#fff0d2','#eeb468','#ffd76b'],14,5)}
function hurt(){if(P.inv>0||P.dead)return;if(P.shield){P.shield=false;P.inv=1.8;G.shake=.25;buzz(40);sfx.hurt();burst(P.x,P.y+1,P.z,['#2c6fd0','#fff'],14,5);return}die()}
function addDates(n){G.got=(G.got||0)+n;G.dates+=n;while(G.dates>=100){G.dates-=100;G.lives++;sfx.life()}ui()}
function breakJar(j,by){if(!j.on||j.k==='i')return;if(j.k==='b'){j.sq=.3;return}if(j.k==='t'){if(by==='stomp'){if(!j.fuse){j.fuse=2.4;j.tk=3}return}explode(j);return}
 j.on=false;sfx.jar();const c={n:['#cf6f3a','#a9532a','#f4d9a0'],b:['#e8b13c','#c8433a'],q:['#2f9a98','#ffe08a'],s:['#2c5fae','#fff'],g:['#ffd34a','#fff6cf','#ffb52e'],c:['#fff0cf','#c8433a']}[j.k];burst(j.x,j.y+.45,j.z,c,13,5.5,.15);
 if(j.k==='c'){const i=cps.findIndex(c=>c.s===j.s);cps[i].hit=true;Object.assign(SPAWN,cps[i]);sfx.cp();buzz(20);G.fail=0;if(rnd()<.35&&G.lv>0&&time>bkT){hintT=0;bark('calm')}else say('نقطة حفظ');[jars,foes,dates].forEach(l=>l.forEach(q=>{if(!q.on)q.sv=true}));tasks.forEach(t=>{if(t.done)t.sv=true})}
 else if(j.k==='q'){G.lives++;sfx.life();say('حياة إضافية')}else if(j.k==='s'){P.shield=true;sfx.cp();say('التميمة تحميك من ضربة واحدة')}else{if(j.k==='g'){addDates(25);sfx.life();G.shake=.2;burst(j.x,j.y+.6,j.z,['#ffd34a','#fff','#ff9ab8'],30,8,.16,1.2,8);say('جرة ذهبية! خمس وعشرون تمرة')}else{addDates(2+fl(hash(j.s,j.x)*4));if(++G.stk>9){G.stk=0;bark('good')}}for(let i=0;i<4;i++)parts.length<200&&parts.push({x:j.x,y:j.y+.5,z:j.z,vx:(rnd()-.5)*5,vy:5,vz:(rnd()-.5)*5,c:'#a3491f',sz:.13,life:.6,t:.6,home:1,g:0,r:0})}ui()}
function explode(j){if(!j.on)return;buzz(60);j.on=false;sfx.boom();G.shake=.55;boom.visible=true;boom.t=.35;boom.position.set(j.x,j.y+.5,j.z);burst(j.x,j.y+.6,j.z,['#ffb52e','#ff6b2c','#4a3a34','#fff1cf'],26,9,.24,.8);
 jars.forEach(q=>{if(q.on&&q!==j&&q.k!=='c'&&hypot(q.x-j.x,q.y-j.y,q.z-j.z)<2.6){if(q.k==='t')q.fuse=q.fuse||.12,q.tk=0;else if(q.k!=='s'&&q.k!=='q')breakJar(q);else breakJar(q)}});foes.forEach(f=>{if(f.on&&!f.fly&&hypot(f.x-j.x,f.z-j.z)<2.8)f.fly=.01});if(hypot(P.x-j.x,P.y-j.y,P.z-j.z)<2.5)hurt();ui()}

/* ---------- collision ---------- */
const HR=.34,HH=1.25;let near=[];
const hits=(b,x=P.x,y=P.y,z=P.z)=>abs(x-b.x)<b.hx+HR-.004&&abs(z-b.z)<b.hz+HR-.004&&y<b.y+b.hy-.001&&y+HH>b.y-b.hy+.001;
function gather(){near=[];for(const b of solids)if(abs(b.z-P.z)<b.hz+3.2)near.push(b);for(const j of jars)if(j.on&&abs(j.z-P.z)<3)near.push({x:j.x,y:j.y+.45,z:j.z,hx:.42,hy:.45,hz:.42,j})}
const groundY=(x,z,y)=>{let g=-99;for(const b of near)if(abs(x-b.x)<b.hx+.2&&abs(z-b.z)<b.hz+.2&&b.y+b.hy<=y+.3)g=max(g,b.y+b.hy);return g};

function foesHit(){
 for(const f of foes){if(!f.on||f.fly)continue;const d=hypot(f.x-P.x,f.zz-P.z),dy=P.y-f.yy;if(d<(P.spin>0?1.6:.78)&&dy<1.0&&dy>-1.35){const kick=()=>{f.fly=.01;f.kx=(f.x-P.x)*8;f.kz=P.z>f.zz?11:-11;sfx.foe();burst(f.x,f.yy+.4,f.zz,['#fff1cf','#ffd76b'],8,4);addDates(1)};
   if(P.spin>0)kick();else if(P.vy<-1&&dy>.12&&f.k!=='hog'){kick();P.vy=In.jump?11:8;P.bn=true}else if(P.vy<-1&&dy>.12){hurt();P.vy=8}else hurt();if(P.dead)return}}
}
function grab(){
if(perk('magnet'))for(const d of dates)if(d.on){const h=hypot(d.x-P.x,d.y-P.y-.6,d.z-P.z);if(h<4.2&&h>.1){const k=dtG*13/h;d.ox??=d.x;d.oy??=d.y;d.oz??=d.z;d.x+=(P.x-d.x)*k;d.y+=(P.y+.6-d.y)*k;d.z+=(P.z-d.z)*k}}
 for(const d of dates)if(d.on&&abs(d.z-P.z)<1.3&&abs(d.x-P.x)<1.05&&abs(d.y-P.y-.6)<1.25){d.on=false;sfx.date();addDates(1);if(LV[G.lv].mode==='race')G.bst=min(3.2,(G.bst||0)+.42);burst(d.x,d.y,d.z,'#ffd76b',4,2,.07,.3,3)}
 if(mem&&mem.on&&abs(mem.z-P.z)<1.3&&abs(mem.x-P.x)<1.2&&abs(mem.y-P.y-.6)<1.4){mem.on=false;G.mem=true;sfx.win();buzz([30,40,30]);burst(mem.x,mem.y,mem.z,['#b48cff','#e9dcff','#fff'],30,6,.13,1.3,3);say('ذكرى ضائعة! ستسمعها في نهاية المرحلة')}
 for(const q of refills)if(q.on&&abs(q.z-P.z)<1.2&&(q.ring?hypot(q.x-P.x,q.y-P.y-.9)<2.1:abs(q.x-P.x)<1.2&&abs(q.y-P.y-.6)<1.5)){q.on=false;if(G.mt)G.mt.v=min(100,G.mt.v+(q.ring?17:30));sfx.date();sfx.cp();burst(q.x,q.y,q.z,q.ring?['#ffe08a','#fff']:['#4fd6f0','#fff'],14,5,.12,.6)}}
let dtG=.016,idle=0;
function step(dt){dtG=dt;
 time+=dt;waterU.t.value=time;const s=-P.z,S=secAt(s);
 // moving things
 for(const m of movers){const ox=m.x,oy=m.y,oz=m.z;if(m.crush){const c=(time+m.ph)%3,b=c<1.5?3.3:c<1.72?lerp(3.3,0,((c-1.5)/.22)**2):c<2.2?0:lerp(0,3.3,(c-2.2)/.8);const was=m.y;m.y=b+1.3;if(m.was>.05&&b<=.05&&abs(m.z-P.z)<16)sfx.slam(),abs(m.z-P.z)<8&&(G.shake=max(G.shake,.12)),burst(m.x,.1,m.z+1.1,'#e6cfa0',6,3,.13,.5);m.was=b}
  else if(m.door){const o=tasks[m.ti].done;m.y=damp(m.y,m.base-(o?5.6:0),o?2.6:20,dt)}
  else if(m.crum){m.ct=m.ct||0;if(m.ct>0||P.on===m)m.ct+=dt;const f=m.ct-.55;m.y=f>0?m.base-f*f*16:m.base;m.shk=m.ct>0&&f<0?1:0;if(m.ct>3.2){m.ct=0;m.y=m.base}if(f>0&&P.on===m&&f>.12)P.on=null}
  else{if(m.mx)m.x=m.bx+sin(time*m.sp)*m.mx;if(m.my)m.y=m.base+sin(time*m.sp)*m.my;if(m.sink){m.sk=clamp((m.sk||0)+(P.on===m?dt*.9:-dt*.7),0,2.6);m.y=m.base-max(0,m.sk-.45)}else if(!m.my)m.y=m.base+sin(time*1.6+m.z)*.04}
  m.dx=m.x-ox;m.dy=m.y-oy;m.dz=m.z-oz;m.mesh.position.set(m.x+(m.shk?sin(time*70)*.05:0),m.y,m.z)}
 for(const k of spikes){const c=(time+k.ph)%2.6;k.up=c<1.3?0:c<1.42?(c-1.3)/.12:c<2.3?1:1-(c-2.3)/.3;k.warn=c>.9&&c<1.3}
 for(const q of rollers){const c=((time+q.ph)%q.T)/q.T;q.s=q.b-c*(q.b-q.a);q.z=-q.s;const e=min(1,c*12,(1-c)*12);q.m.position.set(q.x,.62-(1-e)*1.4,q.z);q.m.rotation.x+=dt*(q.b-q.a)/q.T/.6;q.live=e>.6}
 for(const t of tasks)if(t.done)t.dt=(t.dt||0)+dt;
 for(const f of foes){if(!f.on)continue;const o=f.x??f.x0,zz=f.x0===f.x1;if(f.fly){f.fly+=dt;f.x+=f.kx*dt||0;f.g.position.y+=(9-f.fly*22)*dt;f.zz-=(f.kz||9)*dt;f.g.position.x=f.x;f.g.position.z=f.zz;f.g.rotation.x+=dt*14;if(f.fly>.8)f.on=false;continue}
  const a=time*f.sp*DF()/max(1,(f.x1-f.x0)/2)*1.1+f.ph,w=sin(a);f.x=zz?0:lerp(f.x0,f.x1,w*.5+.5);f.zz=-f.s+(zz?w*1.8:0);const dir=cos(a);f.yy=f.y+(f.k==='bird'?1.05+sin(time*2.4+f.ph)*.5:abs(sin(time*9))*.05);
  f.g.position.set(f.x,f.yy,f.zz);f.g.rotation.x=0;f.g.rotation.y=damp(f.g.rotation.y,zz?(dir>0?0:PI):(dir>0?PI/2:-PI/2)*.8,8,dt);if(f.w)f.w.forEach((q,i)=>q.rotation.z=(i?-1:1)*sin(time*11)*.7);f.g.rotation.z=f.k==='bird'?0:sin(time*12)*.05}
 for(const j of jars)if(j.on&&j.fuse){j.fuse-=dt;const k=Math.ceil(j.fuse/.8);if(k<j.tk){j.tk=k;sfx.tick()}if(j.fuse<=0)explode(j)}
 if(G.mode!=='play')return;
 if(P.dead){P.dead+=dt;P.vy-=26*dt;P.y+=P.vy*dt;if(P.dead>.8){G.lives--;if(G.lv===20)G.lives=9;if(G.lives<0){G.lives=0;show('over')}else{const pc=fl(clamp(G.far/LEN,0,1)*100),arn=LV[G.lv].ar;respawn();G.fail=(G.fail||0)+1;if(G.fail>3||!save.set.df){P.shield=true;if(G.fail===4)say('ندى: خذ هذه التميمة، ستحميك')}if(G.fail!==4){if(!arn&&pc>70){say('وصلت إلى '+pc+'٪. بقي القليل!')}else if(G.lives<2)bark('low');else bark('back')}}}return}
 G.time+=dt;G.far=max(G.far||0,s);if(hypot(In.x,In.y)<.1&&!G.ride&&!G.fly){idle+=dt;if(idle>9){idle=-14;bark('idle')}}else idle=0;if(G.lv>15&&rnd()<dt*.012)bark('late');P.inv-=dt;P.sc-=dt;P.spin-=dt;P.jb-=dt;P.co-=dt;P.land-=dt;
 for(const h of hints)if(h.on&&s>h.s&&s<h.s+8){h.on=false;say(h.t)}
 // input relative to camera; the old mapping holds while the stick is held through a camera turn
 const im=min(1,hypot(In.x,In.y)),ia=Math.atan2(In.y,In.x);
 if(im<.2){latA=null;inYaw=S.yaw}else if(latA===null){latA=ia;inYaw=S.yaw}else if(abs(Math.atan2(sin(ia-latA),cos(ia-latA)))>.7){latA=ia;inYaw=S.yaw}else if(inYaw===S.yaw)latA=ia;
 let wx=0,wz=0;if(im>.15){wx=In.x*cos(inYaw)-In.y*sin(inYaw);wz=-In.x*sin(inYaw)-In.y*cos(inYaw);const l=hypot(wx,wz)||1,k=min(1,im*1.15)/l;wx*=k;wz*=k}
 if(S.n==='town'||S.n==='tower'){wx=0;wz=abs(wz)>.25?Math.sign(wz)*min(1,abs(wz)*1.2):0}
 let SP=8.4;for(const q of slows)if(s>q.a&&s<q.b&&P.gr&&P.y<.3){SP=5;P.sk+=dt;if(P.sk>1.25){P.inv=0;die();return}}
 if(G.ride){const v=(mahri.userData.r.v||15)+(G.bst||0);P.vz=damp(P.vz,-v,5,dt);P.vx=damp(P.vx,(im>.15?In.x:0)*9,9,dt);if(s>mahri.userData.r.b){G.ride=false;P.vy=9;P.gr=false;mahri.userData.run=.01;sfx.boing();say(mahri.userData.r.m)}}
 else{const ac=P.gr?13:8;P.vx=damp(P.vx,wx*SP,ac,dt);P.vz=damp(P.vz,wz*SP,ac,dt)}
 if(In.jp&&!G.fly){P.jb=.13;In.jp=false;if(!P.gr&&P.co<=0&&!P.dj&&G.lv>=4&&!G.ride&&P.y-groundY(P.x,P.z,P.y)>.8){P.dj=true;P.vy=11;P.jb=0;P.held=true;P.bn=false;sfx.jump();sfx.spin();burst(P.x,P.y+.1,P.z,['#fff','#bfeaff'],10,3.4,.12,.45,2)}}
 G.sp0=false;if(In.sp){In.sp=false;if(P.sc<=0){P.spin=G.lv>=8?.6:.42;P.sc=G.lv>=8?.72:.62;G.sp0=true;sfx.spin()}}
 if(G.fly){MD.step(dt,s);if(P.dead||G.mode!=='play')return;grab();foesHit();return}
 if(P.jb>0&&(P.gr||P.co>0)){P.vy=G.ride?12.8:11.9;P.gr=false;P.co=0;P.jb=0;P.held=true;P.on=null;sfx.jump();burst(P.x,P.y+.05,P.z,'#f3d9a6',5,2,.1,.35,4)}
 if(!In.jump&&P.held&&P.vy>4.5&&!P.bn)P.vy=damp(P.vy,4.5,24,dt);if(P.vy<=0){P.held=false;P.bn=false}
 gather();
 if(P.on&&P.gr){P.x+=P.on.dx||0;P.y+=P.on.dy||0;P.z+=P.on.dz||0}
 const tryJar=b=>{if(!b.j)return false;if(P.spin>0||G.ride){if(b.j.k==='b'&&!G.ride){b.j.sq=.3;return false}if(b.j.k==='i')return false;breakJar(b.j,'spin');b.hx=-9;return true}return false};
 // x
 P.x+=P.vx*dt;P.x=S.n==='town'||S.n==='tower'?damp(P.x,0,10,dt):clamp(P.x,-S.w+.2,S.w-.2);
 for(const b of near)if(b.hx>0&&hits(b)&&!tryJar(b)){const top=b.y+b.hy;if(top-P.y<.38&&P.vy<=0){P.y=top;continue}P.x=P.x>b.x?b.x+b.hx+HR:b.x-b.hx-HR;P.vx=0}
 // z
 P.z+=P.vz*dt;P.z=min(P.z,11);{const a=LV[G.lv].ar;if(a)P.z=clamp(P.z,-a[1],-a[0])}if(LV[G.lv].boss){P.z=max(P.z,-279.5);if(B.st&&B.st!=='wait')P.z=min(P.z,-257)}
 for(const w of winds)if(s>w.a&&s<w.b){const c=(time%4.4)/4.4,d=fl(time/4.4)%2?1:-1;G.wind=c<.42?d:0;if(c<.42){P.x+=d*w.f*(P.gr?.55:.8)*dt;if(rnd()<dt*60&&parts.length<150)parts.push({x:-d*9,y:.3+rnd()*4,z:P.z-6+rnd()*12,vx:d*22,vy:0,vz:0,c:'#fff0d0',sz:.07+rnd()*.06,life:.9,t:.9,g:0,r:0});if(!w.p){w.p=1;hiss(420,.8,1.5,.4)}}else w.p=0}
 for(const b of near)if(b.hx>0&&hits(b)&&!tryJar(b)){const top=b.y+b.hy;if(top-P.y<.38&&P.vy<=0){P.y=top;continue}P.z=P.z>b.z?b.z+b.hz+HR:b.z-b.hz-HR;if(G.ride){if(P.shield){hurt();P.vy=11;P.y=top;break}P.inv=0;die();return}P.vz=0}
 // y
 const wasG=P.gr,ovy=P.vy;P.vy=max(-24,P.vy-31*dt);P.gl=G.lv>=12&&In.jump&&P.vy<-2.6&&!G.ride&&!P.bn;if(P.gl)P.vy=max(P.vy,-3.4);P.y+=P.vy*dt;P.gr=false;
 for(const b of near)if(b.hx>0&&hits(b)){if(P.vy<=0&&P.y+.55>b.y+b.hy-.2){
   if(b.tk&&!b.tk.done&&P.spin>0)doTask(b.tk);
   if(b.j&&!wasG&&b.j.k!=='i'){P.y=b.y+b.hy;const k=b.j.k;if(k==='b'){P.vy=17.2;P.bn=true;sfx.boing();b.j.sq=.3;b.j.hit=(b.j.hit||0)+1;if(b.j.hit<6)addDates(1)}else{breakJar(b.j,'stomp');P.vy=In.jump?10.5:7.2;P.bn=true}P.air=0;b.hx=-9;continue}
   P.y=b.y+b.hy;P.vy=0;P.gr=true;P.on=b.j?null:b}
  else if(P.vy>0&&P.y+HH-(b.y-b.hy)>.6){}
  else if(P.vy>0&&b.j){breakJar(b.j,'spin');P.vy=-1;b.hx=-9}else if(P.vy>0){P.vy=0;P.y=b.y-b.hy-HH}
  if(b.crush&&hits(b)){P.inv=0;die();return}}
 for(const b of near)if(b.crush&&b.dy<-.01&&hits(b,P.x,P.y+.05)){P.inv=0;die();return}
 if(!P.gr)P.sk=0;if(P.gr){P.co=.1;P.dj=false;if(!wasG&&ovy<-6){P.land=.16;sfx.land();burst(P.x,P.y+.05,P.z,'#f3d9a6',6,2.4,.11,.4,4)}}else if(wasG&&P.vy<=0)P.on=null;
 // spin reach
 if(P.spin>0)for(const b of near)if(b.j&&b.j.on&&hypot(b.x-P.x,b.z-P.z)<(G.lv>=8?1.9:1.45)&&abs(b.j.y-P.y)<1)breakJar(b.j,'spin');
 for(const t of tasks)if(t.k==='song')songStep(t,dt,s);
 for(const t of tasks)if(!t.done&&t.k!=='song'&&(t.auto?(s>t.s-3&&s<t.s+12):P.spin>0&&hypot(t.x-P.x,-t.s-P.z)<2.1&&abs(t.y-P.y)<1.8))doTask(t);
 for(const q of rollers)if(q.live&&abs(q.z-P.z)<.8&&abs(q.x-P.x)<1.3&&P.y<.95){hurt();if(P.dead)return}
 bossStep(dt,s);if(P.dead||G.mode!=='play')return;MD?.step(dt,s);if(P.dead||G.mode!=='play')return;
 // foes
 foesHit();if(P.dead)return;
 for(const k of spikes)if(k.up>.5&&abs(k.x-P.x)<k.w+.1&&abs(-k.s-P.z)<.75&&P.y<k.y+.75&&P.y>k.y-.5){hurt();if(P.dead)return}
 grab();
 // flood chase
 for(const c of chases)if(!G.chase&&!c.done&&s>c.a&&s<c.b-12){G.chase=c;waveS=s-15;wave.visible=true;G.shake=.6;sfx.boom()}
 if(G.chase){waveS+=dt*clamp(6.9+(s-waveS-9)*.22,6.4,9.6)*[.9,1,1.05][save.set.df];if(s>G.chase.b){G.chase.done=true;G.chase=null;sfx.boom();G.shake=.4;wave.end=1;G.calm=time+9;hintT=0;bark('calm')}else if(waveS>s-.9){P.inv=0;die();return}if(rnd()<dt*2)G.shake=max(G.shake,.08)}
 {const r=mahri.userData.r;if(!G.ride&&!mahri.userData.run&&r&&s>r.a&&s<r.a+30){G.ride=true;P.vy=r.boat?9:7;P.gr=false;sfx.boing()}}
 if(P.y<G.wl-.25){sfx.land();burst(P.x,G.wl+.1,P.z,['#d9fbf6','#6fd6d0'],18,6,.16,.8);P.inv=0;P.dead||die();P.vy=5}
 if(s>GOAL.s-1.7&&G.mode==='play')win();
}
const rockAt=(x,z,t=0)=>{const a=LV[G.lv].ar;B.sh.push({x:clamp(x,-10.5,10.5),z:a?clamp(z,-a[1],-a[0]):z,t})},ringAt=(x,z,w=0)=>{if(B.ri.length<4){B.ri.push({r:w?-w:.6,x,z});sfx.slam();buzz(30)}};
function hazStep(dt){
 for(const q of B.sh){const o=q.t;q.t+=dt;if(o<1.05&&q.t>=1.05){sfx.slam();G.shake=max(G.shake,.16);burst(q.x,.3,q.z,['#8a5f45','#d9c39a'],9,5,.2,.6)}if(q.t>.96&&q.t<1.16&&hypot(q.x-P.x,q.z-P.z)<1.25&&P.y<1.8){hurt();if(P.dead)return}}B.sh=B.sh.filter(q=>q.t<1.3);
 for(const q of B.ri){q.r+=dt*(7.5+B.ph);if(abs(hypot(P.x-(q.x||0),P.z-(q.z??-283))-q.r)<.38&&P.y<.5){hurt();if(P.dead)return}}B.ri=B.ri.filter(q=>q.r<32)}
function bossStep(dt,s){
 if(!LV[G.lv].boss||B.st==='end')return;B.t+=dt;const say3=['القبلي: هذا مائي! ابتعد','القبلي: من غير الماء سأتلاشى','القبلي: لا تتركوني أجف من جديد'];
 if(B.st==='wait'){if(s>259){B.st='atk';B.t=-1.6;B.n=0;B.k=0;say(say3[B.ph]);sfx.boom();G.shake=.5}return}
 if(B.ph>1&&B.st==='atk'&&B.t>0){P.z-=dt*2.1*DF();if(rnd()<dt*30&&parts.length<150)parts.push({x:P.x+(rnd()-.5)*8,y:.4+rnd()*2,z:P.z+5,vx:0,vy:0,vz:-16,c:'#fff0d0',sz:.08,life:.8,t:.8,g:0,r:0})}
 if(B.st==='atk'){const N=[5,7,9][B.ph],ev=[1,.82,.68][B.ph];if(B.t>B.n*ev&&B.n<N){B.n++;const lead=.45;B.sh.push({x:clamp(P.x+P.vx*lead*rnd(),-8,8),z:clamp(P.z+P.vz*lead*rnd(),-279,-257),t:0});if(B.ph>1&&B.n%2)B.sh.push({x:clamp(P.x+(rnd()-.5)*8,-8,8),z:clamp(P.z+(rnd()-.5)*8,-279,-257),t:-.2});if(B.ph>0&&B.n%3===0){B.ri.push({r:.5});sfx.slam();G.shake=.2}}
  if(B.n>=N&&B.t>N*ev+1.7){B.st='tired';B.t=0;B.orb=1;B.ox=P.x>0?-3.4:3.4;B.oz=-270;sfx.cp();say('ندى: تعب! اضرب كرة الماء بالدوران')}}
 else if(B.st==='tired'){if(B.orb===1&&P.spin>0&&hypot(B.ox-P.x,B.oz-P.z)<2){B.orb=2;B.ot=0;sfx.boing()}else if(B.orb===1&&B.t>9){B.orb=0;B.st='atk';B.t=-.8;B.n=0}
  if(B.orb===2){B.ot+=dt/.6;if(B.ot>=1){B.orb=0;B.ph++;sfx.boom();sfx.life();G.shake=.6;burst(0,3.6,-283,['#4fd6f0','#fff','#c98f55'],40,9,.24,1);if(B.ph>=3){B.st='end';B.t=0;G.clear=1;B.sh=[];B.ri=[];say('');win();return}B.st='atk';B.t=-2.4;B.n=0;say(say3[B.ph])}}}
 hazStep(dt);}
/* ---------- special ways to play: one object per mode ---------- */
let MD=null;const meter=(l,c)=>{G.mt={v:100,l,c};$('mtl').textContent=l;$('mtb').style.background=c;$('mt').hidden=false};
const goatG=[part(sph,'#f7efe0',0,.62,0,0,0,0,.33,.3,.48),part(sph,'#f7efe0',0,.98,-.48,0,0,0,.19,.19,.26),part(sph,'#e6cdb4',0,.92,-.68,0,0,0,.11,.1,.12),...[-1,1].flatMap(k=>[part(cone,'#8a7458',k*.1,1.25,-.4,.5,0,k*-.2,.05,.3,.05),part(sph,'#1a1210',k*.13,1.03,-.64,0,0,0,.035),part(sph,'#e6cdb4',k*.24,.98,-.42,0,0,k*.5,.13,.05,.07),part(cyl,'#5b4636',k*.17,.2,-.25,0,0,0,.05,.42,.05),part(cyl,'#5b4636',k*.17,.2,.25,0,0,0,.05,.42,.05)]),part(sph,'#f7efe0',0,.8,.48,0,0,0,.08)];
const jackG=[part(sph,'#a98a68',0,.62,0,0,0,0,.27,.3,.42),part(sph,'#a98a68',0,1.05,-.3,0,0,0,.26,.24,.28),part(sph,'#d9c3a0',0,.98,-.56,0,0,0,.12,.1,.2),part(sph,'#18100c',0,1.02,-.75,0,0,0,.05),part(tor,'#6b3fa0',0,1.18,-.26,PI/2-.2,0,0,.24,.24,.5),...[-1,1].flatMap(k=>[part(cone,'#a98a68',k*.17,1.42,-.2,0,0,-k*.25,.09,.3,.06),part(sph,'#ffe27a',k*.11,1.1,-.52,0,0,0,.05),part(sph,'#18100c',k*.11,1.1,-.56,0,0,0,.025),part(caps,'#7d6248',k*.16,.25,-.18,0,0,0,.07,.12,.07),part(caps,'#7d6248',k*.16,.25,.2,0,0,0,.07,.12,.07)]),part(caps,'#7d6248',0,.75,.55,.9,0,0,.1,.18,.1),part(sph,'#cfa24f',.02,1,.12,0,0,0,.26,.24,.2)];
const near2=(x,z,r)=>hypot(x-P.x,z-P.z)<r;
const drainer=(l,c,rate,start,low)=>({init(){},reset(){meter(l,c);G.mt.v=start;this.w=0},step(dt){G.mt.v-=dt*rate*DF();if(G.mt.v<30&&!this.w){this.w=1;say(low);sfx.hurt()}if(G.mt.v>40)this.w=0;if(G.mt.v<=0){P.inv=0;die()}},draw(){}});
const MODES={
carry:{...drainer('الجرة','#4fd6f0',4.4,90,'ندى: الجرة تكاد تفرغ!'),init(){this.g=M([part(lathe,'#cf6f3a',0,0,0,0,0,0,.72),part(cyl,'#4fd6f0',0,.62,0,0,0,0,.17,.03,.17)]);W.add(this.g)},draw(){this.g.position.set(P.x,hero.position.y+1.72+sin(P.run*2)*.03,P.z);this.g.rotation.z=sin(P.run)*.08;this.g.visible=!P.dead}},
lamp:{...drainer('الفانوس','#ffc23d',5,90,'ندى: الفانوس يخفت!'),init(){const m=new T.Mesh(merge([part(sph,'#fff0b0',0,0,0,0,0,0,.13,.17,.13)]),glowMat);this.g=new T.Group();this.g.add(m,M([part(cyl,'#6b4a2c',0,.2,0,0,0,0,.14,.05,.14),part(cyl,'#6b4a2c',0,-.2,0,0,0,0,.15,.05,.15)]));W.add(this.g)},draw(){this.g.position.set(P.x+.45,hero.position.y+.75,P.z-.2);if(G.mode==='play'){const v=clamp(G.mt.v,0,100);scene.fog.near=2+v*.03;scene.fog.far=9+v*.2}}},
song:{init(){},reset(){tasks.forEach(t=>{if(t.k==='song'&&!t.done){t.st='idle';t.i=0}})},step(){},draw(){}},
boat:{init(){},reset(){meter('الخريطة','#ffd05c');G.mt.v=0;picks.forEach(p=>p.on=true)},step(){for(const p of picks)if(p.on&&abs(p.z-P.z)<1.4&&abs(p.x-P.x)<1.4&&P.y<1.2){p.on=false;sfx.cp();burst(p.x,.4,p.z,['#ffd05c','#fff'],12,4);const n=picks.filter(q=>!q.on).length;G.mt.v=n/picks.length*100;say('قطعة من الخريطة: '+n+' من '+picks.length)}},draw(){}},
rise:{init(){},reset(){G.wl=max(-1.5,P.y-7);this.go=0},step(dt,s){if(s>9)this.go=1;if(this.go){G.wl+=dt*DF()*clamp(.62+(P.y-G.wl-6)*.2,.55,2.1);if(P.y-G.wl<2.2&&!this.w){this.w=1;say('ندى: الماء تحت قدميك!')}if(P.y-G.wl>4)this.w=0}},draw(){}},
herd:{init(){this.l=[[14,-7],[17,3],[22,8],[25,-9],[29,1],[19,-2]].map(([s,x])=>{const g=M(goatG);W.add(g);return{x,z:-s,x0:x,z0:-s,vx:0,vz:0,g,ok:false,h:rnd()*6}})},reset(){meter('الشمس','#ff9d3d')},
 step(dt){G.mt.v-=dt/1.2*DF();if(G.mt.v<=0){say('غابت الشمس. حاول من جديد');P.inv=0;die();return}
  for(const q of this.l){const dx=q.x-P.x,dz=q.z-P.z,d=hypot(dx,dz)||1;let tx,tz;if(q.ok){tx=sin(time*.5+q.h)*.6;tz=(-41-q.z)*.5;}else if(d<5){const k=6.9*clamp((5.6-d)/2,0,1);tx=dx/d*k;tz=dz/d*k;if(-q.z>27&&abs(q.x)<8)tx-=q.x*.55}else{tx=sin(time*.4+q.h)*.9;tz=cos(time*.33+q.h)*.9}
   if(abs(q.x)>10.6)tx-=Math.sign(q.x)*4;if(!q.ok&&-q.z<1)tz-=4;q.vx=damp(q.vx,tx,6,dt);q.vz=damp(q.vz,tz,6,dt);q.x=clamp(q.x+q.vx*dt,-11.2,11.2);let nz=q.z+q.vz*dt;if(!q.ok&&-nz>35&&abs(q.x)>3.2){nz=-35;q.x-=Math.sign(q.x)*dt*2.5}q.z=min(nz,1);
   if(!q.ok&&-q.z>37){q.ok=true;sfx.cp();burst(q.x,1,q.z,['#ffd76b','#fff'],12,4);const n=this.l.filter(g=>g.ok).length;say(n<6?'دخل الحظيرة '+n+' من 6':'اكتمل القطيع!');if(n===6){win();return}}}},
 draw(dt){for(const q of this.l){const v=hypot(q.vx,q.vz);q.h2=(q.h2||0)+v*dt*2.4;q.g.position.set(q.x,abs(sin(q.h2))*.16*min(1,v/2),q.z);if(v>.3)q.g.rotation.y=Math.atan2(-q.vx,-q.vz)}}},
king:{init(){this.g=new T.Group();const m=new T.Mesh(FGm.scorp,charMat);m.castShadow=true;m.scale.setScalar(3.4);this.g.add(m,M([part(cone4,'#ffd05c',0,2.3,1.35,0,0,0,.75,.9,.75,true),part(cyl,'#ffd05c',0,1.9,1.35,0,0,0,.75,.25,.75)]));W.add(this.g);this.mk=new T.Mesh(new T.RingGeometry(2.5,2.9,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xd2261c,transparent:true,opacity:.8}));W.add(this.mk);this.hp=3},reset(){meter('ملك العقارب','#e2483d');G.mt.v=(this.hp=LV[G.lv].hp??3)/3*100;this.x=0;this.z=-30;this.st='aim';this.t=-1.4;this.a=0;this.n=0;this.up=0;this.dug=0;LV[G.lv].hp=undefined},
 step(dt){hazStep(dt);if(P.dead)return;this.t+=dt;const sp=(15+(3-this.hp)*3)*DF(),need=4-this.hp;
  if(this.st==='dig'){this.up=-min(1,this.t*3)*3.4;const d=hypot(P.x-this.x,P.z-this.z)||1,v=min(d,7.4*DF()*dt);if(this.t<1.7){this.x+=(P.x-this.x)/d*v;this.z+=(P.z-this.z)/d*v;if(rnd()<dt*50)burst(this.x+(rnd()-.5)*2,.1,this.z+(rnd()-.5)*2,['#e6cfa0','#c98f55'],2,3.4,.2,.5)}else if(this.t>2.15){this.up=0;this.st='aim';this.t=-.3;G.shake=.6;buzz(70);sfx.boom();burst(this.x,.5,this.z,['#e6cfa0','#c98f55','#fff1cf'],34,10,.26,.9);ringAt(this.x,this.z);if(near2(this.x,this.z,2.9)&&P.y<3){LV[G.lv].hp=this.hp;hurt();if(!P.dead)LV[G.lv].hp=undefined}}return}const ang=Math.atan2(-(P.x-this.x),-(P.z-this.z));
  if(this.st==='aim'){this.a+=Math.atan2(sin(ang-this.a),cos(ang-this.a))*(1-Math.exp(-7*dt));if(this.t>.95&&this.hp<3&&!this.dug){this.dug=1;this.st='dig';this.t=0;sfx.slam();say('غاص تحت الرمل! لا تقف')}else if(this.t>.95){this.dug=0;this.st='run';this.t=0;this.n++;sfx.slam()}}
  else if(this.st==='run'){this.x-=sin(this.a)*sp*dt;this.z-=cos(this.a)*sp*dt;if(rnd()<dt*40)burst(this.x,.2,this.z,'#e6cfa0',2,3,.2,.5);let hit=0;for(const b of solids)if(b.pil&&hypot(b.x-this.x,b.z-this.z)<2.1)hit=2;if(abs(this.x)>9.6||this.z>1||this.z<-42)hit=hit||1;if(hit){this.x=clamp(this.x,-9.6,9.6);this.z=clamp(this.z,-42,1);G.shake=.5;sfx.boom();burst(this.x-sin(this.a)*1.5,1,this.z-cos(this.a)*1.5,['#d8bd90','#efdcb4'],16,6,.24,.7);if(hit===2){this.k=(this.k||0)+1;addDates(2)}if(this.k>=need){this.st='daze';this.t=0;this.k=0;say('دائخ! اضربه الآن')}else{this.st='aim';this.t=.15;if(hit===2&&this.hp<3)ringAt(this.x,this.z,3.4);if(hit===2)say('تشققت درعه! '+this.k+' من '+need)}}}
  else if(this.st==='daze'){if(P.spin>0&&near2(this.x,this.z,3.1)){this.hp--;G.mt.v=this.hp/3*100;G.shake=.5;sfx.foe();sfx.boom();burst(this.x,1.6,this.z,['#ffd05c','#7c2f2a','#fff'],26,8,.22,.9);if(this.hp<=0){this.dead=.01;win();return}this.st='aim';this.t=-1.6;say(this.hp===2?'ندى: غضب! الآن يحتاج عمودين':'ندى: ضربة أخيرة! ثلاثة أعمدة');const d=hypot(P.x-this.x,P.z-this.z)||1;P.vx=(P.x-this.x)/d*14;P.vz=(P.z-this.z)/d*14;P.vy=8;P.gr=false;P.inv=max(P.inv,1);return}if(this.t>3.4){this.st='aim';this.t=0}}
  if(this.st!=='daze'&&this.st!=='dig'&&near2(this.x,this.z,2)&&P.y<2){LV[G.lv].hp=this.hp;hurt();if(!P.dead)LV[G.lv].hp=undefined}},
 draw(dt){this.mk.visible=this.st==='dig';this.mk.position.set(this.x,.07,this.z);this.mk.scale.setScalar(this.t>1.7?1:.55+sin(time*14)*.06);if(this.dead){this.dead+=dt;this.g.rotation.x=min(PI,this.dead*5);this.g.position.y=max(0,sin(min(PI,this.dead*3.2))*4)+(this.dead>1?1.6:0);return}this.g.position.set(this.x+(this.st==='aim'?sin(time*50)*.06:0),this.up||0,this.z);this.g.rotation.y=this.a;this.g.rotation.z=this.st==='daze'?sin(time*6)*.14:0}},
thief:{init(){this.g=M(jackG);this.g.scale.setScalar(1.25);W.add(this.g);this.hp=3},reset(s){meter('اللص','#a06bff');G.mt.v=this.hp/3*100;this.s=max(s,P.z*-1)+13;this.x=0;this.stun=0;this.b=2.4;this.v=8;this.dash=0},
 step(dt){const s=-P.z,gap=this.s-s;this.stun-=dt;this.dash-=dt;let v=this.stun>0?0:this.dash>0?17:gap>24?3.5:gap>12?7:7.7;this.v=damp(this.v,v,6,dt);if(this.s>326){this.v=0;this.s=326}this.s+=this.v*dt;let tx=sin(this.s*.13)*2.3;for(const b of solids)if(b.wall){const d=-b.z-this.s;if(d>-2&&d<7&&abs(tx-b.x)<b.hx+.6)tx=b.x>.1?b.x-b.hx-1:b.x<-.1?b.x+b.hx+1:b.hx+1.2}this.x=damp(this.x,tx,5,dt);
  let on=false;for(const b of solids)if(!b.wall&&!b.crush&&abs(-this.s-b.z)<b.hz+.9)on=true;this.y=on?damp(this.y||0,0,12,dt):damp(this.y||0,1.5,12,dt);
  this.b-=dt;if(this.b<0&&gap<20&&gap>7&&this.stun<=0&&jars.length<240){this.b=2.8;const j={s:this.s-1.2,x:this.x,y:0,z:-this.s+1.2,k:'t',on,fuse:.95,tk:2,tmp:1};if(on)jars.push(j)}
  if(P.spin>0&&this.dash<=0&&hypot(this.x-P.x,gap)<2.7){this.hp--;G.mt.v=this.hp/3*100;sfx.foe();G.shake=.3;burst(this.x,1,-this.s,['#6b3fa0','#ffd76b','#fff'],18,6);addDates(5);if(this.hp<=0){win();return}this.dash=1;say(this.hp===2?'سهم: واحدة! لن تفلت':'سهم: اقتربت منك!')}},
 draw(){this.g.position.set(this.x,(this.y||0)+abs(sin(time*13))*.16*min(1,this.v/5),-this.s);this.g.rotation.y=this.hp<=0||this.v<.5?PI:0;this.g.rotation.z=this.hp<=0?sin(time*5)*.2:0}},
race:{init(){this.g=mahri.clone();this.r=M(jackG);this.r.position.y=2.2;this.g.add(this.r);this.g.visible=true;W.add(this.g)},reset(){meter('السباق','#7fe3a0');this.s=20;this.x=2;this.y=0;this.vy=0;G.bst=0},
 step(dt,s){const run=G.ride||s>18;G.bst=max(0,G.bst-dt*.5);if(run)this.s+=dt*[.95,1,1.03][save.set.df]*clamp(14.6+(s-this.s)*.045+this.s*.0008,13.6,16.4);let tx=sin(this.s*.05)*2;for(const b of solids)if(b.wall){const d=-b.z-this.s;if(d>-2&&d<15){if(b.hx>4){if(d<3.4&&d>0&&this.y<=0)this.vy=12.5}else if(abs(tx-b.x)<b.hx+1)tx=b.x>.1?b.x-b.hx-1.3:b.x<-.1?b.x+b.hx+1.3:3}}
  let on=0;for(const b of solids)if(!b.wall&&-this.s<b.z+b.hz+.5&&-this.s-2.2>b.z-b.hz)on=1;if(!on&&this.y<=0)this.vy=12.8;this.vy-=31*dt;this.y=max(0,this.y+this.vy*dt);if(this.y<=0)this.vy=max(0,this.vy);this.x=damp(this.x,tx,4,dt);G.mt.v=clamp(50+(s-this.s)*2.5,3,100);
  if(this.s>771&&s<771&&!P.dead){say('سبقك! حاول من جديد');P.inv=0;die()}},
 draw(){this.g.position.set(this.x,this.y+abs(sin(time*13))*.1,-this.s)}},
golem:{init(){const g=this.g=new T.Group();this.b=M([part(box,'#6d5a78',0,1,0,0,0,0,2.6,2,2,true),part(box,'#7f6a8a',0,2.9,0,0,0,0,3.2,2,2.2,true),part(box,'#8d7898',0,4.7,0,0,0,0,1.8,1.6,1.7,true),part(box,'#5a4866',-2.1,2.6,0,0,0,.12,.9,2.8,1,true),part(box,'#5a4866',2.1,2.6,0,0,0,-.12,.9,2.8,1,true)]);this.e=new T.Mesh(merge([part(box,'#6ff0e4',0,4.8,.87,0,0,0,1.2,.3,.06),part(box,'#6ff0e4',0,4.8,-.87,0,0,0,1.2,.3,.06),part(sph,'#6ff0e4',0,3,1.1,0,0,0,.4,.4,.12),part(sph,'#6ff0e4',0,3,-1.1,0,0,0,.4,.4,.12)]),glowMat);g.add(this.b,this.e);g.position.set(0,0,-21);W.add(g);this.beam=new T.Group();for(let i=0;i<2;i++){const m=new T.Mesh(new T.CylinderGeometry(.13,.13,20,8).rotateZ(PI/2),new T.MeshBasicMaterial({color:0xff5a6e}));m.position.set(11,.42,0);const h=new T.Group();h.rotation.y=i*PI;h.add(m);this.beam.add(h)}this.beam.position.set(0,0,-21);W.add(this.beam);
  this.c=[[7.5,-14],[-8.5,-24],[3,-35],[-6,-9],[8.5,-29]].map(([x,z],i)=>{const m=new T.Mesh(merge([0,1,2,3].map(k=>part(cone4,['#6ff0e4','#c79bff','#ffb86b'][i%3],cos(k*1.6)*.35,.95-k*.1,sin(k*1.6)*.35,0,k,(k-1.5)*.18,.38,2-k*.25,.38,true))),glowMat);m.position.set(x,0,z);W.add(m);return{x,z,m,on:true}});solid(19.6,22.4,-1.5,1.5,6,6);this.a=.8},
 reset(){meter('طاقة الحارس','#ff5a6e');this.k=this.c.filter(c=>c.on).length;G.mt.v=(this.k+1)/6*100;this.a=.15;this.w=-2;this.rt=0;this.hh=this.hh??3;this.rage=0},
 step(dt){hazStep(dt);if(P.dead)return;this.w+=dt;const n=5-this.k;this.rt-=dt;if(this.k<4&&this.k>0&&this.rt<0){this.rt=(1+this.k*.45)/DF();rockAt(P.x+P.vx*.5,P.z+P.vz*.5)}if(this.rage>0){const o=this.rage;this.rage-=dt;if(fl(o*2)!==fl(this.rage*2))rockAt(P.x+(rnd()-.5)*5,P.z+(rnd()-.5)*5);if(fl(o/1.5)!==fl(this.rage/1.5))ringAt(0,-21)}if(this.k&&this.w>0){const sp=this.sp=[.7,-.85,1,-1.15,1.3][n];this.a+=sp*dt;const dx=P.x,dz=P.z+21,r=hypot(dx,dz);let d=(Math.atan2(-dz,dx)-this.a)%PI;d=abs(Math.atan2(sin(d*2),cos(d*2))/2);if(d*r<.36&&r>1.5&&P.y<.62){hurt();if(P.dead)return}}
  for(const c of this.c)if(c.on&&P.spin>0&&near2(c.x,c.z,2.1)){c.on=false;this.k--;this.w=-1.3;G.mt.v=(this.k+1)/6*100;sfx.boom();sfx.jar();G.shake=.4;burst(c.x,1.4,c.z,['#6ff0e4','#c79bff','#fff'],26,8,.2,.9);say(this.k?'غيث: بقي '+(this.k===1?'بلورة واحدة':this.k===2?'بلورتان':this.k+' بلورات')+'، والشعاع يغيّر اتجاهه!':'ركع! اضرب قلبه المضيء')}
  if(!this.k&&this.rage<=0&&P.spin>0&&near2(0,-21,3.2)&&--this.hh>0){this.rage=4.4;this.rt=0;G.mt.v=this.hh*6;sfx.boom();G.shake=.5;burst(0,3,-19.6,['#6ff0e4','#fff'],24,7,.2,1);say(this.hh===2?'نهض غاضبًا! ابتعد ثم عد':'ضربة أخيرة على قلبه!');const d=hypot(P.x,P.z+21)||1;P.vx=P.x/d*15;P.vz=(P.z+21)/d*15;P.vy=8;P.gr=false;P.inv=max(P.inv,1)}else if(!this.k&&this.hh<=0){G.mt.v=0;sfx.boom();burst(0,3,-19.6,['#5fa8ff','#fff'],40,8,.2,1.2);this.dn=1;win()}},
 draw(dt){this.c.forEach(c=>{c.m.visible=c.on;c.m.rotation.y=time*.6});this.beam.visible=this.k>0&&G.mode==='play';this.beam.rotation.y=this.a;this.beam.children.forEach(h=>{const m=h.children[0],k=this.w<0?.15:1+sin(time*30)*.2;m.scale.set(1,k,k)});this.g.rotation.y=this.k?this.a+PI/2:this.g.rotation.y;this.g.position.y=damp(this.g.position.y,this.k||this.rage>0?0:-1.4,3,dt)}},
defend:{init(){this.w=M([part(cyl,'#d2b98a',0,.5,0,0,0,0,1.5,1,1.5),part(cyl,'#e6d3a6',0,1.02,0,0,0,0,1.65,.14,1.65),part(cyl,'#7a4d2c',-1.3,1.9,0,0,0,0,.09,2.2,.09),part(cyl,'#7a4d2c',1.3,1.9,0,0,0,0,.09,2.2,.09),part(cone4,'#b72f35',0,3.4,0,0,PI/4,0,2,1,2,true)]);this.w.add(new T.Mesh(new T.CircleGeometry(1.3,24).rotateX(-PI/2).translate(0,1.1,0),new T.MeshBasicMaterial({color:0x49d3e6})));this.w.position.set(0,0,-21);W.add(this.w);solid(19.6,22.4,-1.4,1.4,1.1,1.1);this.l=[];this.pool=[];for(let i=0;i<16;i++){const g=new T.Group(),a=new T.Mesh(FGm.scorp,charMat),b=new T.Mesh(FGm.hog,charMat);a.castShadow=b.castShadow=true;g.add(a,b);g.visible=false;W.add(g);this.pool.push(g)}this.wv=0},
 reset(){meter('البئر','#4fd6f0');this.hp=6;this.l=[];this.t=-1.5;this.n=0},
 step(dt){this.t+=dt;const N=[7,10,13][this.wv],ev=[1.5,1.15,.9][this.wv];if(this.n<N&&this.t>this.n*ev&&this.l.length<16){const a=rnd()*2*PI;this.l.push({x:clamp(cos(a)*14,-11,11),z:clamp(-21+sin(a)*24,-44,2),k:rnd()<.3+this.wv*.1?'hog':'scorp',v:(2.3+this.wv*.45+rnd()*.5)*DF(),f:0});if(!this.n)say('الموجة '+['الأولى','الثانية','الأخيرة'][this.wv]+'! احمِ البئر');this.n++}
  for(const q of this.l){if(q.f){q.f+=dt;q.x+=q.kx*dt;q.z+=q.kz*dt;continue}const dx=-q.x,dz=-21-q.z,d=hypot(dx,dz);q.a=Math.atan2(dx,dz);q.x+=dx/d*q.v*dt;q.z+=dz/d*q.v*dt;if(d<1.9){q.f=.6;q.kx=q.kz=0;this.hp--;G.mt.v=this.hp/6*100;sfx.hurt();G.shake=.3;burst(0,1.3,-21,['#4fd6f0','#fff'],14,5);if(this.hp<=0){say('جفّت البئر. حاول من جديد');P.inv=0;die();return}continue}
   const r=hypot(q.x-P.x,q.z-P.z),kick=()=>{q.f=.01;q.kx=(q.x-P.x)/(r||1)*13;q.kz=(q.z-P.z)/(r||1)*13;sfx.foe();burst(q.x,.6,q.z,['#fff1cf','#ffd76b'],8,4);addDates(1)};if(P.spin>0&&r<2.1&&P.y<1.4)kick();else if(r<.85&&P.y<1.1){if(P.vy<-1&&P.y>.1&&q.k==='scorp'){kick();P.vy=9;P.bn=true}else{hurt();if(P.dead)return}}}
  this.l=this.l.filter(q=>q.f<.8);if(this.n>=N&&!this.l.length){this.wv++;if(this.wv>2){win();return}this.n=0;this.t=-2.5;this.hp=min(6,this.hp+2);G.mt.v=this.hp/6*100;say('صمدت! استعد')}},
 draw(){this.pool.forEach((g,i)=>{const q=this.l[i];g.visible=!!q;if(!q)return;g.children[0].visible=q.k==='scorp';g.children[1].visible=q.k==='hog';g.position.set(q.x,q.f?sin(min(1,q.f/.8)*PI)*2.4:abs(sin(time*9+i))*.06,q.z);g.rotation.set(q.f*12,q.a||0,0)})}},
fly:{init(){const g=this.g=new T.Group();g.add(M([part(sph,'#6b4a34',0,0,0,0,0,0,.42,.36,.95),part(sph,'#f1e2c6',0,-.1,-.2,0,0,0,.34,.3,.7),part(sph,'#4d3324',0,.2,-.95,0,0,0,.3,.27,.32),part(cone,'#ffc23d',0,.14,-1.3,-PI/2,0,0,.1,.3,.1),part(box,'#4d3324',0,.02,1.15,0,0,0,.7,.06,.8),...[-1,1].flatMap(k=>[part(sph,'#fff',k*.17,.3,-1.15,0,0,0,.07),part(sph,'#111',k*.18,.3,-1.2,0,0,0,.04),part(caps,'#ffc23d',k*.16,-.45,.1,0,0,0,.05,.12,.05)])]));const wg=k=>{const m=M([part(box,'#7d5840',k*.95,0,0,0,0,0,1.9,.09,1),part(box,'#4d3324',k*2.3,0,.12,0,k*-.25,0,1.3,.06,.8),part(box,'#f1e2c6',k*1,-.05,.3,0,0,0,1.6,.05,.5)]);m.position.set(k*.25,.12,-.1);g.add(m);return m};this.w=[wg(1),wg(-1)];W.add(g)},
 reset(s){meter('قوة الريح','#7fe3ff');G.fly=true;P.y=max(P.y,5);P.x=0;P.vz=-13;P.gr=false},
 step(dt,s){G.mt.v-=dt*10*DF();if(G.mt.v<=0){P.inv=0;die();return}const im=hypot(In.x,In.y);P.vx=damp(P.vx,In.x*10.5,6,dt);P.vy=damp(P.vy,In.y*8.5,6,dt);P.vz=-15;P.x=clamp(P.x+P.vx*dt,-8.6,8.6);P.y=clamp(P.y+P.vy*dt,1.6,12);P.z+=P.vz*dt;if(s>685)P.y=damp(P.y,1.8,2.2,dt);if(In.jp){In.jp=false;P.vy=9}
  for(const b of solids)if(b.wall&&abs(b.z-P.z)<b.hz+.5&&abs(b.x-P.x)<b.hx+.45){P.inv=0;die();return}for(const c of cps);if(s>712){G.fly=false;P.vy=2;say('سهم: شكرًا يا صديقي!')}
  for(const m of[240,470])if(s>m&&SPAWN.s<m){Object.assign(SPAWN,{s:m,x:0,y:5});sfx.cp();say('نقطة حفظ')}},
 draw(dt){if(G.fly){this.g.position.set(P.x,P.y+1.75,P.z-.1);this.g.rotation.set(P.vy*.035,0,-P.vx*.055);if(P.spin>0)this.g.rotation.z+=(.6-P.spin)*10}else{this.g.position.y+=dt*6;this.g.position.z-=dt*12}const f=sin(time*(P.vy>2?13:7))*.45+.1;this.w[0].rotation.z=f;this.w[1].rotation.z=-f}}
};
const songStep=(t,dt,s)=>{t.t+=dt;for(const p of t.pd)p.f=max(0,p.f-dt*2.2);const hit=(i,v=.3)=>{t.pd[i].f=1;tone(PN[i],PN[i],.5,'triangle',v);tone(PN[i]*2,PN[i]*2,.35,'sine',v*.4)};if(t.done)return;
 if(t.st==='idle'){if(s>t.s-9&&s<t.s+3){t.st='show';t.t=-.7;t.q=0;t.i=0;say('اسمع اللحن واحفظه')}}
 else if(t.st==='show'){if(t.t>t.q*.62&&t.q<t.seq.length)hit(t.seq[t.q++]);if(t.q>=t.seq.length&&t.t>t.q*.62+.1){t.st='in';say('دورك: قف على اللون ودُر')}}
 else if(t.st==='in'&&G.sp0&&abs(P.z+t.s)<1.3){const i=Math.round((P.x+2.7)/1.8);if(i<0||i>3)return;if(i===t.seq[t.i]){hit(i);t.i++;if(t.i===t.seq.length)doTask(t)}else{t.pd[i].f=.5;sfx.hurt();t.st='show';t.t=-1.2;t.q=0;t.i=0;say('ليس هذا. اسمع مرة أخرى')}}};
const boat=new T.Group();boat.add(M([part(sph,'#9a5f34',0,.12,0,0,0,0,.95,.5,1.9),part(sph,'#c98d58',0,.34,0,0,0,0,.8,.3,1.65),part(cyl,'#7a4d2c',0,1.6,-.5,0,0,0,.07,2.8,.07),part(cone4,'#fff1cf',.02,1.85,-.1,0,PI/4,0,.75,2,.12,true),part(box,'#c8433a',0,2.85,-.35,0,0,0,.04,.3,.5)]));scene.add(boat);boat.visible=false;

const daysTx=n=>n===1?'يوم واحد':n===2?'يومان':n<11?n+' أيام':n+' يومًا';
/* ---------- the hidden thread: memories, teasers, companions' lines ---------- */
const MEM=['كنت سحابة صغيرة، وكان لي صديق واحد: صبي يحمل جرة.','كان يغني لي من فوق السطح، فأضحك، فتمطر.','علّمته أسماء الرياح، وعلّمني أسماء الناس.','قال لي مرة: حين أكبر سأحرس ماءك.','كبر الصبي، وصار الناس يسألونه هو متى أمطر.','باع أول جرة بدرهم. قال: مرة واحدة فقط.','بنى البرج ليخزن وحده ما كنت أعطيه للجميع.','صار له مهاري وذهب، ولم يعد يصعد إلى السطح.','ناديته بالمطر على نافذته. أغلقها.','خاف أن أعطي الماء بلا ثمن، فبنى حول النبع أربع بوابات.','وجعل مفتاح الأخيرة لحننا القديم. ظن أن أحدًا لن يذكره.','أيقظ الحارس الحجري وقال له: لا تدع أحدًا يصل إليها.','بعيدًا عن النبع جففت. صرت خيطًا أبيض، ثم غبارًا.','سأل الناس عني، فقال لهم: لم تكن هناك سحابة قط.','ونسيني الناس. والنسيان أقسى من العطش.','ناديته من فوق الجبل، لكن صوتي كان قد صار ريحًا.','خرج بعصاه يبحث عني في ليلة بلا قمر. سمعته يبكي.','مرّ بي ولم أعرف وجهه. كان قد صار شيخًا.','وما زال يمشي خلف كل من يحمل الماء إليّ.','يا صديقي القديم، لم أكن غاضبًا منك. كنت أنتظر أن تغني.'];
const MP=[[205,4.8,0],[43.5,10.4,0],[86,-2.2,1.7],[43.5,0,0],[224.5,0,4.9],[193,-2.4,1.7],[5,0,3.2],[415,-3.8,1.3],[125,4.6,-1.1],[193,2.1,4.7],[175,3.2,0],[3.5,10.5,0],[188,-3.7,0],[418,-3.3,0],[43.5,-10.4,0],[365,-7,9.5],[147.5,3.2,0],[427,0,1.7],[178,0,4.8],[249,-3.2,0]];
const TEASE=['على الرمل قرب القطرة أثر عصا، وأثر قدمين. أحدهم سبق سهم إلى هنا.','في الليل وقف ظل على التل يعدّ الماعز، ثم انصرف.','حين التفت سهم ليودّع الشيخ، كان فراشه خاليًا. وأثر عصاه يمضي جنوبًا.','تحت العقرب باب حجري قديم، عليه نقش: سحابة وصبي.','على جدار السوق رسم الصغار سحابة. جاء من محاها بيده.','قال ابن آوى وهو يرتجف: رجل بعصا دفع لي كي أخفي القطرة.','من أعلى البرج رأى سهم رجلًا واقفًا في المضمار ينظر إليه، لا إلى السباق.','همس غيث: القبلي لم يأخذنا من النبع. وجدنا خارجه، وقد طُردنا.','على ظهر الخريطة كتب أحدهم: سامحني.','سألت الجرابيع: من علّم الصخور الغناء؟ قالوا: صبي، منذ زمن بعيد.','خلف الباب نقش آخر: الصبي نفسه، لكنه يحمل مفتاحًا، والسحابة تبكي.','نظر سيل إلى يد الحارس المكسورة وقال: كان يحرسها من القبلي، لا له.','بين أضواء القافلة البعيدة ضوء واحد يتحرك وحده، وعلى مهل.','وجه شيخ القافلة... رآه سهم من قبل. لكن كيف وصل قبله؟','ترك الشيخ عند البئر جرة صغيرة قديمة، وعليها اسم القبلي.','من فوق السحاب رأى سهم في قلب العاصفة ضوء فانوس.','في الظلام كان أحد يغني. اللحن نفسه، لحن الصخور.','توقفت العاصفة لحظة واحدة حين سمعت الغناء.','عند البوابة الرابعة عصا مغروسة في الرمل. وصاحبها في الداخل.'];
const END_NO=n=>[['','لكن سؤالًا بقي في قلب سهم: من الذي جعل الناس ينسون السحابة؟'],['',n===1?'بقيت ذكرى واحدة ضائعة في الطريق.':n===2?'بقيت ذكريان ضائعتان في الطريق.':'بقيت '+n+' من ذكريات القبلي ضائعة في الطريق.']];
const END_TRUE=[['shade','انتظروا.'],['elder','أنا ذلك الصبي. أنا من أغلق النبع، وأنا من قال لهم إنك لم تكن.'],['gibli','... تأخرت كثيرًا.'],['elder','مشيت خلف كل من حمل إليك الماء، ولم أجرؤ أن أحمله بنفسي. حتى اللحن نسيته.'],['sahm','أنا أحفظه. علّمتني إياه الصخور.'],['','غنّى سهم، ثم غنّى الشيخ. ولأول مرة منذ ستين عامًا، ضحكت السحابة.'],['','وفي آخر المطر سقطت قطرة واحدة على أنف سهم. كانت تضحك.'],['nada','ظننت أنك ستتخلص مني بهذه السهولة؟']];
const BARK={
 back:['ندى: أنا هنا. خذ نفسًا، ثم معًا','ندى: كدت تفعلها! أغمضت عينيّ','ندى: لا بأس. حتى الماء يسقط قبل أن يجري','ندى: هذه المرة سأعدّ معك: واحد، اثنان...','ندى: رأيت أين أخطأنا. مرة أخرى'],
 near:['ندى: كنا قريبين جدًا!','ندى: خطوات قليلة فقط!','ندى: كدت ألمس النهاية!'],
 calm:['ندى: اسمع... سكتت الريح. ما أجمل هذا','ندى: هل تظن أن للقطرات بيتًا غير النبع؟','ندى: لو كان لي جناحان لبقيت أركض معك','ندى: أحب صوت خطواتك على الرمل','سهم: حين نعود سأريك مكاني المفضل في الواحة'],
 good:['ندى: يا للمهارة! أعدها','ندى: ههه! رأيت وجهه؟','ندى: أنت أسرع مني، وأنا ماء!'],
 idle:['ندى: هل ننتظر أحدًا؟','ندى: سأنام إن وقفت أكثر من هذا','ندى: عندك شيء في أذنك... أذنك كبيرة جدًا'],
 low:['ندى: أرجوك انتبه. لا أريد أن أكمل وحدي'],
 late:['ندى: كل خطوة تقرّبني من البيت... وتبعدني عنك','ندى: عدني أن تضحك حين تشرب','ندى: أتذكر أول الطريق؟ كنت تخاف من الجرار']};
let bkT=0,bkL='';const bark=k=>{if(G.lv<1||G.lv>19||hintT>0||time<bkT)return;const l=BARK[k],a=l.filter(x=>x!==bkL);bkL=a[fl(rnd()*a.length)]||l[0];say(bkL);bkT=time+11};
const robe=(c,h,s=1)=>[part(taper,c,0,.62*s,0,0,0,0,.36*s,1.2*s,.36*s),part(sph,'#a86c40',0,1.42*s,0,0,0,0,.24*s),part(sph,h,0,1.5*s,.05,0,0,0,.28*s,.24*s,.27*s),part(sph,'#1b1310',-.09*s,1.42*s,-.22*s,0,0,0,.03*s),part(sph,'#1b1310',.09*s,1.42*s,-.22*s,0,0,0,.03*s),part(caps,c,-.36*s,.85*s,-.05,0,0,-.3,.09*s,.2*s,.09*s),part(caps,c,.36*s,.85*s,-.05,0,0,.3,.09*s,.2*s,.09*s)];
LV.push({name:'الواحة',title:'',goal:'تجوّل في الواحة',par:0,env:'day',mode:'hub',ar:[-7,47],pals:0,intro:[],outro:[],sec:[D('field',-40,12)],
 build(){const n=save.done,g=n/20;this.pals=save.te?1:n>19?0:n>11?3:n>7?2:n>0?1:0;floor(-14,52);
  for(let i=0;i<n*2.2;i++){const x=(hash(i,3)-.5)*22,s=-6+hash(i,7)*52;if(hypot(x,s-21)<3)continue;put(s,part(cyl,['#8fb04a','#7da43f','#a4bd58'][i%3],x,.012,-s,0,0,0,.8+hash(i)*1.3,.02,.7+hash(i,2)));if(i%2)tuft(s,x,0)}
  for(let i=0;i<4+n*.9;i++){const k=i%2?1:-1;palm(-4+hash(i,1)*50,k*(9.4+hash(i,5)*2.2),0,.7+g*.6)}
  for(let i=0;i<2+fl(n/4);i++)house(4+i*7.4,i%2?-10.2:10.4,-.1,3.4,2.6+hash(i)*.8,4,['#d99e63','#e0ab72','#cb8a55'][i%3]);
  for(let i=0;i<n;i++){const a=i*2.4,r=3.4+g*5.2;put(21+sin(a)*r,part(sph,['#ff8fb0','#ffd76b','#fff'][i%3],cos(a)*r,.28,-21-sin(a)*r,0,0,0,.13));put(21+sin(a)*r,part(cyl,'#5f9438',cos(a)*r,.13,-21-sin(a)*r,0,0,0,.03,.28,.03))}
  put(28,part(box,'#8a5a32',-7,.5,-28,0,.5,0,2.6,1,1,true));for(const[a,b]of[[-8.3,27.2],[-6,28.9],[-8.9,28.6],[-6.6,30.2]])put(28,part(cyl,'#6b4729',a,1.4,-b,0,0,0,.07,2.8,.07));for(let i=0;i<5;i++)put(28,part(box,i%2?'#fff1cf':'#c8433a',-8.6+i*.6,2.85,-28.7+(i-2)*-.3,0,.5,.0,.62,.1,2.4,true));for(let i=0;i<3;i++)put(28,part(lathe,['#2f9a98','#cf6f3a','#e8b13c'][i],-7.7+i*.7,1,-28.3+i*.38,0,0,0,.45));
  solid(27,29,-8.4,-5.6,1,1);for(let i=0;i<5;i++)glow.push(part(cone4,'#b48cff',7.4+cos(i*1.3)*.5,.7+i*.1,-28+sin(i*1.3)*.5,0,i,(i-2)*.16,.22,1.5+hash(i)*.8,.22,true));
  for(const x of[-3,3])put(45,part(box,'#e2cc9f',x,2,-45,0,0,0,1.1,4.4,1.1,true));put(45,part(box,'#efdcb4',0,4.5,-45,0,0,0,8,.9,1.4,true));put(45,part(box,'#2f9a98',0,4.5,-44.27,0,0,0,5,.4,.06,true));jarsRow(3,[8,9]);goalAt(9999,0,null);LEN=48}});
MODES.hub={init(){const n=save.done;this.p=[];const add=(m,x,s,l,r=0)=>{m.position.set(x,0,-s);m.rotation.y=r;W.add(m);this.p.push({m,x,z:-s,l,t:0});return m};
 const pond=new T.Mesh(new T.CircleGeometry(1.2+n*.27,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x3fc4d2}));pond.position.set(0,.045,-21);W.add(pond);this.rim=M([part(tor,'#e6d3a6',0,0,0,PI/2,0,0,1.3+n*.27,1.3+n*.27,.5)]);this.rim.position.set(0,.03,-21);W.add(this.rim);
 add(M(robe('#b72f35','#fff1cf')),-4.5,8,n<1?'الجدة: عُد سالمًا يا سهم':n<8?'الجدة: عاد لون الشجر. هذا من فعلك':n<20?'الجدة: أسمع الماء تحت الأرض. اقتربت!':'الجدة: كنت أعرف. منذ كنت بحجم كفي',PI-.4);
 add(M(robe('#2f9a98','#e8b13c',.72)),4.6,11,n<4?'طفل: هل صحيح أنك هزمت الجرار كلها؟':n<13?'طفل: حين أكبر ستكون أذناي مثل أذنيك!':n<20?'طفل: رسمتك أنت والقطرات على الجدار':'طفل: المطر! المطر له طعم!',PI+.4);
 if(n>4)add(M(robe('#8a5fb0','#fff1cf')),6.2,34,'امرأة من المدينة: السواقي تجري، فجئنا نزرع هنا',PI+.6);
 if(n>13)add(M(robe('#c98d3a','#fff6e0')),-3.6,37,'حادي القافلة: أولادي ناموا الليلة بلا عطش',PI-.6);
 if(n>5)add(M(jackG),-7.4,29.6,'ابن آوى: التجارة الشريفة متعبة! لكنها تعجبني',PI+.4);
 if(n>3){const k=new T.Group(),m=new T.Mesh(FGm.scorp,charMat);m.castShadow=true;m.scale.setScalar(1.5);k.add(m,M([part(cone4,'#ffd05c',0,1.05,.6,0,0,0,.34,.42,.34,true)]));add(k,5.6,20,'ملك العقارب صار يحرس الواحة. ولا يحب أن يلمسه أحد',PI/2)}
 this.go=[];if(n>1)for(let i=0;i<6;i++){const m=M(goatG);W.add(m);this.go.push({m,h:i*1.7,x:-6+hash(i)*12,z:-14-hash(i,2)*24,v:.7})}if(n>9)for(let i=0;i<4;i++){const m=M([part(sph,'#d9a566',0,.26,0,0,0,0,.2,.22,.22),part(sph,'#e7bd84',0,.52,-.08,0,0,0,.18),...[-1,1].map(k=>part(sph,'#e7bd84',k*.13,.76,0,0,0,k*-.3,.07,.18,.04)),part(caps,'#c8925a',0,.26,.38,.9,0,0,.025,.22,.025)]);W.add(m);this.go.push({m,h:i*2.3+9,x:-3+i*2,z:-10-i*3,v:1.8,j:1})}
 if(n>13)for(let i=0;i<2;i++){const c=mahri.clone();c.visible=true;c.position.set(9.5-i*2.4,0,-39);c.rotation.y=PI+.5-i;W.add(c)}
 },reset(){this.x=null},step(dt,s){hintT=max(hintT,0);let c=null;if(hypot(P.x+7,P.z+28)<3.4)c=['الدكان',()=>show('shop')];else if(hypot(P.x-7.4,P.z+28)<3)c=['حجر الذكريات',()=>show('mem')];else if(s>40&&abs(P.x)<4)c=['إلى الرحلة',()=>show('map')];this.c=c;$('ctx').hidden=!c;if(c)$('ctx').textContent=c[0];
  for(const p of this.p){const d=hypot(p.x-P.x,p.z-P.z);if(d<2.7&&time>p.t){say(p.l);p.t=time+14}if(d<5)p.m.rotation.y=Math.atan2(-(P.x-p.x),-(P.z-p.z))}
  for(const q of this.go){const d=hypot(q.x-P.x,q.z-P.z);let a=sin(time*.3+q.h)*3+q.h,v=(sin(time*.5+q.h)>0?q.v:0);if(d<2){a=Math.atan2(q.x-P.x,q.z-P.z);v=3}q.x=clamp(q.x+sin(a)*v*dt,-8,8);q.z=clamp(q.z+cos(a)*v*dt,-40,-3);q.m.position.set(q.x,v?abs(sin(time*(q.j?7:5)+q.h))*(q.j?.4:.12):0,q.z);if(v)q.m.rotation.y=a+PI}},
 draw(){const v=G.mode!=='shop';this.p.forEach(p=>p.m.visible=v);this.go.forEach(q=>q.m.visible=v);this.p.forEach((p,i)=>p.m.scale.y=1+sin(time*2.4+i)*.015)}};
const goHub=()=>{load(20);show('play');say(save.done?'انظر كيف صارت الواحة':'هذه واحتك. ستتغير مع كل ماء تعيده')};

function win(){G.fly=false;G.mode='win';sfx.win();const L=LV[G.lv],br=jars.filter(j=>!j.on&&!j.tmp&&!NC[j.k]).length,o=save.lv[G.lv]||{},nb={time:min(o.time||1e9,G.time),jars:max(o.jars||0,br)};save.lv[G.lv]=nb;save.done=firstOpen();const nm=G.mem&&!save.mem[G.lv];if(G.mem)save.mem[G.lv]=1;const got=G.got||0;save.wallet+=got;const mc=Object.keys(save.mem).length,tru=L.boss&&mc>=20;if(tru)save.te=1;persist();buzz([40,60,40,60,120]);
 $('wm').textContent=G.mem?'القبلي: '+MEM[G.lv]:save.mem[G.lv]?'':'همس شيء في هذه المرحلة ولم تجده...';$('wg').textContent='+'+got;$('g4').className=save.mem[G.lv]?'on':'';
 const EO2=[...L.outro,...(L.boss?(tru?END_TRUE:END_NO(20-mc)):[['shade0',TEASE[G.lv]]])];
 if(GOAL.c)burst(0,GOAL.y+1.7,-GOAL.s,[GOAL.c,'#fff','#ffd76b'],50,8,.18,1.4,7);
 $('wt').textContent=L.title;$('wd').textContent=G.lv<19?'بقي '+daysTx(19-G.lv)+'. غدًا: '+LV[G.lv+1].name:'شربت الواحة في اليوم العشرين';
 $('rj').textContent=br+' / '+TOTAL;$('rt').textContent=fmt(G.time);$('rd').textContent=G.deaths;$('rb').textContent=fmt(nb.time);$('g3t').textContent='أقل من '+fmt(L.par);
 $('g1').className='on';$('g2').className=br>=TOTAL?'on':'';$('g3').className=G.time<=L.par?'on':'';$('nx').textContent=(G.lv+1)%4?'اليوم التالي':'عد إلى الواحة';const lv=G.lv;setTimeout(()=>{if(G.mode==='win'&&G.lv===lv)talk(EO2,()=>show('win'))},L.boss?6500:1900)}
const fmt=t=>fl(t/60)+':'+String(fl(t%60)).padStart(2,'0');

/* ---------- drawing ---------- */
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3();
const setI=(m,i,x,y,z,rx,ry,rz,sx,sy=sx,sz=sx)=>{m.setMatrixAt(i,_m.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(sx,sy,sz)))};
function draw(dt){
 const S=secAt(-P.z),won=G.mode==='win'||G.after,fin=won&&LV[G.lv].boss,title=!won&&G.mode!=='play'&&G.mode!=='pause'&&G.mode!=='over';envTick(1-Math.exp(-dt*(G.clear?.7:1.6)));
 // hero pose
 const v=hypot(P.vx,P.vz);P.run+=v*dt*1.55;const r=P.run,amp=clamp(v/8,0,1);
 if(v>.6&&!G.ride)P.face=(()=>{const a=Math.atan2(-P.vx,-P.vz),d=Math.atan2(sin(a-P.face),cos(a-P.face));return P.face+d*(1-Math.exp(-16*dt))})();if(G.ride)P.face=damp(P.face,-P.vx*.03,8,dt);
 hero.position.set(P.x,P.y,P.z);hero.visible=!(P.inv>0&&!P.dead&&G.mode==='play'&&fl(time*14)%2&&G.time>1.3);
 hero.rotation.set(0,P.face,0);let sq=1;if(P.land>0)sq=1-sin(P.land/.16*PI)*.2;else if(!P.gr)sq=1+clamp(P.vy*.012,-.06,.13);hero.scale.set(1.06*(2-sq),1.06*sq,1.06*(2-sq));
 const air=!P.gr&&!G.ride;if(P.sk>0)hero.position.y-=P.sk*.5;
 H.lL.rotation.x=air?.7:sin(r)*1.05*amp;H.lR.rotation.x=air?-.5:-sin(r)*1.05*amp;H.aL.rotation.x=air?-2.4:-sin(r)*1.1*amp;H.aR.rotation.x=air?-2.1:sin(r)*1.1*amp;H.aL.rotation.z=air?-.5:-.25;H.aR.rotation.z=air?.5:.25;
 H.body.position.y=P.gr?abs(sin(r))*.07*amp+sin(time*2.6)*.012:0;H.body.rotation.x=-.2*amp;H.head.rotation.x=.16*amp;H.head.rotation.y=v<.5?sin(time*.9)*.25:0;H.head.rotation.z=v<.5?sin(time*1.3)*.05:0;
 const ef=air?clamp(P.vy*.04,-.5,.4):sin(r*2)*.1*amp;H.eL.rotation.x=H.eR.rotation.x=.45*amp+ef;{const k=P.gl?1.25+sin(time*22)*.12:.42;H.eL.rotation.z=damp(H.eL.rotation.z,k,14,dt);H.eR.rotation.z=-H.eL.rotation.z}H.tail.rotation.y=sin(r+time*2)*.35;H.tail.rotation.x=air?-.5:-.25;
 if(G.ride){H.lL.rotation.x=H.lR.rotation.x=-.5;H.lL.rotation.z=-.9;H.lR.rotation.z=.9;H.aL.rotation.x=H.aR.rotation.x=-1.1;hero.position.y=P.y+(mahri.userData.r?.boat?.45:2.02)+sin(time*(mahri.userData.r?.boat?3:15))*.08}else H.lL.rotation.z=H.lR.rotation.z=0;
 if(P.spin>0){hero.rotation.y+=(.42-P.spin)*42;H.aL.rotation.z=-1.45;H.aR.rotation.z=1.45;H.aL.rotation.x=H.aR.rotation.x=0}
 if(G.fly){H.aL.rotation.x=H.aR.rotation.x=-3;H.lL.rotation.x=.5+sin(time*4)*.2;H.lR.rotation.x=.3-sin(time*4)*.2}
 if(P.dead){hero.rotation.y+=P.dead*11;hero.rotation.x=P.dead*1.2}
 if(won){hero.rotation.y=(fin?0:PI)+.35+sin(time*3)*.25;H.aL.rotation.x=H.aR.rotation.x=-2.8;hero.position.y=P.y+abs(sin(time*6))*.35}
 swirl.visible=P.spin>0;swirl.position.set(P.x,hero.position.y+.75,P.z);swirl.material.uniforms.t.value=time;swirl.material.uniforms.a.value=clamp(P.spin*4,0,1);
 amulet.visible=P.shield;amulet.position.set(P.x+cos(time*2.4)*.8,hero.position.y+1.25+sin(time*3)*.12,P.z+sin(time*2.4)*.8);amulet.rotation.y=camYaw+PI;
 if(!near.length)gather();const gy=groundY(P.x,P.z,P.y);blob.visible=gy>-50&&!P.dead;blob.position.set(P.x,gy+.035,P.z);const bs=clamp(1.15-(P.y-gy)*.1,.55,1.15)*(G.ride?2:1);blob.scale.setScalar(bs);
 // mahri
 if(G.ride){mahri.position.set(P.x,P.y,P.z);mahri.rotation.y=P.face;if(boat.visible){boat.position.set(P.x,P.y+sin(time*3)*.08,P.z);boat.rotation.set(sin(time*2.4)*.04-(P.gr?0:P.vy*.02),-P.vx*.04,-P.vx*.025)}}else if(mahri.userData.run){mahri.position.z-=dt*13;mahri.position.x+=dt*2.6;mahri.userData.run+=dt;if(mahri.userData.run>2.4)parkMahri(-P.z+(boat.visible?999:0));}
 {const m=G.ride||mahri.userData.run,q=time*13;for(let i=0;i<4;i++)MH['l'+i].rotation.x=m?(P.gr||!G.ride?sin(q+(i<2?0:2.2)+(i%2)*.7)*.75:(i<2?-.9:.8)):0;MH.b.position.y=m?sin(q*1)*.09:sin(time*2)*.02;MH.b.rotation.x=m?sin(q+1)*.05:0;MH.n.rotation.x=m?sin(q)*.1:sin(time*1.2)*.05}
 {const v=!!mem&&mem.on&&G.mode==='play',d=v?hypot(mem.x-P.x,mem.z-P.z):99;shard.visible=v&&d<26;if(shard.visible){shard.position.set(mem.x,mem.y+sin(time*2)*.12,mem.z);shard.rotation.y=time*1.6;shard.scale.setScalar(clamp((26-d)/8,.05,1)*(save.mem[G.lv]?.6:1));if(d<9&&rnd()<dt*6)burst(mem.x,mem.y,mem.z,['#b48cff','#fff'],1,1.4,.07,1,-1);if(d<11&&time>memT){memT=time+6;tone(880,1320,.9,'sine',.05);tone(1320,1760,.9,'sine',.03,.15)}}const h=G.mem||save.mem[G.lv],e=$('ms');e.style.opacity=h?1:perk('ear')&&d<30?.35+.65*(1-d/30)*(.6+.4*sin(time*9)):.35;
  const tr=save.eq.trail;if(tr!=='none'&&G.mode==='play'&&hypot(P.vx,P.vz)>4&&rnd()<dt*22&&parts.length<150)parts.push({x:P.x+(rnd()-.5)*.4,y:P.y+.3+rnd()*.5,z:P.z+.2,vx:(rnd()-.5),vy:.6,vz:(rnd()-.5),c:SHOP.trail[1].find(i=>i[0]===tr)[3],sz:.1,life:.9,t:.9,g:tr==='drop'?5:0,r:rnd()*6})}
 // jars
 const cn={};for(const k in JM)cn[k]=0;for(const j of jars){if(!j.on||abs(j.z-P.z)>68)continue;let w=0,sc=1;if(j.fuse)sc=1+abs(sin(j.fuse*10))*.14;if(j.sq>0){j.sq-=dt;w=sin(j.sq*24)*.28}if(j.k==='q'||j.k==='s'||j.k==='c')w+=sin(time*4+j.s)*.035;setI(JM[j.k],cn[j.k]++,j.x,j.y,j.z,0,j.k==='s'?0:hash(j.s,j.x)*6*(j.k!=='i'),0,sc*(1-w*.5),sc*(1+w),sc*(1-w*.5))}
 for(const k in JM){JM[k].count=cn[k];JM[k].instanceMatrix.needsUpdate=true}
 let n=0;for(const d of dates)if(d.on&&n<90&&abs(d.z-P.z)<48)setI(DM,n++,d.x,d.y+sin(time*3+d.z)*.08,d.z,0,time*2.4+d.z,0,1.15);DM.count=n;DM.instanceMatrix.needsUpdate=true;
 n=0;for(const k of spikes)if(abs(k.s+P.z)<70)for(let x=-k.w+1;x<=k.w-.8&&n<60;x+=1.9)setI(SPM,n++,k.x+x,k.y-.86+k.up*.88+(k.warn?.2:0),-k.s,0,0,0,1.05);SPM.count=n;SPM.instanceMatrix.needsUpdate=true;
 for(let i=parts.length;i--;){const p=parts[i];p.t-=dt;if(p.t<=0){parts.splice(i,1);continue}if(p.home&&p.t<.4){p.x=damp(p.x,P.x,12,dt);p.y=damp(p.y,P.y+.7,12,dt);p.z=damp(p.z,P.z,12,dt)}else{p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}
 parts.forEach((p,i)=>{const k=p.sz*min(1,p.t/p.life*2);setI(PM,i,p.x,p.y,p.z,p.r+p.t*9,p.r,0,k);PM.setColorAt(i,_c.set(p.c))});PM.count=parts.length;PM.instanceMatrix.needsUpdate=true;PM.instanceColor.needsUpdate=true;
 {let a=0,b=0,c=0;const lamp=LV[G.lv].mode==='lamp';RF.material.color.set(lamp?0xffd35c:0x4fd6f0);for(const q of refills)if(q.on&&abs(q.z-P.z)<95){if(q.ring)setI(RF2,b++,q.x,q.y,q.z,0,0,time,1+sin(time*4+q.z)*.05);else setI(RF,a++,q.x,q.y+sin(time*3+q.z)*.12,q.z,0,time*2,0,1.25)}for(const q of picks)if(q.on)setI(PK,c++,q.x,q.y+sin(time*3+q.z)*.15,q.z,0,time,0,1.2);RF.count=a;RF2.count=b;PK.count=c;RF.instanceMatrix.needsUpdate=RF2.instanceMatrix.needsUpdate=PK.instanceMatrix.needsUpdate=true}
 for(const t of tasks)if(t.k==='song')t.pd.forEach((p,i)=>{p.m.material.emissive.set(PC[i]).multiplyScalar(t.done?.5:p.f*1.1);p.m.scale.y=1-p.f*.5});
 if(boom.visible){boom.t-=dt;const k=1-boom.t/.35;boom.scale.setScalar(.6+k*2.3);boom.material.opacity=(1-k)*.85;if(boom.t<=0)boom.visible=false}
 foes.forEach(f=>f.g.visible=f.on&&abs(f.s+P.z)<75);movers.forEach(m=>m.mesh.visible=abs(m.z-P.z)<85&&!(m.crush&&m.z>P.z+1.9&&cos(camYaw)>.7));
 flags.forEach((f,i)=>{f.visible=abs(f.position.z-P.z)<85;f.f.position.y=damp(f.f.position.y,cps[i].hit?2.55:.4,6,dt);f.f.rotation.y=sin(time*4+i)*.25+(secAt(cps[i].s).n==='town'?PI/2:0)});
 drop.rotation.y=PI+sin(time*1.3)*.5;vase.rotation.y=time*.8;vase.position.set(0,GOAL.y+.6+(won?abs(sin(time*4))*.4:0),-GOAL.s);drop.position.set(0,GOAL.y+(won?2.4:1.65)+sin(time*2)*.15,-GOAL.s);
 pals.forEach((p,i)=>{if(!p.visible)return;const a=time*(1.1+i*.2)+i*2.1,k=1-Math.exp(-5*dt);let x=P.x+(i?cos(a)*1:1.05*(S.n==='town'?.2:1)),y=hero.position.y+(i?1.7:1.75)+sin(time*2.6+i)*.12,z=P.z+(i?sin(a)*.8:.3);if(fin){x=(i-1)*1.2;y=max(-1,2.6-max(0,B.t-1.5-i*.7)*1.6);z=-284;}if(hypot(x-p.position.x,z-p.position.z)>12)p.position.set(x,y,z);p.position.x=lerp(p.position.x,x,k);p.position.y=lerp(p.position.y,y,k);p.position.z=lerp(p.position.z,z,k);p.rotation.y=title?PI:camYaw+PI+sin(time+i)*.3});
 for(const t of tasks){t.g.visible=abs(t.s+P.z)<90;if(!t.g.visible)continue;const d=t.dt||0;if(t.k==='valve'){t.wa.visible=t.done;t.wa.scale.set(1,1,min(1,d));if(t.done){t.sp.rotation.x+=dt*4;if(rnd()<dt*30)burst(t.x+(rnd()-.5)*2,t.y+2.4,-t.s,['#7fe6ec','#fff'],2,2.5,.1,.6)}}
  if(t.k==='cage'){t.sp.visible=!t.done;if(t.done){t.pet.position.set(t.x>0?-d*1.2:d*1.2,abs(sin(d*9))*.7,-d*7);t.pet.rotation.y=-.17;t.pet.visible=d<4}else{t.pet.position.set(0,.2+abs(sin(time*5))*.1,0);t.pet.rotation.y=PI;t.pet.visible=true}}
  if(t.k==='beacon'){t.sp.visible=t.done;t.sp.scale.set(1+sin(time*17)*.09,1+sin(time*13)*.16,1+sin(time*19)*.09);if(t.done&&rnd()<dt*14)burst(t.x,t.y+(t.auto?4.6:2.8),-t.s,['#ffb52e','#ff6b2c'],1,1.6,.1,.9,-3)}}
 rollers.forEach(q=>q.m.visible=abs(q.z-P.z)<80);caravan.forEach((c,i)=>c.position.y=abs(sin(time*1.6+i))*.03);
 // boss
 if(LV[G.lv].boss){if(B.st==='end'){B.t+=dt;const k=clamp(B.t/2.2,0,1);boss.visible=k<1;boss.scale.setScalar(1.35*(1-k*.9));B.c.visible=k>.5;B.c.position.set(0,lerp(4,7.4,clamp((B.t-1)/3,0,1))+sin(time)*.2,-287);B.c.scale.setScalar(clamp((B.t-1.1)/1.4,.01,1.35))}else boss.visible=true;
  const tr=B.st==='tired';boss.position.y=damp(boss.position.y,tr?2.5:3.5+sin(time*1.4)*.4,3,dt);boss.position.x=damp(boss.position.x,B.st==='atk'?P.x*.35:0,1.6,dt);B.r.forEach((m,i)=>{const q=i/8,rr=.35+q*2.1;m.position.set(sin(time*2.2-i*.55)*.38*(1-q*.5),-3.2+i*.52,cos(time*1.9-i*.6)*.3);m.scale.set(rr,.55+q*.5,rr);m.rotation.y=-time*(tr?2.5:8-i*.5)});B.f.position.set(sin(time*2.2-5)*.2,1.95,0);B.f.rotation.z=tr?sin(time*5)*.22:0;B.f.rotation.y=clamp((P.x-boss.position.x)*.05,-.4,.4);
  orb.visible=!!B.orb;if(B.orb===1)orb.position.set(B.ox,.95+sin(time*4)*.15,B.oz);if(B.orb===2){const u=B.ot;orb.position.set(lerp(B.ox,boss.position.x,u),lerp(1,3.6,u)+sin(u*PI)*2.4,lerp(B.oz,-283,u))}
  lamps.forEach((m,i)=>{m.visible=i<B.ph;m.rotation.y=time*2});pool.position.y=damp(pool.position.y,fin?.28:-.4,.8,dt);pool.scale.setScalar(fin&&B.t>3.4?1+min(2.6,(B.t-3.4)*.8):1);if(fin&&B.t>3.4)pool.position.y=.1+.18*max(0,1-(B.t-3.4))}else orb.visible=false;
 {  let a=0,b=0;for(const q of B.sh){if(q.t<0)continue;const u=clamp((q.t-.4)/.65,0,1);setI(MK,a++,q.x,.06,q.z,0,0,0,1.25*clamp(q.t*4,0,1));if(q.t<1.1)setI(RK,b++,q.x,lerp(15,.6,u*u),q.z,q.t*5,q.x,0,.95)}MK.count=a;RK.count=b;MK.instanceMatrix.needsUpdate=RK.instanceMatrix.needsUpdate=true;
  RG.forEach((m,i)=>{const q=B.ri[i];m.visible=!!q&&q.r>0;if(q&&q.r>0){m.position.set(q.x||0,.2,q.z??-283);m.scale.set(q.r,5,q.r)}});}
 if(fin&&B.t>2.4){RN.count=260;for(let i=0;i<260;i++)setI(RN,i,(hash(i)-.5)*26,12-((time*13+hash(i,3)*14)%14),-262-hash(i,7)*26,0,0,0,1);RN.instanceMatrix.needsUpdate=true}else RN.count=0;
 // wave
 if(wave.visible){if(wave.end){waveS+=dt*3;wave.position.y-=dt*7;if(wave.position.y<-9){wave.visible=false;wave.end=0}}else wave.position.y=.9;wave.scale.y=.68;wave.position.z=-waveS;const a=wave.m.geometry.attributes.position,c=wave.m.geometry.attributes.color,b=wave.b;for(let i=0;i<a.count;i++){const x=b[i*3],y=b[i*3+1],h=(y+4.5)/9,w=sin(x*.9+time*7)*.4+sin(x*2.1-time*9)*.25;a.setXYZ(i,x,y+w*h*1.3,-(h**2.2)*3.4-w*.5+(1-h)*0);const f=clamp((h-.6)*3.2+w*.8+sin(x*5+y*4+time*12)*.18,0,1);c.setXYZ(i,...(LV[G.lv].wc?[lerp(.2+h*.2,.75,f),lerp(.09+h*.12,.5,f),lerp(.04+h*.05,.27,f)]:[lerp(.02+h*.05,.86,f),lerp(.16+h*.22+w*.05,.97,f),lerp(.24+h*.24+w*.05,.95,f)]))}a.needsUpdate=c.needsUpdate=true;wave.m.geometry.computeVertexNormals();if(rnd()<dt*40&&G.chase)burst((rnd()-.5)*8,rnd()*4,-waveS-1.5,LV[G.lv].wc?['#c98f55','#8a5a38']:['#d9fbf6','#fff'],3,5,.22,.7)}
 // camera
 const yT=title?PI*.93+sin(time*.25)*.2:won?(fin?0:SEC.at(-1).yaw+.35):S.yaw;camYaw=damp(camYaw,yT,title?9:3.4,dt);const town=clamp(1-abs(camYaw-PI/2)/1.2,0,1),back=clamp(1-abs(camYaw-PI)/1.2,0,1)*(title||won?0:1),rd=G.ride?1:0;G.rd=damp(G.rd||0,rd,3,dt);
 let D=lerp(lerp(7.4,11.5,town),8.8,back)+G.rd*2.6,hh=lerp(lerp(3.9,2.6,town),4.6,back)+G.rd*1.5,ld=lerp(lerp(4,2.2,town),1.5,back)+G.rd*2,ly=lerp(.9,1.5,town)-back*.3;G.ar=damp(G.ar||0,S.n==='arena'&&!won?1:0,2.5,dt);if(LV[G.lv].ar&&!title&&!won){D+=4.4;hh+=4;ld-=1}if(G.fly){D+=2.6;hh+=.4;ly+=1.3}D+=G.ar*2.2;hh+=G.ar*1.3;ly+=G.ar*1.5;if(title||won){D=4.4;hh=1.7;ld=0;ly=1.05}if(fin){D=9;hh=3.6;ld=5;ly=3.1}
 camY=damp(camY,P.dead?camY:G.fly?P.y:max(gy>-50?gy:camY,P.y-(G.ride?.9:1.3)),P.gr?7:6,dt);camX=damp(camX,P.x*(title?1:LV[G.lv].ar?.88:.72),6,dt);
 const cz=P.z,cx=camX+sin(camYaw)*D,czz=cz+cos(camYaw)*D-ld*.35*town;G.shake=max(0,G.shake-dt*1.1);const k=G.shake*.5;
 cam.position.set(cx+(rnd()-.5)*k,camY+hh+(rnd()-.5)*k,czz);const off=title?(G.mode==='shop'?2.7:1.25):0;cam.lookAt(camX+(town?0:0)+off*cos(camYaw),camY+ly,cz-ld-off*sin(camYaw));
 cam.fov=damp(cam.fov,54+G.rd*9+back*5,4,dt);cam.updateProjectionMatrix();
 sky.position.copy(cam.position);ridge.position.set(cam.position.x,0,cam.position.z);water.position.z=fl(P.z/4)*4;water.position.x=0;water.position.y=G.wl;MD?.draw(dt);airDraw();$('mt').hidden=!G.mt||G.mode!=='play';if(G.mt)$('mtb').style.width=clamp(G.mt.v,0,100)+'%';
 sun.position.set(P.x+9,24+camY,P.z-9*(back>.5?-1:1)-4*town);sun.target.position.set(P.x,camY,P.z-(back>.5?1:5)*(1-town));
 chunkMeshes.forEach(m=>{if(m)m.visible=abs(m.userData.z-P.z)<(back>.5||title?95:125)&&(back>.5||title||town>.5||m.userData.z<cam.position.z+CH)});
 R.render(scene,cam);
 if(hintT>0){hintT-=dt;if(hintT<=0)$('hint').className=''}
 $('tm').textContent=fmt(G.time);$('pg').style.width=clamp(-P.z/LEN*100,0,100)+'%';
}

/* ---------- screens, input ---------- */
function show(m){G.mode=m;if(m!=='talk'&&m!=='win')G.after=false;$('stage').classList.toggle('hub',G.lv===20);$('ctx').hidden=true;if(m==='shop')drawShop();if(m==='mem')drawMem();if(m==='set')drawSet();for(const i of['title','map','talk','pause','over','win','shop','mem','set'])$('s-'+i).hidden=i!==m;$('hud').hidden=$('pad').hidden=m!=='play';if(m==='map')drawMap();if(m!=='play'){In.x=In.y=0;In.jump=false;stickId=null;$('knob').style.transform=''}}
const WHO={sahm:['سهم',`<path d="M8 8l22 26h20L72 8l-3 40-12 22-17 9-17-9-12-22z" fill="#eeb468"/><path d="M15 21l12 15-9 7zM65 21L53 36l9 7z" fill="#f4a48e"/><path d="M12 48l19 4 9 16 9-16 19-4-10 21-18 11-18-11z" fill="#fff0d2"/><ellipse cx="29" cy="45" rx="6" ry="7" fill="#fff"/><ellipse cx="51" cy="45" rx="6" ry="7" fill="#fff"/><circle cx="30" cy="46" r="3.600" fill="#20140f"/><circle cx="50" cy="46" r="3.600" fill="#20140f"/><ellipse cx="40" cy="66" rx="4.500" ry="3.500" fill="#20140f"/>`],
 nada:['ندى','#4fd6f0'],ghaith:['غيث','#7fe3a0'],sayl:['سيل','#5fa8ff'],gibli:['القبلي',`<path d="M40 30c16-14 34 0 30 16-4 14-24 16-34 14-14 0-28-6-28-18 0-13 18-20 32-12z" fill="#fff"/><ellipse cx="30" cy="42" rx="3.500" ry="5" fill="#22384a"/><ellipse cx="50" cy="42" rx="3.500" ry="5" fill="#22384a"/><path d="M34 51q6 5 12 0" stroke="#22384a" stroke-width="3" fill="none" stroke-linecap="round"/>`],shade:['؟؟؟',`<path d="M22 78c-2-26 6-34 18-34s20 8 18 34z" fill="#0a2a30"/><path d="M24 34c0-22 32-22 32 0l4 20-10-8H30l-10 8z" fill="#0a2a30"/><circle cx="34" cy="36" r="2.500" fill="#ffd05c"/><circle cx="46" cy="36" r="2.500" fill="#ffd05c"/><path d="M66 26v52" stroke="#0a2a30" stroke-width="4" stroke-linecap="round"/>`],shade0:['','' ],jackal:['ابن آوى',`<path d="M12 6l16 24h24L68 6l0 36-10 20-18 14-18-14-10-20z" fill="#a98a68"/><path d="M14 30c14-12 38-12 52 0l-3 10H17z" fill="#6b3fa0"/><path d="M26 56l14 20 14-20-14-6z" fill="#d9c3a0"/><path d="M24 44l12 4M56 44l-12 4" stroke="#ffe27a" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="47" r="2.500" fill="#18100c"/><circle cx="48" cy="47" r="2.500" fill="#18100c"/><circle cx="40" cy="72" r="4" fill="#18100c"/>`],elder:['الشيخ',`<path d="M14 76c0-20 10-26 26-26s26 6 26 26z" fill="#b72f35"/><circle cx="40" cy="34" r="18" fill="#a86c40"/><path d="M20 30c0-18 40-18 40 0l3 18-9-14H26l-9 14z" fill="#fff6e0"/><path d="M27 42c4 16 22 16 26 0-8 5-18 5-26 0z" fill="#e8e2d6"/><circle cx="33" cy="35" r="2.500" fill="#20140f"/><circle cx="47" cy="35" r="2.500" fill="#20140f"/>`]};
const face=k=>{const w=WHO[k];return'<svg viewBox="0 0 80 80">'+(w[1][0]==='#'?`<path d="M40 4c14 20 24 30 24 46a24 24 0 0 1-48 0C16 34 26 24 40 4z" fill="${w[1]}"/><ellipse cx="32" cy="47" rx="5" ry="7" fill="#fff"/><ellipse cx="48" cy="47" rx="5" ry="7" fill="#fff"/><circle cx="33" cy="48" r="3" fill="#0c2233"/><circle cx="47" cy="48" r="3" fill="#0c2233"/><path d="M36 58q4 4 8 0" stroke="#0c2233" stroke-width="2.500" fill="none" stroke-linecap="round"/>`:w[1])+'</svg>'};
let talkQ=[],talkEnd=null;
function talk(l,end){talkQ=l.slice();talkEnd=end;G.after=G.mode==='win';show('talk');nextTalk()}
function nextTalk(){const t=talkQ.shift();if(!t){const f=talkEnd;talkEnd=null;f&&f();return}const sh=t[0]==='shade0';$('tf').innerHTML=t[0]?face(sh?'shade':t[0]):'';$('tf').hidden=!t[0];$('box').classList.toggle('dark',sh);if(sh)tone(196,185,1.4,'sine',.12);$('tn').textContent=t[0]?WHO[t[0]][0]:'';$('tx').textContent=t[1];sfx.tick()}
function play(i){if(G.lv!==i||!W.children.length)load(i);else reset();talk(LV[i].intro,()=>{G.clear=0;show('play');say('مهمتك: '+LV[i].goal);hintT=5})}
let ch=0;
function drawMap(c){ch=c??min(4,fl(save.done/4));$('tabs').innerHTML=CHP.map((t,i)=>`<button class="tab${i===ch?' on':''}" data-c="${i}">${t[0]}</button>`).join('');
 $('days').innerHTML=[0,1,2,3].map(k=>{const i=ch*4+k,L=LV[i],b=save.lv[i],o=i<=save.done||b;return`<button class="day${b?' dn':i===save.done?' now':''}" data-i="${i}" ${o?'':'disabled'}><i>${i+1}</i><b>${L.name}</b><span>${o?L.goal:'لم تصل إليها بعد'}</span><em>${b?(b.time?fmt(b.time)+' · ':'')+b.jars+' جرة':'&nbsp;'}<svg viewBox="0 0 12 16" class="${save.mem[i]?'on':''}"><path d="M6 0l5 8-5 8-5-8z"/></svg></em></button>`}).join('');
 $('flow').style.width=clamp((save.done-ch*4)*33.4,0,100)+'%';$('mh').textContent=CHP[ch][1];$('ml').textContent=save.done>=20?'عاد الماء إلى الوادي. يمكنك أن تعيد أي يوم.':'ماء الواحة يكفي '+(20-save.done===2?'يومين':20-save.done===1?'يومًا واحدًا':daysTx(20-save.done))}
let sc='scarf',from='map',memRet='play';
function drawShop(){$('wal').textContent=save.wallet;$('stabs').innerHTML=Object.keys(SHOP).map(k=>`<button class="tab${k===sc?' on':''}" data-c="${k}">${SHOP[k][0]}</button>`).join('');
 $('items').innerHTML=SHOP[sc][1].map(([k,n,p,c])=>{const o=own(sc,k),e=sc!=='perk'&&save.eq[sc]===k;return`<button class="it${e?' eq':''}" data-k="${k}"><i style="background:${c||'#0a3d45'}"></i><b>${n}</b>${sc==='perk'?`<small>${PINFO[k]}</small>`:''}<em class="${!o&&p>save.wallet?'no':''}">${o?(sc==='perk'?'معك':e?'تلبسه الآن':'البس'):p+' تمرة'}</em></button>`}).join('')}
function drawMem(){const n=Object.keys(save.mem).length;$('mc').textContent=n===20?'اكتملت. واجه القبلي من جديد لترى النهاية الأخرى':n+' من 20';$('ml2').innerHTML=MEM.map((t,i)=>`<li class="${save.mem[i]?'on':''}">${save.mem[i]?t:'اليوم '+(i+1)+': ذكرى ضائعة'}</li>`).join('')}
function drawSet(){const S=save.set,o=(k,l,a)=>`<div class="op"><span>${l}</span><div>${a.map((t,i)=>`<button class="tab${S[k]===i?' on':''}" data-k="${k}" data-v="${i}">${t}</button>`).join('')}</div></div>`;$('ops').innerHTML=o('df','الصعوبة',['سهل','عادي','صعب'])+o('btn','حجم الأزرار',['صغير','متوسط','كبير'])+o('mus','الموسيقى',['بلا','تعمل'])+o('vib','الاهتزاز',['بلا','يعمل']);$('stage').style.setProperty('--b',[.84,1,1.2][S.btn])}
let rot=false,SW=0,SH=0,scale=1;
function fit(){const w=innerWidth,h=innerHeight;rot=h>w*1.05;SW=rot?h:w;SH=rot?w:h;const st=$('stage');st.style.width=SW+'px';st.style.height=SH+'px';st.style.transform=rot?`translateX(${w}px) rotate(90deg)`:'';R.setPixelRatio(min(devicePixelRatio||1,1.75)*scale);R.setSize(SW,SH,false);cam.aspect=SW/SH;cam.updateProjectionMatrix();st.style.setProperty('--u',clamp(SH/390,.62,1.5))}
addEventListener('resize',fit);
const loc=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
let stickId=null,ox=0,oy=0;const zone=$('zone');
zone.addEventListener('pointerdown',e=>{if(stickId!==null)return;stickId=e.pointerId;try{zone.setPointerCapture(stickId)}catch(_){}[ox,oy]=loc(e);$('stick').style.cssText=`left:${ox}px;top:${oy}px;bottom:auto`;$('stick').className='on'});
zone.addEventListener('pointermove',e=>{if(e.pointerId!==stickId)return;const[x,y]=loc(e);let dx=x-ox,dy=y-oy;const l=hypot(dx,dy),mx=46;if(l>mx){const over=l-mx;if(l>mx*1.5){ox+=dx/l*(l-mx*1.5);oy+=dy/l*(l-mx*1.5);$('stick').style.left=ox+'px';$('stick').style.top=oy+'px'}dx*=mx/l;dy*=mx/l}$('knob').style.transform=`translate(${dx}px,${dy}px)`;In.ax=dx/mx;In.ay=-dy/mx});
const endStick=e=>{if(e.pointerId!==stickId)return;stickId=null;In.ax=In.ay=0;$('knob').style.transform='';$('stick').className='';$('stick').style.cssText=''};zone.addEventListener('pointerup',endStick);zone.addEventListener('pointercancel',endStick);
const btn=(id,dn,up)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(_){}dn()});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>{b.classList.remove('dn');up&&up()})};
btn('bj',()=>{In.jump=true;In.jp=true},()=>In.jump=false);btn('bs',()=>{In.sp=true});
const keys={};const KEY={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(KEY[e.code]){keys[KEY[e.code]]=1;e.preventDefault()}if(e.code==='Space'&&!e.repeat&&G.mode==='play'){In.jump=In.jp=true;e.preventDefault()}if((e.code==='KeyX'||e.code==='ShiftLeft'||e.code==='KeyJ')&&!e.repeat)In.sp=true;if(e.code==='Escape'){if(G.mode==='play')show('pause');else if(G.mode==='pause')show('play')}});
addEventListener('keyup',e=>{if(KEY[e.code])keys[KEY[e.code]]=0;if(e.code==='Space')In.jump=false});
addEventListener('contextmenu',e=>e.preventDefault());
const full=()=>{try{const p=document.documentElement.requestFullscreen?.({navigationUI:'hide'});p?.then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})}catch(e){}};
$('go').onclick=()=>{initAudio();full();show('map')};$('days').onclick=e=>{const b=e.target.closest('.day');if(b&&!b.disabled){initAudio();play(+b.dataset.i)}};
$('tabs').onclick=e=>{const b=e.target.closest('.tab');if(b){sfx.tick();drawMap(+b.dataset.c)}};
$('stabs').onclick=e=>{const b=e.target.closest('.tab');if(b){sc=b.dataset.c;sfx.tick();drawShop()}};
$('items').onclick=e=>{const b=e.target.closest('.it');if(!b)return;const k=b.dataset.k,p=SHOP[sc][1].find(i=>i[0]===k)[2];if(!own(sc,k)){if(save.wallet<p){sfx.hurt();$('shm').textContent='ينقصك '+(p-save.wallet)+' تمرة';return}save.wallet-=p;save.own[sc+k]=1;sfx.life();$('shm').textContent='مبارك عليك!'}else{sfx.tick();$('shm').textContent=''}if(sc!=='perk')save.eq[sc]=k;persist();dress();drawShop()};
$('ops').onclick=e=>{const b=e.target.closest('.tab');if(b){save.set[b.dataset.k]=+b.dataset.v;persist();initAudio();sfx.tick();buzz(30);drawSet()}};
for(const i of['cset','cset2'])$(i).onclick=()=>{from=G.mode;show('set')};$('xset').onclick=()=>show(from);$('xshop').onclick=()=>{G.dates=save.wallet;ui();show('play')};$('xmem').onclick=()=>{const m=memRet;memRet='play';show(m)};$('omem').onclick=()=>{memRet='map';show('mem')};$('ohub').onclick=()=>{initAudio();goHub()};
$('ctx').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();MD?.c?.[1]()});
$('s-talk').onclick=()=>nextTalk();$('skip').onclick=e=>{e.stopPropagation();talkQ=[];nextTalk()};
$('bp').onclick=()=>show('pause');$('res').onclick=()=>{initAudio();show('play')};$('again').onclick=$('over1').onclick=$('win1').onclick=()=>{initAudio();G.clear=0;if(LV[G.lv].boss)load(G.lv);else reset();show('play')};
$('nx').onclick=()=>{if(G.lv<19&&(G.lv+1)%4)play(G.lv+1);else goHub()};$('tomap').onclick=$('tomap2').onclick=()=>{reset();show('map')};
const snd=()=>$('snd').textContent=muted?'تشغيل الصوت':'كتم الصوت';snd();$('snd').onclick=()=>{muted=!muted;if(master)master.gain.value=muted?0:.8;try{localStorage.setItem('sahm.mute',muted?'1':'0')}catch(e){}snd()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode==='play')show('pause');AC?.suspend()}else AC?.resume()});

/* ---------- loop, with automatic quality ---------- */
let last=0,slow=0,cnt=0,q=0;
function tick(dt){if(!G.bot){In.x=(keys.r?1:0)-(keys.l?1:0)||In.ax;In.y=(keys.u?1:0)-(keys.d?1:0)||In.ay}const n=max(1,Math.ceil(dt/.0167-.05));for(let i=0;i<n;i++){G.bot?.();step(dt/n)}}
function loop(t){requestAnimationFrame(loop);if(G.manual)return;const dt=min(.05,(t-last)/1000||.016);last=t;if(G.mode!=='pause'&&G.mode!=='over')tick(dt);draw(G.mode==='pause'?0:dt);music();
 if(G.mode==='play'){cnt++;if(dt>.024)slow++;if(cnt>=150){if(slow>75&&q<3){q++;if(q===1)scale=.8;if(q===2)scene.traverse(o=>o.castShadow&&!o.isLight&&chunkMeshes.includes(o)&&(o.castShadow=false));if(q===3){scale=.62;sun.castShadow=false}fit()}cnt=slow=0}}}
window.SAHM={G,P,In,jars,foes,solids,spikes,movers,secAt,step:tick,draw,reset,show,place,R,mem:()=>mem,MP,goHub,LV,load,play,md:()=>MD,refills,slows,picks,save,tasks,rollers,winds,rides,B,total:()=>TOTAL,wave:()=>waveS,yaw:()=>inYaw,cps,time:()=>time};
Object.values(FGm).forEach(g=>SHG.add(g));SHG.add(wingG);mahri.traverse(o=>o.geometry&&SHG.add(o.geometry));for(const k in ENV.day)EC[k]=0;drawSet();dress();fit();load(0);show('title');requestAnimationFrame(loop);
}
