{
const T=THREE_, $=id=>document.getElementById(id), {sin,cos,abs,min,max,PI,floor:fl,random:rnd,hypot}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)), smooth=t=>t*t*(3-2*t);
const hash=(a,b=0)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-fl(v)};
const noise=(x,y)=>{const i=fl(x),j=fl(y),u=smooth(x-i),v=smooth(y-j);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};

/* ---------- renderer ---------- */
const HAZE=0xffdcae;
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene();scene.background=new T.Color(HAZE);scene.fog=new T.Fog(HAZE,38,112);
const cam=new T.PerspectiveCamera(54,2,.1,420);
scene.add(new T.HemisphereLight(0xd6f1ff,0xc98d55,1.75));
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
 diffuseColor.rgb*=1.+(vUp>.7?rp*.028:0.)+(g-.5)*.05;`)};
const charMat=new T.MeshLambertMaterial({vertexColors:true});

/* ---------- geometry kit ---------- */
const _o=new T.Object3D(),_c=new T.Color();
function part(geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx,flat=false){
 let g=geo.index&&flat?geo.toNonIndexed():geo.clone();
 _o.position.set(x,y,z);_o.rotation.set(rx,ry,rz);_o.scale.set(sx,sy,sz);_o.updateMatrix();g.applyMatrix4(_o.matrix);
 if(flat)g.computeVertexNormals();
 g.deleteAttribute('uv');
 if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}
 const n=g.attributes.position.count,a=new Float32Array(n*3);_c.set(col);
 for(let i=0;i<n;i++){a[i*3]=_c.r;a[i*3+1]=_c.g;a[i*3+2]=_c.b}
 g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const merge=l=>T.mergeGeometries(l);
const box=new T.BoxGeometry(1,1,1),sph=new T.SphereGeometry(1,14,10),lowS=new T.IcosahedronGeometry(1,0),cone=new T.ConeGeometry(1,1,10),cone4=new T.ConeGeometry(1,1,4),cyl=new T.CylinderGeometry(1,1,1,10),taper=new T.CylinderGeometry(.75,1,1,8),caps=new T.CapsuleGeometry(1,1.4,4,10),tor=new T.TorusGeometry(1,.28,8,16);
const M=(l,m=charMat)=>{const o=new T.Mesh(merge(l),m);o.castShadow=true;return o};

/* ---------- level data ---------- */
const solids=[],jars=[],dates=[],foes=[],spikes=[],cps=[],hints=[],CH=40,chunks=[];
const LEN=1130;
const put=(s,g)=>{const i=clamp(fl(s/CH),0,40);(chunks[i]??=[]).push(g)};
const SEC=[ // start, half width, camera yaw, theme
 {n:'oasis',s:-40,w:3.6,yaw:0},{n:'lake',s:150,w:5.4,yaw:0},{n:'town',s:312,w:.5,yaw:PI/2},{n:'gorge',s:440,w:3.9,yaw:PI},{n:'dunes',s:664,w:4.4,yaw:2*PI},{n:'ruins',s:955,w:3.8,yaw:2*PI}];
const secAt=s=>{let r=SEC[0];for(const q of SEC)if(s>=q.s)r=q;return r};
const LOOK={oasis:{top:'#eebf78',side:'#b9713c',bank:['#e8b46c','#8fb04a']},lake:{top:'#d79a55',side:'#7d4a28',bank:['#ecc684','#7fae4c']},town:{top:'#e3a868',side:'#a8623a',bank:['#d99a5c','#c98650']},gorge:{top:'#dd9259',side:'#8e4930',bank:['#c26a41','#9a4b34']},dunes:{top:'#f3c479',side:'#c5803f',bank:['#f2bd6e','#e6a558']},ruins:{top:'#e9cf9f',side:'#a88258',bank:['#eec283','#d8a866']}};
function solid(s0,s1,x0,x1,y,h,o={}){const q={x:(x0+x1)/2,y:y-h/2,z:-(s0+s1)/2,hx:(x1-x0)/2,hy:h/2,hz:(s1-s0)/2,...o};solids.push(q);return q}
function floor(s0,s1,y=0,x=0,w){
 const S=secAt((s0+s1)/2),L=LOOK[S.n];w??=S.n==='town'?1.5:S.w+.1;const h=S.n==='town'?9:4;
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
 q.mesh=M(g);q.mesh.receiveShadow=true;scene.add(q.mesh);q.mesh.position.set(q.x,q.y,q.z);q.dx=q.dy=q.dz=0;movers.push(q);return q}
const movers=[];
const jar=(s,x=0,y=0,k='n')=>jars.push({s,x,y,z:-s,k,on:true,hy:.45});
const jarsRow=(s,xs,y=0,k='n')=>xs.forEach(x=>jar(s,x,y,k));
const dline=(s0,s1,n,x=0,y=0,arc=0)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;dates.push({x:typeof x==='function'?x(t):x,y:y+.55+sin(t*PI)*arc,z:-lerp(s0,s1,t),on:true})}};
const foe=(k,s,x0=-2,x1=2,sp=2,y=0)=>foes.push({k,s,x0,x1,sp,y,ph:hash(s)*6,on:true});
const cp=(s,x=0,y=0)=>{cps.push({s,x,y});jar(s,x,y,'c')};
const block=(s,x,w,h,l=1.2,c='#b9774c')=>{solid(s-l/2,s+l/2,x-w,x+w,h,h,{wall:true});put(s,part(box,c,x,h/2,-s,0,0,0,w*2,h,l,true));put(s,part(box,'#e6b27c',x,h,-s,0,0,0,w*2+.16,.18,l+.16,true));for(let i=0;i<3;i++)put(s,part(lowS,'#a8653f',x-w+hash(s,i)*2*w,.15,-s+l*.6*(i%2?1:-1),i,i,0,.3,.25,.3,true))};
function crusher(s,x,w,ph){const q=solid(s-1.1,s+1.1,x-w,x+w,6,2.6,{crush:true,ph,s});q.mesh=M([part(box,'#cdb083',0,0,0,0,0,0,w*2,2.6,2.2,true),part(box,'#8a6a45',0,-1.2,0,0,0,0,w*2+.12,.3,2.3,true),part(box,'#3f9c97',0,.25,1.11,0,0,PI/4,.62,.62,.05,true),part(box,'#f2dfb4',0,.25,1.13,0,0,PI/4,.32,.32,.05,true)]);q.mesh.receiveShadow=true;scene.add(q.mesh);q.dx=q.dy=q.dz=0;movers.push(q)}
const spike=(s,x,w,ph)=>spikes.push({s,x,w,ph,up:0});
const hint=(s,t)=>hints.push({s,t,on:true});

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
block(585,0,3.9,.8,1);block(593,0,1.4,1.7);jarsRow(589,[-2.8,2.8]);dline(600,604,4,2,.4,1.3);block(611,-2.2,1.7,1.7);jarsRow(615,[1.4,2.4]);dline(622,626,4,1,.4,1.3);block(634,2.2,1.7,1.7);dline(632,644,6,-1.6);cp(655);
/* --- 5. mahri ride --- */
floor(666,706);floor(711,742);floor(747,778);floor(783.5,816);floor(821,846);floor(852,884);floor(889,914);floor(919.5,957);
hint(667,'اقفز على ظهر المهري!');hint(677,'وجّهه يمينًا ويسارًا واقفز فوق الحفر');
const MOUNT=673,DISMOUNT=944;
dline(684,700,8,t=>sin(t*6)*2);jarsRow(697,[-2.6,2.6]);dline(705,712,5,0,.8,1.8);
block(722,-2.2,1.9,1.5);jarsRow(722,[1.6,2.5]);block(735,2.2,1.9,1.5);jarsRow(735,[-1.6,-2.5]);dline(741,748,5,-1.4,.8,1.8);
block(758,0,4.3,.7,1);jarsRow(766,[-1,0,1]);block(772,-2.8,1.4,1.5);dline(777,784.5,5,1,.8,1.8);
block(793,0,1.5,1.5);jarsRow(793,[-3,3]);dline(796,804,5,3);block(807,2.4,1.8,1.5);dline(815,822,5,-1.4,.8,1.8);block(830,0,4.3,.7,1);jarsRow(839,[-3.4,-2.4,2.4,3.4]);dline(845,853,5,0,.8,1.8);
block(862,-2.2,2,1.5);block(873,2.2,2,1.5);dline(860,876,7,t=>2.4-4.8*t);jar(879,-2,0,'q');dline(883,890,5,0,.8,1.8);block(899,0,4.3,.7,1);jarsRow(906,[-1.9,-.95,0,.95,1.9]);dline(913,920.5,5,0,.8,1.8);block(930,0,1.6,1.5);jarsRow(930,[-3,3]);dline(934,942,5);
/* --- 6. ruins --- */
floor(957,986);floor(989,1012);cp(961);jar(964,2.8,0,'s');
hint(966,'انتظر حتى ترتفع الصخرة ثم مرّ');crusher(973,-1.95,1.9,0);crusher(973,1.95,1.9,1.5);dline(977,983,4);foe('hog',981,-3,3,3);
spike(994,-1.9,1.9,0);spike(994,1.9,1.9,1.3);jarsRow(999,[-2.8,-1.9,1.9,2.8]);jar(999,-2.8,.9);crusher(1006,0,3.8,0);
raft(1014.4,1018,0,1.6,0,{mx:2,sp:1.2,stone:1});raft(1020.6,1024.2,0,1.6,.6,{mx:2.2,sp:-1.4,stone:1});raft(1026.8,1030,0,1.6,.9,{my:.8,sp:1.5,stone:1});dline(1015,1029,6,0,1.4);
floor(1032.6,1064);cp(1035);foe('scorp',1042,-3,3,4);foe('bird',1045,-3,3,3);foe('hog',1049,-3,3,3.4);jarsRow(1053,[-1.9,-.95,.95,1.9]);jar(1053,0,0,'t');jarsRow(1053,[-.95,.95],.9);spike(1059,0,3.7,0);
floor(1067,1092);crusher(1072,-1.95,1.9,0);crusher(1072,1.95,1.9,1.5);crusher(1079,0,3.8,.8);jar(1084,-2.6,0,'q');jarsRow(1084,[2.6]);foe('hog',1087,-2.4,2.4,3);dline(1091,1096,4,0,.6,1.4);
floor(1095,1101,.7);floor(1101,1106,1.4);floor(1106,1134,2.1);jarsRow(1109,[-2.6,2.6],2.1);jarsRow(1109,[-2.6,2.6],3);dline(1108,1116,5,0,2.1);
const GOAL=1119;

/* ---------- scenery ---------- */
const TH={oasis:{e:3.8,a:1.1,b:4.5,r:1.3},lake:{e:12,a:-.4,b:4,r:1.4},town:{e:3.2,a:-2.4,b:3,r:.6},gorge:{e:4,a:6.5,b:10,r:2.6},dunes:{e:4.6,a:1,b:8,r:3},ruins:{e:4.2,a:.8,b:5,r:1.6}};
function terr(s){const o={e:0,a:0,b:0,r:0};let c1=new T.Color(0),c2=new T.Color(0);for(const d of[-6,-3,0,3,6]){const n=secAt(s+d).n,t=TH[n];for(const k in o)o[k]+=t[k]/5;c1.add(new T.Color(LOOK[n].bank[0]).multiplyScalar(.2));c2.add(new T.Color(LOOK[n].bank[1]).multiplyScalar(.2))}o.c1=c1;o.c2=c2;return o}
function bankH(s,side,d,t=terr(s)){ // d: distance beyond the edge
 const k=clamp(d/2.2,0,1),far=clamp((d-2)/18,0,1);
 let h=lerp(-3.2,t.a,smooth(k))+far*far*t.b+(noise(s*.16+side*40,d*.3)-.4)*t.r*k;
 if(secAt(s).n==='town'&&side>0)h=min(h,-2.6);return h}
const XS=[0,.7,1.5,2.4,4,6.5,10,15,22,32];
for(let c=-1;c<=fl(LEN/CH)+1;c++)for(const side of[-1,1]){
 const P=[],C=[],I=[],n=16;for(let i=0;i<=n;i++){const s=c*CH+i*CH/n,t=terr(s);XS.forEach((d,j)=>{const jd=j&&j<9?d+(hash(i+c*n,j+side)-.5)*.5:d,h=j===0?-3.4:bankH(s,side,jd,t);P.push(side*(t.e+jd),h,-s-(i&&i<n?(hash(j,i+c)-.5)*.9:0));
  const g=clamp((noise(s*.12+9,d*.35+side*5)-.42)*4,0,1);const q=t.c1.clone().lerp(t.c2,j===0?1:g);q.offsetHSL(0,0,(hash(s,j)-.5)*.05-(h<-1.4?.1:0));C.push(q.r,q.g,q.b)})}
 const m=XS.length;for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+1,d=a+m,e=d+1;side>0?I.push(a,b,d,b,e,d):I.push(a,d,b,b,d,e)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
 let f=g.toNonIndexed();f.computeVertexNormals();f.setIndex([...Array(f.attributes.position.count).keys()]);put(max(0,c*CH+1),f)}
const LEAF=(()=>{const P=[],n=5;const pt=i=>{const t=i/n;return[t*2.5,.55*sin(t*2.2)-t*t*1.35,.34*sin(min(1,t*1.15)*PI)+.05]};for(let i=0;i<n;i++){const[a,b,w]=pt(i),[c,d,v]=pt(i+1);P.push(a,b,0,c,d,0,a,b-.16,w, c,d,0,c,d-.16,v,a,b-.16,w, a,b,0,a,b-.16,-w,c,d,0, c,d,0,a,b-.16,-w,c,d-.16,-v);
  P.push(a,b,0,a,b-.16,w,c,d,0, c,d,0,a,b-.16,w,c,d-.16,v, a,b,0,c,d,0,a,b-.16,-w, c,d,0,c,d-.16,-v,a,b-.16,-w)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));return g})();
function palm(s,x,y,k=1){const h=(4+hash(s,x)*2.6)*k,lx=(hash(x,s)-.5)*1.4;let px=x;for(let i=0;i<5;i++){const t=(i+.5)/5;px=x+lx*t*t;put(s,part(taper,i%2?'#9a6a3e':'#87592f',px,y+h*t,-s,0,0,-lx*t*.22,.24*k*(1.2-t*.4),h/5*1.08,.24*k*(1.2-t*.4),true))}
 for(let i=0;i<9;i++)put(s,part(LEAF,['#4f9a3c','#3f8637','#6db046'][i%3],px,y+h,-s,0,i/9*2*PI+s,(i%2)*.32,k*1.05));
 for(let i=0;i<4;i++)put(s,part(sph,'#a3491f',px+cos(i*1.6)*.3,y+h-.35,-s+sin(i*1.6)*.3,0,0,0,.16*k,.26*k,.16*k))}
function tuft(s,x,y,c='#7fae3f'){for(let i=0;i<5;i++)put(s,part(cone4,i%2?c:'#5f9438',x+(hash(i,s)-.5)*.7,y+.35,-s+(hash(s,i)-.5)*.7,(hash(i)-.5)*.6,0,(hash(i,x)-.5)*.7,.07,.7+hash(s,i)*.5,.07,true))}
function rock(s,x,y,r,c='#bd8453'){put(s,part(lowS,c,x,y,-s,hash(s)*3,hash(x)*3,0,r*1.2,r*.85,r,true))}
function house(s,x,y,w,h,d,c){put(s,part(box,c,x,y+h/2,-s,0,0,0,w,h,d,true));put(s,part(box,'#f3d6a4',x,y+h,-s,0,0,0,w+.25,.28,d+.25,true));
 for(const k of[-1,1])for(const j of[-1,1])put(s,part(cone4,'#f3d6a4',x+k*w/2,y+h+.42,-s+j*d/2,0,PI/4,0,.32,.7,.32,true));
 const f=x>0?-1:1;put(s,part(box,'#2f7f86',x+f*w/2,y+.85,-s,0,0,0,.08,1.7,.95,true));put(s,part(box,'#5b3a24',x+f*w/2,y+h*.72,-s+d*.28,0,0,0,.08,.55,.5,true));put(s,part(box,'#5b3a24',x+f*w/2,y+h*.72,-s-d*.28,0,0,0,.08,.55,.5,true));
 for(let i=-1;i<2;i++)put(s,part(cyl,'#7a4d2c',x+f*(w/2+.2),y+h-.4,-s+i*d*.3,0,0,PI/2,.07,.6,.07))}
function column(s,x,y,h,broken){put(s,part(box,'#d8bd90',x,y+.2,-s,0,0,0,1.15,.4,1.15,true));put(s,part(cyl,'#efdcb4',x,y+.4+h/2,-s,0,0,0,.4,h,.4,true));for(let i=0;i<6;i++)put(s,part(box,'#d5ba8b',x+cos(i*PI/3)*.4,y+.4+h/2,-s+sin(i*PI/3)*.4,0,-i*PI/3,0,.07,h,.12,true));if(!broken){put(s,part(taper,'#e2c899',x,y+h+.6,-s,PI,0,0,.62,.45,.62,true));put(s,part(box,'#d8bd90',x,y+h+.95,-s,0,0,0,1.25,.3,1.25,true))}else put(s,part(lowS,'#dcc296',x,y+h+.4,-s,s,0,0,.38,.3,.38,true))}
for(let s=-10;s<LEN+30;s+=2.2)for(const side of[-1,1]){const S=secAt(s).n,r=hash(s,side),r2=hash(side*3,s),t=terr(s),at=d=>[side*(t.e+d),bankH(s,side,d,t)];let x,y;
 if(S==='oasis'){[x,y]=at(1.9+r2*1.3);if(r<.32)palm(s,x,y-.2);else if(r<.65)tuft(s,x,y);else if(r<.8)rock(s,x,y,.5);if(r2<.25){[x,y]=at(8+r*9);palm(s,x,y-.3,1.25)}if(r2>.93){[x,y]=at(7);house(s,x,y-.4,3.6,3,4,'#d99e63')}}
 if(S==='lake'){[x,y]=at(2+r2*2);if(r<.36)palm(s,x,y-.2,1.2);else if(r<.7)tuft(s,x,y);x=side*(6.6+r2*4);if(r>.55)for(let i=0;i<3;i++)put(s,part(cyl,i%2?'#5fae4e':'#4a9a48',x+cos(i*2)*.8,-1.42,-s+sin(i*2)*.8,0,0,0,.6,.05,.6));if(r<.2)tuft(s,x,-1.5,'#93b851');if(r>.9)put(s,part(sph,'#ff8fb0',x,-1.2,-s,0,0,0,.22,.2,.22))}
 if(S==='gorge'){if(r<.5){[x,y]=at(1.6+r2);rock(s,x,y,1+r2,'#b2603c')}else if(r<.62){[x,y]=at(3);tuft(s,x,y+.1,'#b7a04a')}}
 if(S==='dunes'){[x,y]=at(2.4+r2*3);if(r<.1)palm(s,x,y-.2,.9);else if(r<.28)tuft(s,x,y,'#b3a24b');else if(r<.42)rock(s,x,y,.8,'#cf9556')}
 if(S==='ruins'){[x,y]=at(1.2);if(fl(s/2.2)%3===0)column(s,x,y-.4,r<.45?1.3+r*2:4.6,r<.45);else if(r<.3)put(s,part(box,'#d9bf92',x,y+.2,-s,r,r2*3,0,1.1,.7,.8,true));if(r2<.14){[x,y]=at(9);palm(s,x,y-.3,1.2)}}
}
// town backdrop on the far side (camera looks from +x)
for(let s=314;s<438;s+=5.6){const h=5+hash(s)*4;house(s,-5.4-hash(s,2)*.8,-2.4,4,h+2,5.4,['#d08f58','#dfa56c','#c78350'][fl(hash(s,5)*3)]);if(hash(s,9)<.45)palm(s+2.7,-9,-1,1.9);for(let i=0;i<2;i++)put(s,part(box,['#c8433a','#2f8f94','#f0c04c'][fl(hash(s,i)*3)],-3.1,2.2+i*1.4+hash(s,4),-s+(i-.5)*2.2,0,0,0,.06,.9,1.2,true))}
for(let i=0;i<4;i++)palm(330+i*28,-11,0,2.3);
// dam at the start of the gorge, gate at its end, arch before the ruins
for(const x of[-5.4,5.4]){put(441,part(box,'#a95d3b',x,2.4,-441,0,0,0,3,9,2,true));put(659,part(box,'#c98650',x,2.4,-660,0,0,0,3,9,2.2,true))}put(659,part(box,'#e0b277',0,7.4,-660,0,0,0,14,1.4,2.6,true));
for(const s of[958,1104]){const y=s>1000?1.4:0;for(const x of[-4.4,4.4])put(s,part(box,'#e2cc9f',x,y+2.6,-s,0,0,0,1.6,6,1.8,true));put(s,part(box,'#efdcb4',0,y+6,-s,0,0,0,11,1.1,2.2,true));put(s,part(box,'#2f9a98',0,y+6,-s+1.12,0,0,0,7,.5,.06,true));put(s,part(cone4,'#e2cc9f',0,y+7.2,-s,0,PI/4,0,3.4,1.4,1.2,true))}
const chunkMeshes=chunks.map((l,i)=>{if(!l)return null;const m=new T.Mesh(merge(l),worldMat);m.receiveShadow=true;m.castShadow=true;m.frustumCulled=false;m.userData.z=-(i+.5)*CH;scene.add(m);return m});

/* sky, sun, far dunes */
const sky=new T.Mesh(new T.SphereGeometry(380,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(vec3(1.,.863,.682),vec3(.50,.84,.86),smoothstep(-.02,.26,h));c=mix(c,vec3(.13,.55,.76),smoothstep(.2,.8,h));
 vec3 L=normalize(vec3(.45,.34,-.8));float a=max(dot(d,L),0.);c+=vec3(1.,.8,.45)*(smoothstep(.9965,.9975,a)*.9+pow(a,24.)*.32);
 float w=sin(d.x*9.+d.z*4.+sin(d.y*30.)*.9)*sin(d.y*46.+d.x*3.);c=mix(c,vec3(1.,.97,.9),smoothstep(.35,.9,w)*smoothstep(.08,.2,h)*smoothstep(.62,.3,h)*.55);gl_FragColor=vec4(c,1.);}`}));sky.renderOrder=-2;scene.add(sky);
