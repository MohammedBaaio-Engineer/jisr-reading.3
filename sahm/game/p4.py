import re
s=open('src/game.v4.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]);s=s.replace(a,b)
art=open('src/art2.js',encoding='utf8').read();v1=open('src/game.v1.js',encoding='utf8').read()
# surface types + shader
r("function part(geo,col,","let MT=0;\nfunction part(geo,col,")
r("g.setAttribute('color',new T.BufferAttribute(a,3));return g}","g.setAttribute('color',new T.BufferAttribute(a,3));g.setAttribute('mt',new T.BufferAttribute(new Float32Array(n).fill(MT),1));return g}")
r("const worldMat=new T.MeshLambertMaterial({vertexColors:true});\nworldMat.onBeforeCompile=s=>{\n","const surfU={uA:{value:0},uS:{value:null}};\nconst worldMat=new T.MeshLambertMaterial({vertexColors:true});\nworldMat.onBeforeCompile=s=>{Object.assign(s.uniforms,surfU);\n")
r("s.vertexShader='varying vec3 vWP;varying float vUp;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vUp=normal.y;');","s.vertexShader='attribute float mt;varying float vMt;varying vec3 vWP,vWN;varying float vUp;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vUp=normal.y;vWN=normal;vMt=mt;');")
r("s.fragmentShader='varying vec3 vWP;varying float vUp;\\n'+s.fragmentShader.replace('#include <color_fragment>',","s.fragmentShader='varying vec3 vWP,vWN;varying float vUp,vMt;uniform float uA;uniform sampler2D uS;float gH=0.,gB=0.;\\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nif(uA>.5){vec3 dpx=dFdx(vViewPosition),dpy=dFdy(vViewPosition);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float dt=dot(dpx,r1);vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(dt)*normal-gr*gB*smoothstep(46.,10.,length(vViewPosition)));}`).replace('#include <color_fragment>',")
r("diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.1);`","""diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.1);
 if(uA>.5){vec3 an=abs(vWN);vec2 uvw=an.y>.62?vWP.xz:an.x>an.z?vWP.zy:vWP.xy;float top=smoothstep(.55,.72,vWN.y);vec4 n1=texture2D(uS,vWP.xz*.035);
  if(vMt<.5&&top>.5){vec4 t1=texture2D(uS,vWP.xz*vec2(.21,.17)+n1.a*.12);gH=t1.r;gB=.085;diffuseColor.rgb*=.8+.4*t1.r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.8,.76),smoothstep(.45,.75,n1.a)*.55);}
  else if(vMt>.5&&vMt<1.5){vec4 t1=texture2D(uS,uvw*.3);gH=t1.g;gB=.07;float b2=smoothstep(.42,.62,n1.a+.12*t1.a);diffuseColor.rgb*=.7+.52*t1.g;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.82,.76,.72),b2*.4);diffuseColor.rgb*=mix(.74,1.,smoothstep(-.3,1.3,vWP.y));}
  else if(vMt>2.5){vec4 t1=texture2D(uS,uvw.yx*vec2(.12,1.6));gH=t1.a;gB=.03;diffuseColor.rgb*=.72+.52*t1.a;}
  else if(vMt>3.5){vec4 t2=texture2D(uS,uvw*.42);gH=t2.a;gB=.09;float ys=fract(vWP.y*.9);diffuseColor.rgb*=(.78+.42*t2.a)*(1.-.22*smoothstep(.05,.0,min(ys,1.-ys)));}
  else{float k=vMt<.5?.42:1.;vec4 t1=texture2D(uS,uvw*vec2(.13,.2)),t2=texture2D(uS,uvw*.55);gH=t1.b*k+.4*t2.a;gB=.15;diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.62,.56,.6),vec3(1.2,1.12,1.02),t1.b),k)*(.84+.32*t2.a);}}`""")
# scenery helpers feed the new kit
r("function palm(s,x,y,k=1){","function palm(s,x,y,k=1){if(ALV()){const h=(4.4+hash(s,x)*2.8)*k;VL.palm=VL.palm||[];VL.palm.push({x,y:y-.1,z:-s,h,s:.92*k+hash(x,s)*.22,r:hash(s,x+1)*6.28,c:['#ffffff','#f2f7d8','#e4f0c8'][fl(hash(x)*3)]});return}")
r("function tuft(s,x,y,c='#7fae3f'){","function tuft(s,x,y,c='#7fae3f'){if(ALV()){vadd(hash(s,x)<.3?'bush':'grass',x,y,-s,1+hash(x,s)*.7,s,c==='#7fae3f'?'#fff':'#f3e6a0',1.4);return}")
for f in ['house(s,x,y,w,h,d,c)','rock(s,x,y,r,c=\'#bd8453\')','column(s,x,y,h,broken)']:
    n=f.split('(')[0];r("function "+f+"{","function "+n+"(...a){MT="+('1' if n=='house' else '4' if n=='column' else '2')+";"+n+"_(...a);MT=0}\nfunction "+n+"_"+f[len(n):]+"{")
r("f.setIndex([...Array(f.attributes.position.count).keys()]);put(max(0,c*CH+1),f)","f.setIndex([...Array(f.attributes.position.count).keys()]);f.setAttribute('mt',new T.BufferAttribute(new Float32Array(f.attributes.position.count).fill(['gorge','cave','cliffs','canyon','field2'].includes(secAt(c*CH+CH/2).n)?2:0),1));put(max(0,c*CH+1),f)")
r("for(let c=-1;c<=fl(LEN/CH)+1;c++)for(const side of[-1,1]){","for(let c=-1;c<=fl(max(LEN,SLEN)/CH)+1;c++)for(const side of[-1,1]){if(SLEN&&c*CH>1160&&c*CH<1255)continue;")
r("for(let s=-10;s<LEN+30;s+=2.2)for(const side of[-1,1]){","for(let s=-10;s<max(LEN,SLEN)+30;s+=2.2)for(const side of[-1,1]){if(SLEN&&s>1155&&s<1296)continue;")
r("SEC[zi+1]?.s??LEN+30","SEC[zi+1]?.s??max(LEN,SLEN)+30")
r("let LEN=1130,","const evs=[];let SLEN=0,LEN=1130,")
r("if(glow.length){const m=new T.Mesh(merge(glow)","if(ALV())decor();\nif(glow.length){const m=new T.Mesh(merge(glow)")
r("SEC=L.sec;L.build();scenery();","SLEN=0;portals.length=evs.length=0;G.sn={};dress2();SEC=L.sec;L.build();scenery();finish2();")
# companions
i=s.index("const mkDrop=");j=s.index("const drop=mkDrop",i)
s=s[:i]+"""const dropMat=c=>{const m=new T.MeshLambertMaterial({color:c,emissive:new T.Color(c).multiplyScalar(.45),transparent:true,opacity:.94});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vNv,vPv;varying float vY;\\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\\nvPv=mvPosition.xyz;vNv=normalize(transformedNormal);vY=position.y;');s.fragmentShader='varying vec3 vNv,vPv;varying float vY;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',`vec3 n2=normalize(vNv),v2=normalize(-vPv);float f2=pow(1.-max(dot(n2,v2),0.),2.2);outgoingLight=mix(outgoingLight*(.8+.35*smoothstep(-.7,.8,vY)),vec3(1.),f2*.62);vec3 hd=normalize(v2+vec3(-.45,.75,.4));outgoingLight+=pow(max(dot(n2,hd),0.),60.)*.95;outgoingLight+=pow(max(dot(n2,normalize(v2+vec3(.7,-.7,.2))),0.),14.)*.16;
#include <opaque_fragment>`)};return m};
const mkDrop=(c,f,k=0)=>{const g=new T.Group(),m=new T.Mesh(dropG,dropMat(c));g.add(m);g.m=m;if(!f)return g;if(k===1)m.scale.set(1.12,.92,1.06);if(k===2)m.scale.set(.9,1.08,.9);const D='#0c2233',ey=k===1?[.21,.14,.15]:k===2?[.19,.13,.13]:[.2,.15,.2],eb=g.eb=new T.Group();eb.position.set(0,-.05,-.47);
 eb.add(M([-1,1].flatMap(q=>[part(sph,'#fff',q*ey[0],0,0,0,0,0,ey[1],ey[2],.08),part(sph,['#2a7fb8','#2f8f55','#3552b5'][k],q*(ey[0]-.012),-.005,-.055,0,0,0,ey[1]*.62,ey[2]*.66,.04),part(sph,D,q*(ey[0]-.014),-.005,-.075,0,0,0,ey[1]*.38,ey[2]*.44,.03),part(sph,'#fff',q*ey[0]-.035,.055,-.098,0,0,0,.034),part(sph,'#fff',q*ey[0]+.03,-.04,-.098,0,0,0,.017)])));g.add(eb);
 const L=[part(sph,k===1?'#e8a08a':'#ff9aa8',-.35,-.25,-.4,0,.5,0,.085,.05,.04),part(sph,k===1?'#e8a08a':'#ff9aa8',.35,-.25,-.4,0,-.5,0,.085,.05,.04)];
 if(k===0)L.push(part(new T.TorusGeometry(1,.2,6,14,PI),D,0,-.235,-.54,0,0,PI,.07,.055,.05),...[-1,1].flatMap(q=>[0,1].map(i=>part(cone,D,q*(.32+i*.045),.1-i*.06,-.46,0,0,-q*(1+i*.35),.018,.1,.018))),part(tor,'#9bf0ff',.09,1.06,0,0,.4,.4,.1,.12,.35),part(sph,'#fff',.26,.42,-.32,0,0,0,.05));
 if(k===1)L.push(part(box,D,0,-.25,-.55,0,0,-.08,.13,.026,.03),...[-1,1].map(q=>part(box,'#245c3c',q*.21,.17,-.47,0,-q*.3,-q*.3,.21,.055,.05)),part(cyl,'#4f8f38',0,1.02,0,0,0,.1,.03,.34,.03),...[-1,1].map(q=>part(sph,q<0?'#6dbb45':'#8fd05a',q*.17,1.17,0,0,0,q*.5,.19,.055,.1)));
 if(k===2)L.push(part(sph,'#dcefff',0,-.36,-.42,.25,0,0,.27,.2,.16),part(cone,'#dcefff',0,-.6,-.36,PI-.2,0,0,.17,.34,.12),...[-1,1].flatMap(q=>[part(sph,'#dcefff',q*.1,-.215,-.53,0,0,q*.4,.11,.04,.05),part(sph,'#4a86d8',q*.19,.075,-.5,.35,0,0,.145,.065,.09),part(sph,'#dcefff',q*.2,.19,-.45,0,0,-q*.25,.11,.03,.04)]),part(new T.TorusGeometry(1,.09,6,24),'#e9f4ff',0,.55,0,PI/2,0,0,.3,.3,.5));
 g.add(M(L));return g};
"""+s[j:]
r("const pals=[mkDrop('#4fd6f0',1),mkDrop('#7fe3a0',1),mkDrop('#5fa8ff',1)]","const pals=[mkDrop('#4fd6f0',1,0),mkDrop('#7fe3a0',1,1),mkDrop('#5fa8ff',1,2)]")
r("p.rotation.y=title?PI:camYaw+PI+sin(time+i)*.3});","p.rotation.y=title?PI:camYaw+PI+sin(time+i)*.3;const vy=clamp((y-p.position.y)*1.4,-.3,.3),b0=.3+.12*!i,bk=(time*.9+i*1.3)%3.4<.13?.12:1;p.scale.set(b0*(1-vy*.5),b0*(1+vy+sin(time*3+i)*.03),b0*(1-vy*.5));p.rotation.z=clamp((x-p.position.x)*-.35,-.4,.4);p.eb.scale.y+=(bk-p.eb.scale.y)*.6});")
# creatures and people
i=s.index("const jackG=[");j=s.index("\n",i)
s=s[:i]+"""const jackG=[part(sph,'#a07a52',0,.6,.02,0,0,0,.23,.29,.24),part(sph,'#e0c79f',0,.56,-.12,0,0,0,.15,.22,.13),part(sph,'#5b2f86',0,.7,.03,0,0,0,.255,.19,.25),part(box,'#d6b25a',0,.5,-.01,0,0,0,.44,.05,.46),part(sph,'#a07a52',0,1.08,-.02,0,0,0,.215,.2,.215),part(sph,'#c49a6a',0,1.03,-.2,0,0,0,.12,.09,.12),part(sph,'#e0c79f',0,1,-.31,0,0,0,.075,.055,.15),part(sph,'#18100c',0,1.035,-.46,0,0,0,.04,.034,.034),part(box,'#fff',-.04,.955,-.37,0,0,0,.022,.045,.015),part(box,'#ffd05c',.04,.955,-.37,0,0,0,.022,.05,.015),part(tor,'#6b3fa0',0,1.2,.01,PI/2-.16,0,0,.185,.185,.42),part(tor,'#8a5fc0',0,1.27,.02,PI/2-.05,.1,0,.14,.14,.36),part(sph,'#ffd05c',0,1.24,-.2,0,0,0,.042),
 ...[-1,1].flatMap(k=>[part(cone,'#a07a52',k*.14,1.42,.03,-.05,0,-k*.32,.085,.34,.05),part(cone,'#e9a08a',k*.14,1.4,.008,-.05,0,-k*.32,.05,.24,.03),part(sph,'#ffe27a',k*.09,1.11,-.175,0,0,k*.35,.052,.032,.035),part(sph,'#18100c',k*.085,1.108,-.205,0,0,0,.016,.026,.014),part(box,'#4a3222',k*.095,1.155,-.185,0,0,k*.4,.1,.02,.03),cap('#a07a52',k*.25,.62,-.05,.055,.3,-.5,k*.35),part(sph,'#4a3222',k*.29,.48,-.16,0,0,0,.055),cap('#7d5a3a',k*.11,.24,0,.068,.36),part(sph,'#4a3222',k*.11,.05,-.05,0,0,0,.075,.05,.12)]),part(caps,'#a07a52',0,.5,.36,1,0,0,.085,.15,.085),part(sph,'#4a3222',0,.36,.55,0,0,0,.085,.085,.13),part(sph,'#d9a24a',.16,.42,.2,0,0,0,.13,.15,.12)];"""+s[j:]
r("const M=(l,m=charMat)","const cap=(c,x,y,z,r,len,rx=0,rz=0)=>part(caps,c,x,y,z,rx,0,rz,r,len/3.4,r);\nconst M=(l,m=charMat)")
art=art.replace("const cap=(c,x,y,z,r,len,rx=0,rz=0)=>part(caps,c,x,y,z,rx,0,rz,r,len/3.4,r);\n","")
i=s.index("const robe=");j=s.index("\n",i)
s=s[:i]+"const robe=(c,h,k=1,o={})=>[...human(c,h,'#a86c40',k,o),...[-1,1].flatMap(q=>[cap(c,q*.3*k,.95*k,-.03,.075*k,.4*k,0,q*.22),part(sph,'#a86c40',q*.345*k,.72*k,-.03,0,0,0,.055*k)])];"+s[j:]
r("add(M(robe('#b72f35','#fff1cf')),-4.5,8","add(M(robe('#b72f35','#f7efe0',.95,GRA)),-4.5,8")
# Gibli gets hands and a crown of dust
r("B.c=new T.Group();scene.add(B.c);","B.h=[-1,1].map(k=>{const g=new T.Group();g.add(M([part(sph,'#b87a45',0,0,0,0,0,0,.62,.5,.5),...[0,1,2,3].map(i=>part(caps,'#c98f55',(i-1.5)*.27,-.42,.18,-.5,0,(i-1.5)*.16,.13,.2,.13)),part(tor,'#8a5a38',0,.45,0,PI/2,0,0,.42,.42,.9)]));g.position.set(k*2.7,1.2,1.1);boss.add(g);return g});B.f.add(M([...[0,1,2,3,4,5,6].map(i=>part(cone,i%2?'#d9a364':'#b87a45',(i-3)*.42,1.35-abs(i-3)*.12,-.1,-.25,0,-(i-3)*.2,.24,1.1-abs(i-3)*.1,.2)),part(sph,'#7fd0e8',-.62,-.28,1.33,0,0,0,.09,.17,.05)]));\n B.c=new T.Group();scene.add(B.c);")
r("B.f.position.set(sin(time*2.2-5)*.2,1.95,0);","B.f.position.set(sin(time*2.2-5)*.2,1.95,0);B.h.forEach((h,i)=>{const k=i?1:-1,at=B.st==='atk'&&B.t>0?abs(sin(time*3.4+i*1.6)):0;h.position.set(k*(2.7+sin(time*1.3+i)*.2),1.2+(tr?-1.5:sin(time*1.9+i*2)*.35+at*1.5),1.1+at*.7);h.rotation.set(-at*1.1,0,k*(.2+at*.5))});")
r("bird:[part(sph,'#3b3340'","twist:[0,1,2,3,4,5,6].map(i=>part(tor,i%2?'#e0b478':'#c08a50',sin(i*1.1)*.12,.2+i*.34,cos(i*1.1)*.12,PI/2+.08,0,0,.22+i*.13,.22+i*.13,.75)),\n bird:[part(sph,'#3b3340'")
r("function foesHit(){\n for(const f of foes){if(!f.on||f.fly)continue;","function foesHit(){\n for(const f of foes){if(!f.on||f.fly)continue;if(f.k==='twist'){if(hypot(f.x-P.x,f.zz-P.z)<1.05&&P.y<1.7){hurt();if(P.dead)return}continue}")
r("if(k==='cage'){","if(k==='vortex'){t.sp=add([...Array(8)].map((_,i)=>part(tor,i%2?'#ecc58c':'#b98148',sin(i*1.2)*.14,.2+i*.36,cos(i*1.2)*.14,PI/2+.1,0,0,.35+i*.15,.35+i*.15,.8)));glow.push(part(sph,'#7fe6ff',x,y+1.3,-s,0,0,0,.22,.3,.22))}\n if(k==='cage'){")
r(" if(!auto)t.sol="," if(!auto&&k!=='vortex')t.sol=")
r("const c=t.k==='valve'?","const c=t.k==='vortex'?['#ecc58c','#7fe6ff','#fff']:t.k==='valve'?")
# art module
r("/* ---------- audio ---------- */",art+"\n/* ---------- audio ---------- */")
r("const dress=()=>{for(const k in HATS)HATS[k].visible=save.eq.hat===k;","const dress=()=>{for(const k in HATS)HATS[k].visible=HAT2[k].visible=save.eq.hat===k;J.scM.color.set(SHOP.scarf[1].find(i=>i[0]===save.eq.scarf)[3]);")
r(" swirl.visible=P.spin>0;swirl.position"," pose2(dt,won);\n swirl.visible=P.spin>0;swirl.position")
r("MD?.draw(dt);airDraw();","MD?.draw(dt);art2Draw(dt);airDraw();")
r("cam.fov=damp(cam.fov,54+G.rd*9+back*5,4,dt);cam.updateProjectionMatrix();","cam.fov=damp(cam.fov,54+G.rd*9+back*5,4,dt);cam.updateProjectionMatrix();if(CUT)filmTick(dt);")
r("title=!won&&G.mode!=='play'","title=!won&&G.mode!=='cut'&&G.mode!=='play'")
r("for(const i of['title','map','talk','pause','over','win','shop','mem','set'])","for(const i of['title','map','talk','pause','over','win','shop','mem','set','cut'])")
r("const parts=[];const burst=(x,y,z,c,n=10,sp=5,sz=.14,life=.7,g=14)=>{","const DUSTC=new Set(['#f3d9a6','#e6cfa0']);const parts=[];const burst=(x,y,z,c,n=10,sp=5,sz=.14,life=.7,g=14)=>{if(save.set.art&&DUSTC.has(c)){puff(x,y,z,Math.ceil(n*.7),.34+sp*.03,S2C[secAt(-z).n]||'#f0d3a0',.55,.7,.7,1+sp*.25);return}")
r("const PM=inst(merge([part(lowS,'#ffffff',0,0,0,0,0,0,1,1,1,true)])","const PM=inst(merge([part(lowS,'#ffffff',0,0,0,0,0,0,1.15,.5,.9,true)])")
# feelings on events
r("function addDates(n){","function addDates(n){if(n>4)setFace('joy',1.2);")
r("buzz(90);P.dead=.001;","buzz(90);setFace('fear',2);P.dead=.001;")
r("say('نقطة حفظ');","{say('نقطة حفظ');setFace('joy',1)}")
r("mem.on=false;G.mem=true;","mem.on=false;G.mem=true;setFace('surprise',2);")
# films, portals, events
r("G.clear=0;show('play');say('مهمتك: '+LV[i].goal);hintT=5})}","G.clear=0;const go=()=>{show('play');say('مهمتك: '+LV[i].goal);hintT=5};if(i===0&&save.set.art)film(FILMS.open(),go);else go()})}")
r("G.chase=c;waveS=s-15;wave.visible=true;G.shake=.6;sfx.boom()}","G.chase=c;waveS=s-15;wave.visible=true;G.shake=.6;sfx.boom();if(ALV()&&!G.sn.dam){G.sn.dam=1;film(FILMS.dam())}}\n for(const e of evs)if(s>e.s&&s<e.s+20&&!G.sn[e.s]){G.sn[e.s]=1;e.f()}\n for(const p of portals)if(P.gr&&hypot(p.x-P.x,-p.s-P.z)<p.r&&P.y>p.y-.3&&P.y<p.y+.6)goTo(p);")
r("G.far=max(G.far||0,s);","if(s<LEN)G.far=max(G.far||0,s);")
r("function film(shots,done){","function film(shots,done){if(G.nofilm){done&&done();return}")
# quality
r("min(devicePixelRatio||1,1.75)*scale","min(devicePixelRatio||1,QP[Q].pr)*scale")
i=s.index("if(cnt>=150){if(slow>75&&q<3)");j=s.index("cnt=slow=0}}}",i)
s=s[:i]+"if(cnt>=140){if(save.set.gfx===0&&slow>62){if(Q>0){Q--;applyQ()}else if(q<2){q++;scale=[1,.82,.66][q];fit()}}"+s[j:]
r("function loop(t){","const applyQ=()=>{const c=QP[Q];sun.castShadow=!!c.sh;if(c.sh&&sun.shadow.mapSize.x!==c.sh){sun.shadow.mapSize.set(c.sh,c.sh);sun.shadow.map?.dispose();sun.shadow.map=null}fit();vegTick(true)};\nlet fpT=0,fpN=0;\nfunction loop(t){fpN++;if(t-fpT>500){if(save.set.fps)$('fps').textContent=Math.round(fpN*1000/(t-fpT))+' إطار · '+['منخفض','متوسط','عالٍ'][Q];$('fps').hidden=!save.set.fps;fpT=t;fpN=0}")
r("const SET0={df:1,vib:1,mus:1,btn:1};","const SET0={df:1,vib:1,mus:1,btn:1,gfx:0,art:1,fps:0};")
r("save[k]??=structuredClone(v);","save[k]??=structuredClone(v);for(const k in SET0)save.set[k]??=SET0[k];if(!save.r5){save.r5=1;if(save.lv[0])save.lv[0].time=0}")
r("+o('vib','الاهتزاز',['بلا','يعمل']);","+o('vib','الاهتزاز',['بلا','يعمل'])+o('gfx','الرسوم',['تلقائي','منخفض','متوسط','عالٍ'])+o('art','الشكل',['السابق','الجديد'])+o('fps','عدّاد السرعة',['بلا','يعمل']);")
r("persist();initAudio();sfx.tick();buzz(30);drawSet()","persist();initAudio();sfx.tick();buzz(30);drawSet();if(b.dataset.k==='gfx'){Q=save.set.gfx?save.set.gfx-1:2;q=0;scale=1;applyQ()}if(b.dataset.k==='art'&&from!=='play'&&from!=='pause')load(G.lv)")
r("drawSet();dress();fit();load(0);","Q=save.set.gfx?save.set.gfx-1:2;drawSet();dress();portraits();applyQ();load(0);")
r("$('s-talk').onclick=()=>nextTalk();","$('s-cut').onclick=()=>filmSkip();$('s-talk').onclick=()=>nextTalk();")
# portraits in conversations
r("const face=k=>{const w=WHO[k];return","const face=(k,t='')=>{const p=k==='sahm'?PORT['sahm_'+moodOf(t)]:k==='gibli'&&G.lv<19?PORT.storm:PORT[k];if(p)return`<img alt=\"\" src=\"${p}\">`;const w=WHO[k];return")
r("face(sh?'shade':t[0])","face(sh?'shade':t[0],t[1])")
# --- level one: the long version
a=v1.index("/* --- 5. mahri ride --- */");b=v1.index("const GOAL=1119;",a);tail=v1[a:b]
def t(x,y):
    global tail
    assert tail.count(x)==1,(tail.count(x),x);tail=tail.replace(x,y)
t("hint(667,'اقفز على ظهر المهري!');","evs.push({s:667,f:()=>film(FILMS.reveal())});hint(669,'اركض نحو المهري لتركبه!');")
t("const MOUNT=673,DISMOUNT=944;","rides.push({a:673,b:944,m:'أحسنت! المهري أوصلك إلى الآثار'});foe('twist',728.5,-3,3,2.2);foe('twist',803,-3,3,2.6);foe('twist',867.5,-3,3,2.8);foe('twist',904,-3,3,3);hint(716,'زوابع القبلي! اقفز فوقها أو ابتعد عنها');")
t("foe('hog',981,-3,3,3);","task(979.5,0,0,0,'vortex');door(984.6,0);hint(974,'القطرة خلف زوابعه. بدّدها بالدوران!');")
t("foe('scorp',1042,-3,3,4);foe('bird',1045,-3,3,3);","task(1041,0,0,0,'vortex');door(1046.4,1);")
t("jar(1084,-2.6,0,'q');jarsRow(1084,[2.6]);foe('hog',1087,-2.4,2.4,3);","jar(1083,-2.8,0,'q');jarsRow(1083,[2.8]);task(1085,0,0,0,'vortex');door(1090,2);")
sec="""
/* --- the hidden cistern --- */
SLEN=1408;solid(118.2,119.8,1.7,3.3,.84,.84);portals.push({s:119,x:2.5,y:.84,r:.75,to:[1304,0,0],drop:5,say:'سقطت في خزان قديم... من بنى هذا؟'});hint(109,'سهم: أسمع صدى ماء... من أين؟');
floor(1298,1326);dline(1306,1316,6);jarsRow(1312,[-2.4,2.4]);jar(1320,0,0,'g');crum(1328.6,1331.8,0,1.7);crum(1334.4,1337.6,-1.2,1.7);crum(1340.2,1343.4,1.2,1.7);dline(1329,1343,6,t=>-sin(t*6)*1,.3);floor(1346,1400);jarsRow(1352,[-1.9,-.95,.95,1.9]);foe('hog',1360,-2.6,2.6,2.6);jar(1367,-2.6,0,'q');jarsRow(1372,[1.6,2.5]);dline(1376,1390,8,t=>sin(t*6)*1.4);hint(1384,'نقش قديم: صبي يغني... وسحابة تمطر له');glow.push(part(tor,'#9ff0ff',0,.12,-1394,PI/2,0,0,1.1,1.1,.4));portals.push({s:1394,x:0,y:0,r:1,to:[126,0,0],drop:1.5,say:'اكتشفت سرًا! احفظ ما رأيت، سيعني شيئًا لاحقًا',in:()=>{if(!G.sn.cis){G.sn.cis=1;addDates(30);sfx.win();setFace('joy',2)}}});
"""
i=s.index("floor(666,722);dline(670,690,6);");j=s.index("}},",i)
s=s[:i]+tail+"goalAt(1119,2.1,'#4fd6f0');"+sec+s[j:]
r("{n:'dunes',s:664,w:4.4,yaw:2*PI}]","{n:'dunes',s:664,w:4.4,yaw:2*PI},{n:'ruins',s:955,w:3.8,yaw:2*PI},{n:'cave',s:1290,w:3.6,yaw:2*PI,env:'cave'}]")
r("{name:'الواحة الأخيرة',goal:'اتبع أثر الماء واستعد القطرة الأولى',par:150,","{name:'الواحة الأخيرة',a2:1,tx:['تبددت الزوبعة الأولى!','والثانية! القطرة تناديك','الطريق إلى القطرة مفتوح!'],goal:'اتبع أثر الماء واستعد القطرة الأولى',par:255,")
r("MP,goHub,","MP,reviewHero,film,FILMS,portals,setFace,FX,N2,J,setQ:n=>{Q=n;applyQ()},PORT,AN,VG,goHub,")
r("if(s>GOAL.s-1.7&&","if(s>GOAL.s-1.7&&s<GOAL.s+40&&")
i=s.index("const dropG=new T.LatheGeometry(");j=s.index(";",i)
s=s[:i]+"const dropG=new T.LatheGeometry([...Array(19)].map((_,i)=>{const t=i/18;return new T.Vector2(t<.5?.58*sin(PI*Math.min(1,t*1.02)):.58*(1-((t-.5)*2)**1.35)*(1-.25*(t-.5)),-.7+1.72*(t<.5?.5-.5*cos(PI*t):.5*t*2*1)*1)}),26)"+s[j:]
open('src/game.js','w',encoding='utf8').write(s)
h=open('src/index.v4.html',encoding='utf8').read()
def q(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:80]);h=h.replace(a,b)
q('<div id="vg"></div>','<div id="vg"></div><div id="fade"></div><div id="fps" hidden></div>')
q('.hub #hl>span','#fade{position:absolute;inset:0;background:#0a1a20;opacity:0;pointer-events:none;transition:opacity .35s;z-index:4}#fade.on{opacity:1}#fps{position:absolute;left:12px;bottom:6px;font-size:13px;opacity:.85;z-index:5;pointer-events:none}#s-cut{padding:0;justify-content:space-between;cursor:pointer}#s-cut i{display:block;width:100%;height:11.5%;background:#07090c}#cutx{position:absolute;bottom:2.2%;left:0;right:0;margin:0;font-size:calc(21px*var(--u));text-shadow:0 2px 6px #000;text-align:center}#cutk{position:absolute;top:2.4%;left:18px;font-size:14px;opacity:.75}#tf img{display:block;width:100%;border-radius:50%;border:3px solid #ffd05c}\n.hub #hl>span')
q('<section class="sc" id="s-talk" hidden>','<section class="sc" id="s-cut" hidden><i></i><span id="cutk">المس للتخطي</span><p id="cutx"></p><i></i></section>\n<section class="sc" id="s-talk" hidden>')
q("#ops{display:grid;gap:calc(9px*var(--u))}","#ops{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(12px*var(--u)) calc(40px*var(--u));width:100%}")
open('src/index.src.html','w',encoding='utf8').write(h)