const ridge=(()=>{const P=[],C=[],I=[],n=96;[[250,26,'#f0b67c'],[215,17,'#e79f62']].forEach(([r,h,c],k)=>{const b=P.length/3;_c.set(c);for(let i=0;i<=n;i++){const a=i/n*2*PI,y=-14+h*(.45+.55*noise(cos(a)*3+9+k*7,sin(a)*3+9))+(noise(i*.5,k)*3);P.push(cos(a)*r,y,sin(a)*r,cos(a)*r,-60,sin(a)*r);for(let q=0;q<2;q++)C.push(_c.r,_c.g,_c.b);if(i<n)I.push(b+i*2,b+i*2+1,b+i*2+2,b+i*2+1,b+i*2+3,b+i*2+2)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}));m.material.defines={FLAT_WORLD:1};m.renderOrder=-1;m.frustumCulled=false;scene.add(m);return m})();
const waterU={t:{value:0}};
const waterMat=new T.MeshLambertMaterial({color:0x2fb3b5});waterMat.onBeforeCompile=s=>{s.uniforms.uT=waterU.t;s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='uniform float uT;varying vec3 vWP;\n'+s.fragmentShader.replace('#include <color_fragment>',`vec2 q=vWP.xz;float a=sin(q.x*1.1+uT+sin(q.y*.8+uT*.7)*1.5),b=sin(q.y*1.5-uT*1.2+sin(q.x*1.2)*1.3);float f=smoothstep(.72,.95,a*b);diffuseColor.rgb=mix(mix(vec3(.02,.36,.42),vec3(.06,.52,.54),a*.5+.5),vec3(.72,.95,.9),f);`)};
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
 i:[part(box,'#8d8478',0,.45,0,0,0,0,.88,.9,.88,true),part(box,'#6d655c',0,.45,0,0,0,0,.92,.16,.92,true)],
 c:[part(lathe,'#fff0cf'),band('#c8433a',.42,.455,.14),band('#1f7a4d',.6,.4,.1),band('#1b1b1b',.25,.43,.08)]};
const JM={};for(const k in JG){JM[k]=inst(merge(JG[k]),jars.filter(j=>j.k===k).length||1);JM[k].receiveShadow=true}
const DM=inst(merge([part(caps,'#8f3f17',0,0,0,0,0,.35,.13),part(caps,'#d98a3d',-.05,.05,.03,0,0,.35,.07),part(cyl,'#6aa03e',-.13,.27,0,0,0,.35,.05,.09,.05)]),90,charMat,false);
const PM=inst(merge([part(lowS,'#ffffff',0,0,0,0,0,0,1,1,1,true)]),200,new T.MeshLambertMaterial({}),false);PM.setColorAt(0,new T.Color(1,1,1));
const parts=[];const burst=(x,y,z,c,n=10,sp=5,sz=.14,life=.7,g=14)=>{for(let i=0;i<n&&parts.length<200;i++){const a=rnd()*2*PI,u=rnd();parts.push({x,y,z,vx:cos(a)*sp*u,vy:sp*(.3+rnd()*.8),vz:sin(a)*sp*u,c:Array.isArray(c)?c[fl(rnd()*c.length)]:c,sz:sz*(.6+rnd()*.8),life,t:life,g,r:rnd()*6})}};
const SPM=inst(merge([-.75,-.25,.25,.75].flatMap(x=>[-.4,0,.4].map(z=>part(cone4,'#8b8f95',x,.4,z,0,.6,0,.13,.8,.13,true)))),40);
const FG={
 scorp:[part(sph,'#7c2f2a',0,.32,0,0,0,0,.42,.24,.55),part(sph,'#993d33',0,.36,.42,0,0,0,.3,.2,.26),...[0,1,2,3].map(i=>part(sph,i>2?'#ffb52e':'#8c362f',0,.5+i*.24,-.5+(i>1?(i-1)*.17:-.08*i),0,0,0,.17-.02*i)),...[-1,1].flatMap(k=>[part(caps,'#7c2f2a',k*.46,.3,.62,PI/2,0,k*.5,.08),part(sph,'#b34b3c',k*.56,.32,.88,0,0,0,.17,.12,.24),part(sph,'#fff',k*.13,.54,.6,0,0,0,.1),part(sph,'#111',k*.13,.55,.68,0,0,0,.055),...[0,1,2].map(i=>part(caps,'#5f221f',k*.5,.18,-.25+i*.25,0,0,k*.9,.05))])],
 hog:[part(sph,'#6b4a35',0,.44,-.05,0,0,0,.48,.42,.56),part(sph,'#e9c79c',0,.36,.42,0,0,0,.28,.25,.3),part(sph,'#1a1210',0,.38,.73,0,0,0,.075),...[-1,1].flatMap(k=>[part(sph,'#fff',k*.13,.5,.62,0,0,0,.085),part(sph,'#111',k*.13,.5,.69,0,0,0,.045),part(sph,'#4d3324',k*.24,.08,.2,0,0,0,.12)]),...[...Array(26)].map((_,i)=>{const a=(i%7)/7*PI-PI/2+(i>12?.2:0),b=-1.2+fl(i/7)*.62;const x=sin(a)*cos(b*.8),y=cos(a),z=sin(b)*1.05;return part(cone4,i%2?'#f1dfbd':'#3c281d',x*.5,.44+y*.42*cos(b*.7),z*.52-.08,b*.8,0,-a,.075,.42,.075,true)})],
 bird:[part(sph,'#3b3340',0,0,0,.2,0,0,.34,.3,.5),part(sph,'#e7dccb',0,.1,.42,0,0,0,.2),part(sph,'#d86a4a',0,.3,.6,0,0,0,.17),part(cone,'#ffc247',0,.24,.82,PI/2,0,0,.08,.26,.08),...[-1,1].flatMap(k=>[part(sph,'#fff',k*.09,.36,.7,0,0,0,.06),part(sph,'#111',k*.09,.36,.75,0,0,0,.032)]),part(box,'#2a2430',0,0,-.55,0,0,0,.36,.05,.4)]};
const FGm={};for(const k in FG)FGm[k]=merge(FG[k]);const wingG=merge([part(box,'#4b4152',.5,0,0,0,0,0,1,.06,.5),part(box,'#2a2430',1.1,0,-.06,0,0,0,.4,.05,.4)]);
foes.forEach(f=>{f.g=new T.Group();const m=new T.Mesh(FGm[f.k],charMat);m.castShadow=true;f.g.add(m);if(f.k==='bird'){f.w=[1,-1].map(k=>{const w=new T.Mesh(wingG,charMat);w.position.set(k*.25,.08,0);w.scale.x=k;w.castShadow=true;f.g.add(w);return w})}else f.g.scale.setScalar(1.15);scene.add(f.g)});
charMat.side=T.DoubleSide;
const flags=cps.map(c=>{const g=new T.Group();g.add(M([part(cyl,'#7a4d2c',0,1.5,0,0,0,0,.06,3,.06),part(sph,'#ffd76b',0,3.05,0,0,0,0,.12)]));const f=M([part(box,'#2f9a98',.6,0,0,0,0,0,1.2,.7,.05),part(sph,'#fff1cf',.6,0,0,0,0,0,.2,.2,.06)]);f.position.y=.4;g.add(f);g.position.set(c.s>312&&c.s<440?-1.1:(secAt(c.s).w-.5),c.y,-c.s);g.f=f;scene.add(g);return g});
// goal: the stolen drop
const drop=new T.Group();{const m=new T.Mesh(new T.LatheGeometry([[0,-.7],[.42,-.55],[.58,-.2],[.45,.2],[.2,.62],[0,1]].map(a=>new T.Vector2(...a)),20),new T.MeshLambertMaterial({color:0x4fd6f0,emissive:0x1184b8,transparent:true,opacity:.9}));drop.add(m);const r=new T.Mesh(new T.TorusGeometry(1.05,.05,8,40),new T.MeshBasicMaterial({color:0xfff3c4}));r.rotation.x=PI/2;drop.add(r);drop.position.set(0,3.7,-GOAL);scene.add(drop);const p=M([part(cyl,'#e2cc9f',0,2.35,-GOAL,0,0,0,1.3,.5,1.3),part(cyl,'#2f9a98',0,2.62,-GOAL,0,0,0,1,.06,1)]);scene.add(p)}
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
const swirl=new T.Mesh(new T.CylinderGeometry(1.05,.7,1.15,24,1,true),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},a:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t,a;void main(){float s=fract(v.x*3.+v.y*.7-t*3.);float k=smoothstep(.45,1.,s)*sin(v.y*3.14);gl_FragColor=vec4(vec3(1.,.78,.42)*k*a,k*a);}'}));scene.add(swirl);
const amulet=M([part(sph,'#2c6fd0',0,0,0,0,0,0,.2,.2,.08),part(sph,'#fff',0,0,-.05,0,0,0,.13,.13,.06),part(sph,'#123',0,0,-.1,0,0,0,.06,.06,.04),part(tor,'#ffd76b',0,0,0,0,0,0,.2,.2,.1)]);scene.add(amulet);
const blob=new T.Mesh(new T.CircleGeometry(.42,20).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x4a2412,transparent:true,opacity:.42,depthWrite:false}));scene.add(blob);
const boom=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:0xffc04a,transparent:true}));boom.visible=false;scene.add(boom);
// Mahri camel
const mahri=new T.Group(),MH={};{const c='#f0dcb8',d='#d9bd8c';const b=MH.b=new T.Group();mahri.add(b);b.add(M([part(sph,c,0,1.75,0,0,0,0,.5,.5,.98),part(sph,c,0,2.2,.05,0,0,0,.34,.42,.42),part(box,'#b72f35',0,2.18,.05,0,0,0,.95,.1,.85),part(box,'#2f8f94',.49,1.85,.05,0,0,0,.05,.62,.8),part(box,'#2f8f94',-.49,1.85,.05,0,0,0,.05,.62,.8),part(box,'#ffd76b',.52,1.62,.05,0,0,0,.05,.09,.8),part(box,'#ffd76b',-.52,1.62,.05,0,0,0,.05,.09,.8),part(caps,d,0,1.7,1,.4,0,0,.06,.25,.06)]));
 const n=MH.n=new T.Group();n.position.set(0,1.75,-.8);b.add(n);n.add(M([part(caps,c,0,.45,-.35,-.75,0,0,.18,.5,.2),part(caps,c,0,1.05,-.62,-.1,0,0,.15,.32,.16),part(sph,c,0,1.55,-.8,.2,0,0,.2,.2,.38),part(sph,d,0,1.47,-1.1,0,0,0,.15,.13,.17),...[-1,1].flatMap(k=>[part(sph,'#1b1310',k*.17,1.63,-.85,0,0,0,.05),part(cone,d,k*.16,1.78,-.6,0,0,-k*.6,.06,.2,.05)]),part(tor,'#b72f35',0,1.5,-.95,0,0,0,.17,.17,.12)]));
 for(let i=0;i<4;i++){const l=M([part(caps,c,0,-.4,0,0,0,0,.14,.28,.14),part(caps,d,0,-1.02,0,0,0,0,.09,.3,.09),part(sph,'#b9935e',0,-1.42,-.05,0,0,0,.17,.08,.2)]);l.position.set(i%2?.28:-.28,1.5,i<2?-.6:.62);mahri.add(l);MH['l'+i]=l}scene.add(mahri)}

/* ---------- audio ---------- */
let AC,master,musicG,muted=false;try{muted=localStorage.getItem('sahm.mute')==='1'}catch(e){}
function initAudio(){if(AC){AC.resume();return}try{AC=new(window.AudioContext||webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:.8;const cmp=AC.createDynamicsCompressor();master.connect(cmp);cmp.connect(AC.destination);musicG=AC.createGain();musicG.gain.value=.34;musicG.connect(master);nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;nextT=AC.currentTime+.1}catch(e){AC=null}}
let nb,nextT=0,stepN=0;
function tone(f0,f1,d,type='sine',v=.3,t=0,out=master){if(!AC)return;const n=AC.currentTime+t,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(max(20,f1),n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(out);o.start(n);o.stop(n+d+.02)}
function hiss(f,q,d,v=.3,t=0,type='bandpass',out=master,abst){if(!AC)return;const n=abst??AC.currentTime+t,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nb;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(b);b.connect(g);g.connect(out);s.start(n,rnd()*.5);s.stop(n+d+.02)}
const sfx={jump:()=>tone(280,620,.16,'triangle',.28),spin:()=>{hiss(900,1.2,.3,.4);tone(200,520,.25,'sawtooth',.05)},jar:()=>{hiss(1900,1.5,.16,.5);hiss(700,2,.1,.5);tone(520,180,.1,'square',.08)},date:()=>{tone(880,1180,.07,'sine',.13);tone(1320,1320,.08,'sine',.09,.05)},foe:()=>{tone(420,90,.2,'square',.13);hiss(500,1,.12,.35)},boing:()=>tone(180,820,.28,'triangle',.32),die:()=>{[520,440,350,230].forEach((f,i)=>tone(f,f*.9,.2,'triangle',.28,i*.13))},hurt:()=>tone(500,150,.25,'sawtooth',.14),cp:()=>[523,659,784,1046].forEach((f,i)=>tone(f,f,.25,'triangle',.2,i*.09)),boom:()=>{hiss(160,.6,.7,1,0,'lowpass');tone(120,35,.5,'sine',.6)},tick:()=>tone(1100,1100,.06,'square',.12),slam:()=>{hiss(120,.7,.25,.5,0,'lowpass');tone(80,40,.2,'sine',.35)},life:()=>[659,784,988,1318].forEach((f,i)=>tone(f,f,.18,'square',.08,i*.08)),win:()=>[523,659,784,1046,784,1046,1318].forEach((f,i)=>tone(f,f,.4,'triangle',.22,i*.14)),land:()=>hiss(260,1,.07,.18)};
// original tune on a Hijaz scale over a maqsum beat
const HZ=[0,1,4,5,7,8,10,12],TUNE=[4,-1,5,4,3,-1,2,-1,3,2,1,-1,0,-1,-1,-1,0,-1,2,3,4,-1,4,5,6,5,4,-1,3,2,1,2, 7,-1,7,6,5,-1,4,-1,5,6,5,4,3,-1,-1,-1,4,3,2,-1,3,2,1,-1,2,1,0,-1,0,-1,-1,-1];
function pluck(f,t,v){const o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain(),b=AC.createBiquadFilter();o.type='sawtooth';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2.003;b.type='lowpass';b.frequency.setValueAtTime(3200,t);b.frequency.exponentialRampToValueAtTime(500,t+.3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+.42);o.connect(b);o2.connect(b);b.connect(g);g.connect(musicG);o.start(t);o2.start(t);o.stop(t+.45);o2.stop(t+.45)}
function dum(t,v){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(62,t+.13);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(musicG);o.start(t);o.stop(t+.26)}
function music(){if(!AC||AC.state!=='running')return;if(nextT<AC.currentTime)nextT=AC.currentTime+.05;const fast=G.chase||G.ride,sp=60/(fast?152:118)/2;while(nextT<AC.currentTime+.15){const b=stepN%8,k=fl(stepN/64)%2;if(b===0||b===4)dum(nextT,.95);if(b===1||b===3||b===6)hiss(2300,1.2,.06,.6,0,'bandpass',musicG,nextT);if(fast||stepN%2)hiss(7000,1,.03,.16,0,'highpass',musicG,nextT);const n=TUNE[stepN%64];if(n>=0)pluck(293.7*2**(HZ[n]/12)*(k?1:.5)*(fast?1:1),nextT,.36);if(b===0)pluck(73.4*(stepN%32>=24?1.0595:1),nextT,.5);stepN++;nextT+=sp}}

/* ---------- state ---------- */
const NC={i:1,c:1,b:1};
const G={mode:'title',lives:5,dates:0,time:0,chase:false,ride:false,cp:0,deaths:0,best:null,shake:0};
try{G.best=JSON.parse(localStorage.getItem('sahm.l1')||'null')}catch(e){}
const TOTAL=jars.filter(j=>!NC[j.k]).length;
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,face:0,gr:false,co:0,jb:0,spin:0,sc:0,inv:0,shield:false,dead:0,held:false,on:null,run:0,land:0,air:0};
const In={x:0,y:0,jump:false,jp:false,sp:false,ax:0,ay:0};
let camYaw=0,inYaw=0,camY=0,camX=0,latA=null,waveS=0,time=0,hintT=0;
const SPAWN={s:0,x:0,y:0};
const ui=()=>{$('nd').textContent=G.dates;$('nj').textContent=jars.filter(j=>!j.on&&!NC[j.k]).length+'/'+TOTAL;$('nl').textContent=G.lives};
const say=t=>{$('hint').textContent=t;$('hint').className='on';hintT=3.6};
function place(s,x,y){Object.assign(P,{x,y,z:-s,vx:0,vy:0,vz:0,dead:0,gr:true,inv:1.2,spin:0,on:null,face:0});const S=secAt(s+4);camYaw=S.yaw;inYaw=camYaw;camY=y;camX=x;G.chase=false;G.ride=false;wave.visible=false;mahri.visible=true;mahri.position.set(0,0,-MOUNT-1.6);latA=null}
function reset(){G.lives=5;G.dates=0;G.time=0;G.deaths=0;P.shield=false;jars.forEach(j=>{j.on=true;j.sv=false;j.fuse=0});foes.forEach(f=>{f.on=true;f.sv=false;f.fly=0});dates.forEach(d=>{d.on=true;d.sv=false});hints.forEach(h=>h.on=true);cps.forEach(c=>c.hit=false);Object.assign(SPAWN,{s:0,x:0,y:0});place(0,0,0);ui()}
function respawn(){jars.forEach(j=>{if(!j.sv){j.on=true;j.fuse=0}});foes.forEach(f=>{if(!f.sv){f.on=true;f.fly=0}});dates.forEach(d=>{if(!d.sv)d.on=true});movers.forEach(m=>m.sk=0);place(SPAWN.s,SPAWN.x,SPAWN.y);ui()}
function die(){if(P.dead||G.mode!=='play')return;P.dead=.001;P.vy=9;P.shield=false;G.deaths++;G.shake=.4;sfx.die();burst(P.x,P.y+.8,P.z,['#fff0d2','#eeb468','#ffd76b'],14,5)}
function hurt(){if(P.inv>0||P.dead)return;if(P.shield){P.shield=false;P.inv=1.8;G.shake=.25;sfx.hurt();burst(P.x,P.y+1,P.z,['#2c6fd0','#fff'],14,5);return}die()}
function addDates(n){G.dates+=n;while(G.dates>=100){G.dates-=100;G.lives++;sfx.life()}ui()}
function breakJar(j,by){if(!j.on||j.k==='i')return;if(j.k==='b'){j.sq=.3;return}if(j.k==='t'){if(by==='stomp'){if(!j.fuse){j.fuse=2.4;j.tk=3}return}explode(j);return}
 j.on=false;sfx.jar();const c={n:['#cf6f3a','#a9532a','#f4d9a0'],b:['#e8b13c','#c8433a'],q:['#2f9a98','#ffe08a'],s:['#2c5fae','#fff'],c:['#fff0cf','#c8433a']}[j.k];burst(j.x,j.y+.45,j.z,c,13,5.5,.15);
 if(j.k==='c'){const i=cps.findIndex(c=>c.s===j.s);cps[i].hit=true;Object.assign(SPAWN,cps[i]);sfx.cp();say('نقطة حفظ');[jars,foes,dates].forEach(l=>l.forEach(q=>{if(!q.on)q.sv=true}))}
 else if(j.k==='q'){G.lives++;sfx.life();say('حياة إضافية')}else if(j.k==='s'){P.shield=true;sfx.cp();say('التميمة تحميك من ضربة واحدة')}else{addDates(2+fl(hash(j.s,j.x)*4));for(let i=0;i<4;i++)parts.length<200&&parts.push({x:j.x,y:j.y+.5,z:j.z,vx:(rnd()-.5)*5,vy:5,vz:(rnd()-.5)*5,c:'#a3491f',sz:.13,life:.6,t:.6,home:1,g:0,r:0})}ui()}
function explode(j){if(!j.on)return;j.on=false;sfx.boom();G.shake=.55;boom.visible=true;boom.t=.35;boom.position.set(j.x,j.y+.5,j.z);burst(j.x,j.y+.6,j.z,['#ffb52e','#ff6b2c','#4a3a34','#fff1cf'],26,9,.24,.8);
 jars.forEach(q=>{if(q.on&&q!==j&&q.k!=='c'&&hypot(q.x-j.x,q.y-j.y,q.z-j.z)<2.6){if(q.k==='t')q.fuse=q.fuse||.12,q.tk=0;else if(q.k!=='s'&&q.k!=='q')breakJar(q);else breakJar(q)}});foes.forEach(f=>{if(f.on&&!f.fly&&hypot(f.x-j.x,f.z-j.z)<2.8)f.fly=.01});if(hypot(P.x-j.x,P.y-j.y,P.z-j.z)<2.5)hurt();ui()}

/* ---------- collision ---------- */
const HR=.34,HH=1.25;let near=[];
const hits=(b,x=P.x,y=P.y,z=P.z)=>abs(x-b.x)<b.hx+HR-.004&&abs(z-b.z)<b.hz+HR-.004&&y<b.y+b.hy-.001&&y+HH>b.y-b.hy+.001;
function gather(){near=[];for(const b of solids)if(abs(b.z-P.z)<b.hz+3.2)near.push(b);for(const j of jars)if(j.on&&abs(j.z-P.z)<3)near.push({x:j.x,y:j.y+.45,z:j.z,hx:.42,hy:.45,hz:.42,j})}
const groundY=(x,z,y)=>{let g=-99;for(const b of near)if(abs(x-b.x)<b.hx+.2&&abs(z-b.z)<b.hz+.2&&b.y+b.hy<=y+.3)g=max(g,b.y+b.hy);return g};

function step(dt){
 time+=dt;waterU.t.value=time;const s=-P.z,S=secAt(s);
 // moving things
 for(const m of movers){const ox=m.x,oy=m.y,oz=m.z;if(m.crush){const c=(time+m.ph)%3,b=c<1.5?3.3:c<1.72?lerp(3.3,0,((c-1.5)/.22)**2):c<2.2?0:lerp(0,3.3,(c-2.2)/.8);const was=m.y;m.y=b+1.3;if(m.was>.05&&b<=.05&&abs(m.z-P.z)<16)sfx.slam(),abs(m.z-P.z)<8&&(G.shake=max(G.shake,.12)),burst(m.x,.1,m.z+1.1,'#e6cfa0',6,3,.13,.5);m.was=b}
  else{if(m.mx)m.x=m.bx+sin(time*m.sp)*m.mx;if(m.my)m.y=m.base+sin(time*m.sp)*m.my;if(m.sink){m.sk=clamp((m.sk||0)+(P.on===m?dt*.9:-dt*.7),0,2.6);m.y=m.base-max(0,m.sk-.45)}else if(!m.my)m.y=m.base+sin(time*1.6+m.z)*.04}
  m.dx=m.x-ox;m.dy=m.y-oy;m.dz=m.z-oz;m.mesh.position.set(m.x,m.y,m.z)}
 for(const k of spikes){const c=(time+k.ph)%2.6;k.up=c<1.3?0:c<1.42?(c-1.3)/.12:c<2.3?1:1-(c-2.3)/.3;k.warn=c>.9&&c<1.3}
 for(const f of foes){if(!f.on)continue;const o=f.x??f.x0,zz=f.x0===f.x1;if(f.fly){f.fly+=dt;f.x+=f.kx*dt||0;f.g.position.y+=(9-f.fly*22)*dt;f.zz-=(f.kz||9)*dt;f.g.position.x=f.x;f.g.position.z=f.zz;f.g.rotation.x+=dt*14;if(f.fly>.8)f.on=false;continue}
  const a=time*f.sp/max(1,(f.x1-f.x0)/2)*1.1+f.ph,w=sin(a);f.x=zz?0:lerp(f.x0,f.x1,w*.5+.5);f.zz=-f.s+(zz?w*1.8:0);const dir=cos(a);f.yy=f.y+(f.k==='bird'?1.05+sin(time*2.4+f.ph)*.5:abs(sin(time*9))*.05);
  f.g.position.set(f.x,f.yy,f.zz);f.g.rotation.x=0;f.g.rotation.y=damp(f.g.rotation.y,zz?(dir>0?0:PI):(dir>0?PI/2:-PI/2)*.8,8,dt);if(f.w)f.w.forEach((q,i)=>q.rotation.z=(i?-1:1)*sin(time*11)*.7);f.g.rotation.z=f.k==='bird'?0:sin(time*12)*.05}
 for(const j of jars)if(j.on&&j.fuse){j.fuse-=dt;const k=Math.ceil(j.fuse/.8);if(k<j.tk){j.tk=k;sfx.tick()}if(j.fuse<=0)explode(j)}
 if(G.mode!=='play')return;
 if(P.dead){P.dead+=dt;P.vy-=26*dt;P.y+=P.vy*dt;if(P.dead>1.35){G.lives--;if(G.lives<0){G.lives=0;show('over')}else respawn()}return}
 G.time+=dt;P.inv-=dt;P.sc-=dt;P.spin-=dt;P.jb-=dt;P.co-=dt;P.land-=dt;
 for(const h of hints)if(h.on&&s>h.s&&s<h.s+8){h.on=false;say(h.t)}
 // input relative to camera; the old mapping holds while the stick is held through a camera turn
 const im=min(1,hypot(In.x,In.y)),ia=Math.atan2(In.y,In.x);
 if(im<.2){latA=null;inYaw=S.yaw}else if(latA===null){latA=ia;inYaw=S.yaw}else if(abs(Math.atan2(sin(ia-latA),cos(ia-latA)))>.7){latA=ia;inYaw=S.yaw}else if(inYaw===S.yaw)latA=ia;
 let wx=0,wz=0;if(im>.15){wx=In.x*cos(inYaw)-In.y*sin(inYaw);wz=-In.x*sin(inYaw)-In.y*cos(inYaw);const l=hypot(wx,wz)||1,k=min(1,im*1.15)/l;wx*=k;wz*=k}
 if(S.n==='town'){wx=0;wz=abs(wz)>.25?Math.sign(wz)*min(1,abs(wz)*1.2):0}
 const SP=8.4;
 if(G.ride){const v=15;P.vz=damp(P.vz,-v,5,dt);P.vx=damp(P.vx,(im>.15?In.x:0)*9,9,dt);if(s>DISMOUNT){G.ride=false;P.vy=9;P.gr=false;mahri.userData.run=1;sfx.boing();say('أحسنت! المهري أوصلك إلى الآثار')}}
 else{const ac=P.gr?13:8;P.vx=damp(P.vx,wx*SP,ac,dt);P.vz=damp(P.vz,wz*SP,ac,dt)}
 if(In.jp){P.jb=.13;In.jp=false}
 if(In.sp){In.sp=false;if(P.sc<=0){P.spin=.42;P.sc=.62;sfx.spin()}}
 if(P.jb>0&&(P.gr||P.co>0)){P.vy=G.ride?12.8:11.9;P.gr=false;P.co=0;P.jb=0;P.held=true;P.on=null;sfx.jump();burst(P.x,P.y+.05,P.z,'#f3d9a6',5,2,.1,.35,4)}
 if(!In.jump&&P.held&&P.vy>4.5&&!P.bn)P.vy=damp(P.vy,4.5,24,dt);if(P.vy<=0){P.held=false;P.bn=false}
 gather();
 if(P.on&&P.gr){P.x+=P.on.dx||0;P.y+=P.on.dy||0;P.z+=P.on.dz||0}
 const tryJar=b=>{if(!b.j)return false;if(P.spin>0||G.ride){if(b.j.k==='b'&&!G.ride){b.j.sq=.3;return false}if(b.j.k==='i')return false;breakJar(b.j,'spin');b.hx=-9;return true}return false};
 // x
 P.x+=P.vx*dt;P.x=S.n==='town'?damp(P.x,0,10,dt):clamp(P.x,-S.w+.2,S.w-.2);
 for(const b of near)if(b.hx>0&&hits(b)&&!tryJar(b)){const top=b.y+b.hy;if(top-P.y<.38&&P.vy<=0){P.y=top;continue}P.x=P.x>b.x?b.x+b.hx+HR:b.x-b.hx-HR;P.vx=0}
 // z
 P.z+=P.vz*dt;P.z=min(P.z,11);
 for(const b of near)if(b.hx>0&&hits(b)&&!tryJar(b)){const top=b.y+b.hy;if(top-P.y<.38&&P.vy<=0){P.y=top;continue}P.z=P.z>b.z?b.z+b.hz+HR:b.z-b.hz-HR;if(G.ride){if(P.shield){hurt();P.vy=11;P.y=top;break}P.inv=0;die();return}P.vz=0}
 // y
 const wasG=P.gr,ovy=P.vy;P.vy=max(-24,P.vy-31*dt);P.y+=P.vy*dt;P.gr=false;
 for(const b of near)if(b.hx>0&&hits(b)){if(P.vy<=0&&P.y+.55>b.y+b.hy-.2){
   if(b.j&&!wasG&&b.j.k!=='i'){P.y=b.y+b.hy;const k=b.j.k;if(k==='b'){P.vy=17.2;P.bn=true;sfx.boing();b.j.sq=.3;b.j.hit=(b.j.hit||0)+1;if(b.j.hit<6)addDates(1)}else{breakJar(b.j,'stomp');P.vy=In.jump?10.5:7.2;P.bn=true}P.air=0;b.hx=-9;continue}
   P.y=b.y+b.hy;P.vy=0;P.gr=true;P.on=b.j?null:b}
  else if(P.vy>0&&P.y+HH-(b.y-b.hy)>.6){}
  else if(P.vy>0&&b.j){breakJar(b.j,'spin');P.vy=-1;b.hx=-9}else if(P.vy>0){P.vy=0;P.y=b.y-b.hy-HH}
  if(b.crush&&hits(b)){P.inv=0;die();return}}
 for(const b of near)if(b.crush&&b.dy<-.01&&hits(b,P.x,P.y+.05)){P.inv=0;die();return}
 if(P.gr){P.co=.1;if(!wasG&&ovy<-6){P.land=.16;sfx.land();burst(P.x,P.y+.05,P.z,'#f3d9a6',6,2.4,.11,.4,4)}}else if(wasG&&P.vy<=0)P.on=null;
 // spin reach
 if(P.spin>0)for(const b of near)if(b.j&&b.j.on&&hypot(b.x-P.x,b.z-P.z)<1.45&&abs(b.j.y-P.y)<1)breakJar(b.j,'spin');
 // foes
 for(const f of foes){if(!f.on||f.fly)continue;const d=hypot(f.x-P.x,f.zz-P.z),dy=P.y-f.yy;if(d<(P.spin>0?1.6:.78)&&dy<1.0&&dy>-1.35){const kick=()=>{f.fly=.01;f.kx=(f.x-P.x)*8;f.kz=P.z>f.zz?11:-11;sfx.foe();burst(f.x,f.yy+.4,f.zz,['#fff1cf','#ffd76b'],8,4);addDates(1)};
   if(P.spin>0)kick();else if(P.vy<-1&&dy>.12&&f.k!=='hog'){kick();P.vy=In.jump?11:8;P.bn=true}else if(P.vy<-1&&dy>.12){hurt();P.vy=8}else hurt();if(P.dead)return}}
 for(const k of spikes)if(k.up>.5&&abs(k.x-P.x)<k.w+.1&&abs(-k.s-P.z)<.75&&P.y<.75){hurt();if(P.dead)return}
 for(const d of dates)if(d.on&&abs(d.z-P.z)<1.3&&abs(d.x-P.x)<1.05&&abs(d.y-P.y-.6)<1.25){d.on=false;sfx.date();addDates(1);burst(d.x,d.y,d.z,'#ffd76b',4,2,.07,.3,3)}
 // flood chase
 if(!G.chase&&s>452&&s<640){G.chase=true;waveS=s-15;wave.visible=true;G.shake=.6;sfx.boom()}
 if(G.chase){waveS+=dt*clamp(6.9+(s-waveS-9)*.22,6.4,9.6);if(s>652){G.chase=false;sfx.boom();G.shake=.4;wave.end=1}else if(waveS>s-.9){P.inv=0;die();return}if(rnd()<dt*2)G.shake=max(G.shake,.08)}
 if(!G.ride&&s>MOUNT&&s<MOUNT+30&&mahri.position.z>-MOUNT-4){G.ride=true;mahri.userData.run=0;P.vy=7;P.gr=false;sfx.boing()}
 if(P.y<-1.75){sfx.land();burst(P.x,-1.4,P.z,['#d9fbf6','#6fd6d0'],18,6,.16,.8);P.inv=0;P.dead||die();P.vy=5}
 if(s>GOAL-1.7&&G.mode==='play')win();
}
function win(){G.mode='win';sfx.win();const br=jars.filter(j=>!j.on&&!NC[j.k]).length;const best=G.best||{};const nb={time:min(best.time||1e9,G.time),jars:max(best.jars||0,br)};G.best=nb;try{localStorage.setItem('sahm.l1',JSON.stringify(nb))}catch(e){}burst(0,3.8,-GOAL,['#4fd6f0','#fff','#ffd76b'],50,8,.18,1.4,7);
 $('rj').textContent=br+' / '+TOTAL;$('rt').textContent=fmt(G.time);$('rd').textContent=G.deaths;$('rb').textContent=fmt(nb.time);
 $('g1').className='on';$('g2').className=br>=TOTAL?'on':'';$('g3').className=G.time<=210?'on':'';setTimeout(()=>{if(G.mode==='win')show('win')},1700)}
const fmt=t=>fl(t/60)+':'+String(fl(t%60)).padStart(2,'0');

/* ---------- drawing ---------- */
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3();
const setI=(m,i,x,y,z,rx,ry,rz,sx,sy=sx,sz=sx)=>{m.setMatrixAt(i,_m.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(sx,sy,sz)))};
function draw(dt){
 const S=secAt(-P.z),title=G.mode==='title';
 // hero pose
 const v=hypot(P.vx,P.vz);P.run+=v*dt*1.55;const r=P.run,amp=clamp(v/8,0,1);
 if(v>.6&&!G.ride)P.face=(()=>{const a=Math.atan2(-P.vx,-P.vz),d=Math.atan2(sin(a-P.face),cos(a-P.face));return P.face+d*(1-Math.exp(-16*dt))})();if(G.ride)P.face=damp(P.face,-P.vx*.03,8,dt);
 hero.position.set(P.x,P.y,P.z);hero.visible=!(P.inv>0&&!P.dead&&G.mode==='play'&&fl(time*14)%2&&G.time>1.3);
 hero.rotation.set(0,P.face,0);let sq=1;if(P.land>0)sq=1-sin(P.land/.16*PI)*.2;else if(!P.gr)sq=1+clamp(P.vy*.012,-.06,.13);hero.scale.set(1.06*(2-sq),1.06*sq,1.06*(2-sq));
 const air=!P.gr&&!G.ride;
 H.lL.rotation.x=air?.7:sin(r)*1.05*amp;H.lR.rotation.x=air?-.5:-sin(r)*1.05*amp;H.aL.rotation.x=air?-2.4:-sin(r)*1.1*amp;H.aR.rotation.x=air?-2.1:sin(r)*1.1*amp;H.aL.rotation.z=air?-.5:-.25;H.aR.rotation.z=air?.5:.25;
 H.body.position.y=P.gr?abs(sin(r))*.07*amp+sin(time*2.6)*.012:0;H.body.rotation.x=-.2*amp;H.head.rotation.x=.16*amp;H.head.rotation.y=v<.5?sin(time*.9)*.25:0;H.head.rotation.z=v<.5?sin(time*1.3)*.05:0;
 const ef=air?clamp(P.vy*.04,-.5,.4):sin(r*2)*.1*amp;H.eL.rotation.x=H.eR.rotation.x=.45*amp+ef;H.tail.rotation.y=sin(r+time*2)*.35;H.tail.rotation.x=air?-.5:-.25;
 if(G.ride){H.lL.rotation.x=H.lR.rotation.x=-.5;H.lL.rotation.z=-.9;H.lR.rotation.z=.9;H.aL.rotation.x=H.aR.rotation.x=-1.1;hero.position.y=P.y+2.02+sin(time*15)*.08}else H.lL.rotation.z=H.lR.rotation.z=0;
 if(P.spin>0){hero.rotation.y+=(.42-P.spin)*42;H.aL.rotation.z=-1.45;H.aR.rotation.z=1.45;H.aL.rotation.x=H.aR.rotation.x=0}
 if(P.dead){hero.rotation.y+=P.dead*11;hero.rotation.x=P.dead*1.2}
 if(G.mode==='win'){hero.rotation.y=PI+.35+sin(time*3)*.25;H.aL.rotation.x=H.aR.rotation.x=-2.8;hero.position.y=P.y+abs(sin(time*6))*.35}
 swirl.visible=P.spin>0;swirl.position.set(P.x,hero.position.y+.75,P.z);swirl.material.uniforms.t.value=time;swirl.material.uniforms.a.value=clamp(P.spin*4,0,1);
 amulet.visible=P.shield;amulet.position.set(P.x+cos(time*2.4)*.8,hero.position.y+1.25+sin(time*3)*.12,P.z+sin(time*2.4)*.8);amulet.rotation.y=camYaw+PI;
 if(!near.length)gather();const gy=groundY(P.x,P.z,P.y);blob.visible=gy>-50&&!P.dead;blob.position.set(P.x,gy+.035,P.z);const bs=clamp(1.15-(P.y-gy)*.1,.55,1.15)*(G.ride?2:1);blob.scale.setScalar(bs);
 // mahri
 if(G.ride){mahri.position.set(P.x,P.y,P.z);mahri.rotation.y=P.face}else if(mahri.userData.run){mahri.position.z-=dt*13;mahri.position.x+=dt*2.6;mahri.visible=mahri.position.z>-985;}
 {const m=G.ride||mahri.userData.run,q=time*13;for(let i=0;i<4;i++)MH['l'+i].rotation.x=m?(P.gr||!G.ride?sin(q+(i<2?0:2.2)+(i%2)*.7)*.75:(i<2?-.9:.8)):0;MH.b.position.y=m?sin(q*1)*.09:sin(time*2)*.02;MH.b.rotation.x=m?sin(q+1)*.05:0;MH.n.rotation.x=m?sin(q)*.1:sin(time*1.2)*.05}
 // jars
 const cn={};for(const k in JM)cn[k]=0;for(const j of jars){if(!j.on||abs(j.z-P.z)>85)continue;let w=0,sc=1;if(j.fuse)sc=1+abs(sin(j.fuse*10))*.14;if(j.sq>0){j.sq-=dt;w=sin(j.sq*24)*.28}if(j.k==='q'||j.k==='s'||j.k==='c')w+=sin(time*4+j.s)*.035;setI(JM[j.k],cn[j.k]++,j.x,j.y,j.z,0,j.k==='s'?0:hash(j.s,j.x)*6*(j.k!=='i'),0,sc*(1-w*.5),sc*(1+w),sc*(1-w*.5))}
 for(const k in JM){JM[k].count=cn[k];JM[k].instanceMatrix.needsUpdate=true}
 let n=0;for(const d of dates)if(d.on&&n<90&&abs(d.z-P.z)<60)setI(DM,n++,d.x,d.y+sin(time*3+d.z)*.08,d.z,0,time*2.4+d.z,0,1.15);DM.count=n;DM.instanceMatrix.needsUpdate=true;
 n=0;for(const k of spikes)if(abs(k.s+P.z)<70)for(let x=-k.w+1;x<=k.w-.8&&n<40;x+=1.9)setI(SPM,n++,k.x+x,-.86+k.up*.88+(k.warn?.2:0),-k.s,0,0,0,1.05);SPM.count=n;SPM.instanceMatrix.needsUpdate=true;
 for(let i=parts.length;i--;){const p=parts[i];p.t-=dt;if(p.t<=0){parts.splice(i,1);continue}if(p.home&&p.t<.4){p.x=damp(p.x,P.x,12,dt);p.y=damp(p.y,P.y+.7,12,dt);p.z=damp(p.z,P.z,12,dt)}else{p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}
 parts.forEach((p,i)=>{const k=p.sz*min(1,p.t/p.life*2);setI(PM,i,p.x,p.y,p.z,p.r+p.t*9,p.r,0,k);PM.setColorAt(i,_c.set(p.c))});PM.count=parts.length;PM.instanceMatrix.needsUpdate=true;PM.instanceColor.needsUpdate=true;
 if(boom.visible){boom.t-=dt;const k=1-boom.t/.35;boom.scale.setScalar(.6+k*2.3);boom.material.opacity=(1-k)*.85;if(boom.t<=0)boom.visible=false}
 foes.forEach(f=>f.g.visible=f.on&&abs(f.s+P.z)<75);movers.forEach(m=>m.mesh.visible=abs(m.z-P.z)<85);
 flags.forEach((f,i)=>{f.visible=abs(f.position.z-P.z)<85;f.f.position.y=damp(f.f.position.y,cps[i].hit?2.55:.4,6,dt);f.f.rotation.y=sin(time*4+i)*.25+(secAt(cps[i].s).n==='town'?PI/2:0)});
 drop.rotation.y=time*1.5;drop.position.y=(G.mode==='win'?4.6:3.75)+sin(time*2)*.15;
 // wave
 if(wave.visible){if(wave.end){waveS+=dt*3;wave.position.y-=dt*7;if(wave.position.y<-9){wave.visible=false;wave.end=0}}else wave.position.y=.9;wave.scale.y=.68;wave.position.z=-waveS;const a=wave.m.geometry.attributes.position,c=wave.m.geometry.attributes.color,b=wave.b;for(let i=0;i<a.count;i++){const x=b[i*3],y=b[i*3+1],h=(y+4.5)/9,w=sin(x*.9+time*7)*.4+sin(x*2.1-time*9)*.25;a.setXYZ(i,x,y+w*h*1.3,-(h**2.2)*3.4-w*.5+(1-h)*0);const f=clamp((h-.6)*3.2+w*.8+sin(x*5+y*4+time*12)*.18,0,1);c.setXYZ(i,lerp(.02+h*.05,.86,f),lerp(.16+h*.22+w*.05,.97,f),lerp(.24+h*.24+w*.05,.95,f))}a.needsUpdate=c.needsUpdate=true;wave.m.geometry.computeVertexNormals();if(rnd()<dt*40&&G.chase)burst((rnd()-.5)*8,rnd()*4,-waveS-1.5,['#d9fbf6','#fff'],3,5,.22,.7)}
 // camera
 const yT=title?PI*.93+sin(time*.25)*.2:G.mode==='win'?SEC[5].yaw+.35:S.yaw;camYaw=damp(camYaw,yT,title?9:3.4,dt);const town=clamp(1-abs(camYaw-PI/2)/1.2,0,1),back=clamp(1-abs(camYaw-PI)/1.2,0,1)*(title||G.mode==='win'?0:1),rd=G.ride?1:0;G.rd=damp(G.rd||0,rd,3,dt);
 let D=lerp(lerp(7.4,11.5,town),8.8,back)+G.rd*2.6,hh=lerp(lerp(3.9,2.6,town),4.6,back)+G.rd*1.5,ld=lerp(lerp(4,2.2,town),1.5,back)+G.rd*2,ly=lerp(.9,1.5,town)-back*.3;if(title||G.mode==='win'){D=4.4;hh=1.7;ld=0;ly=1.05}
 camY=damp(camY,P.dead?camY:max(gy>-50?gy:camY,P.y-(G.ride?.9:1.3)),P.gr?7:6,dt);camX=damp(camX,P.x*.72,6,dt);
 const cz=P.z,cx=camX+sin(camYaw)*D,czz=cz+cos(camYaw)*D-ld*.35*town;G.shake=max(0,G.shake-dt*1.1);const k=G.shake*.5;
 cam.position.set(cx+(rnd()-.5)*k,camY+hh+(rnd()-.5)*k,czz);const off=title?1.25:0;cam.lookAt(camX+(town?0:0)+off*cos(camYaw),camY+ly,cz-ld-off*sin(camYaw));
 cam.fov=damp(cam.fov,54+G.rd*9+back*5,4,dt);cam.updateProjectionMatrix();
 sky.position.copy(cam.position);ridge.position.set(cam.position.x,0,cam.position.z);water.position.z=fl(P.z/4)*4;water.position.x=0;
 sun.position.set(P.x+9,24+camY,P.z-9*(back>.5?-1:1)-4*town);sun.target.position.set(P.x,camY,P.z-(back>.5?1:5)*(1-town));
 chunkMeshes.forEach(m=>{if(m)m.visible=abs(m.userData.z-P.z)<(back>.5||title?95:125)&&(back>.5||title||town>.5||m.userData.z<cam.position.z+CH)});
 R.render(scene,cam);
 if(hintT>0){hintT-=dt;if(hintT<=0)$('hint').className=''}
 $('tm').textContent=fmt(G.time);$('pg').style.width=clamp(-P.z/GOAL*100,0,100)+'%';
}

/* ---------- screens, input ---------- */
function show(m){G.mode=m;for(const i of['title','story','pause','over','win'])$('s-'+i).hidden=i!==m;$('hud').hidden=$('pad').hidden=m!=='play';if(m==='title'&&G.best)$('best').textContent='أفضل وقت '+fmt(G.best.time)+'، وأكثر جرار '+G.best.jars+' من '+TOTAL;if(m!=='play'){In.x=In.y=0;In.jump=false;stickId=null;$('knob').style.transform=''}}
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
$('go').onclick=()=>{initAudio();full();show('story')};$('go2').onclick=()=>{initAudio();reset();show('play')};
$('bp').onclick=()=>show('pause');$('res').onclick=()=>{initAudio();show('play')};$('again').onclick=$('over1').onclick=$('win1').onclick=()=>{initAudio();reset();show('play')};
const snd=()=>$('snd').textContent=muted?'تشغيل الصوت':'كتم الصوت';snd();$('snd').onclick=()=>{muted=!muted;if(master)master.gain.value=muted?0:.8;try{localStorage.setItem('sahm.mute',muted?'1':'0')}catch(e){}snd()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode==='play')show('pause');AC?.suspend()}else AC?.resume()});

/* ---------- loop, with automatic quality ---------- */
let last=0,slow=0,cnt=0,q=0;
function tick(dt){if(!G.bot){In.x=(keys.r?1:0)-(keys.l?1:0)||In.ax;In.y=(keys.u?1:0)-(keys.d?1:0)||In.ay}const n=max(1,Math.ceil(dt/.0167-.05));for(let i=0;i<n;i++){G.bot?.();step(dt/n)}}
function loop(t){requestAnimationFrame(loop);if(G.manual)return;const dt=min(.05,(t-last)/1000||.016);last=t;if(G.mode!=='pause'&&G.mode!=='over')tick(dt);draw(G.mode==='pause'?0:dt);music();
 if(G.mode==='play'){cnt++;if(dt>.024)slow++;if(cnt>=150){if(slow>75&&q<3){q++;if(q===1)scale=.8;if(q===2)scene.traverse(o=>o.castShadow&&!o.isLight&&chunkMeshes.includes(o)&&(o.castShadow=false));if(q===3){scale=.62;sun.castShadow=false}fit()}cnt=slow=0}}}
window.SAHM={G,P,In,jars,foes,solids,spikes,movers,secAt,step:tick,draw,reset,show,place,R,TOTAL,wave:()=>waveS,yaw:()=>inYaw,cps,time:()=>time};
fit();reset();show('title');requestAnimationFrame(loop);
}
