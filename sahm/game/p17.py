# the painted light for every world, a softer hero, fuller palms
import base64
s=open('src/game.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:140]);s=s.replace(a,b)
R=lambda f:open('src/'+f,encoding='utf8').read()
P='data:image/webp;base64,'+base64.b64encode(open('src/pano.webp','rb').read()).decode()
r("const taskUI=()=>{","const PANOSRC='"+P+"';\n"+R('hd.js')+"const taskUI=()=>{")
r("const surfU={uA:{value:0},","const surfU={uA:{value:0},uH:{value:0},")
r("uniform float uA;uniform sampler2D uS;float gH=0.,gB=0.;","uniform float uA,uH;uniform sampler2D uS;float gH=0.,gB=0.;")
# sand with wind ripples and glints; greens a little dry
r("gH=t1.r;gB=.085;","gH=t1.r;gB=.085;if(uH>.5){float wv=vWP.z*3.4+sin(vWP.x*.55+vWP.z*.16)*1.5+sin(vWP.x*1.7+n1.a*5.)*.45+t1.a*1.2;float rr=pow(.5+.5*sin(wv*1.9),1.6);float fd=smoothstep(60.,14.,length(vViewPosition));float sy=clamp((diffuseColor.r-diffuseColor.b)*3.2-max(0.,diffuseColor.g-diffuseColor.r)*8.,0.,1.);gH=t1.r*.5+rr*(.2+.85*sy);gB=mix(.09,.14,sy);diffuseColor.rgb*=1.+(rr-.45)*.18*fd*sy;float gl=fract(sin(dot(floor(vWP.xz*44.),vec2(39.3,11.1)))*9631.7);diffuseColor.rgb+=vec3(1.,.8,.5)*step(.9975,gl)*.5*fd*sy;}")
r("diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.1);","diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,uH>.5?1.06:1.1);if(uH>.5){float gg=clamp((diffuseColor.g-diffuseColor.r)*3.,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.2,.94,.7),gg*.7);}")
# sun
r("sun.position.set(P.x+9,24+camY,P.z-9*(back>.5?-1:1)-4*town);","if(HON)sun.position.set(P.x+lerp(-15,9,town),20+camY+2*town,P.z-10*(back>.5?-1:1)-3*town);else sun.position.set(P.x+9,24+camY,P.z-9*(back>.5?-1:1)-4*town);")
r("uniform float st;float hs(vec2 q)","uniform float st,hd;float hs(vec2 q)");r("st:{value:0}},vertexShader:'varying vec3 p;","st:{value:0},hd:surfU.uH},vertexShader:'varying vec3 p;") if "const surfU" in s[:s.index("const sky=new T.Mesh")] else None
r("vec3 L=normalize(vec3(.45,.34,-.8));","vec3 L=normalize(hd>.5?vec3(-.62,.3,-.72):vec3(.45,.34,-.8));")
r("(pow(a,180.)*.5+pow(a,24.)*.3+pow(a,5.)*.12)","(hd>.5?pow(a,120.)*.8+pow(a,18.)*.42+pow(a,4.)*.24:pow(a,180.)*.5+pow(a,24.)*.3+pow(a,5.)*.12)")
r("ridgeM.color.copy(EC.h).multiplyScalar(1+EC.st*.7)}","if(!HON)ridgeM.color.copy(EC.h).multiplyScalar(1+EC.st*.7);luxTick(k)}")
r("ridge.visible=n!=='sky'&&n!=='reef'}","ridge.visible=n!=='sky'&&n!=='reef'&&(!HON||!!LX.o)}")
i=s.rindex("R.render(scene,cam);\n if(hintT>0)");s=s[:i]+"if(HON)HD();else R.render(scene,cam);\n if(hintT>0)"+s[i+len("R.render(scene,cam);\n if(hintT>0)"):]
r("R.setViewport(0,0,8,8);R.shadowMap.autoUpdate=true;R.render(scene,cam);R.setViewport(0,0,SW,SH);","R.shadowMap.autoUpdate=true;if(HON)HD(1);else{R.setViewport(0,0,8,8);R.render(scene,cam);R.setViewport(0,0,SW,SH)}")
# fur
r("J.tuft=M([","J.fur=[ch,hips,hd].map((o,i)=>{const f=fur([[part(fsp,F,0,0,.01,0,0,0,.182,.19,.165),part(fsp,C,0,-.05,-.046,0,0,0,.132,.18,.136)],[part(fsp,F,0,.1,.01,0,0,0,.203,.223,.188),part(fsp,C,0,.12,-.042,0,0,0,.148,.198,.154)],[part(fsp,F,0,.27,.02,0,0,0,.33,.29,.305),part(fsp,C,-.15,.165,-.1,0,.25,0,.2,.15,.2),part(fsp,C,.15,.165,-.1,0,-.25,0,.2,.15,.2),part(fsp,C,0,.155,-.262,0,0,0,.112,.08,.15)]][i],i>1?.024:.02,170);o.add(f);return f});J.tuft=M([")
r("N2.visible=nw;","N2.visible=nw;for(const f of J.fur)f.visible=HON&&Q>0;")
r("diffuseColor.rgb*=(.74+.38*vFL)","diffuseColor.rgb*=(.9+.22*vFL)")
r("calm:[.13,.04,-.004,.3,1,.8,0,0]","calm:[.24,.07,-.01,.34,1,1.05,0,0]")
# palms: round trunks, narrow leaves
i=s.index("const barkG=merge(");j=s.index("setMt(barkG",i)
s=s[:i]+"""const barkG=(()=>{const N=12,K=7,p=[],c=[],A=rgb('#a87a4c'),B=rgb('#7a5230'),ri=(t,f)=>.031*(1.35-t*.5)*(1+(f?.16:-.06))+(t<.06?.012*(1-t/.06):0),pt=(t,a,rr)=>[.55*t*t+cos(a)*rr,t*1.03,sin(a)*rr];for(let i=0;i<N;i++)for(let k=0;k<K;k++){const t0=i/N,t1=(i+1)/N,a0=k/K*2*PI,a1=(k+1)/K*2*PI,r0=ri(t0,0),r1=ri(t1,1),q=[pt(t0,a0,r0),pt(t0,a1,r0),pt(t1,a1,r1),pt(t1,a0,r1)],h=.9+hash(i,k)*.2,cb=B.map(v=>v*h),ct=A.map(v=>v*h);for(const u of[0,2,1,0,3,2]){p.push(...q[u]);c.push(...(u<2?cb:ct))}}const g=raw(p,c),nn=g.attributes.normal,pp=g.attributes.position;for(let i=0;i<nn.count;i++){const t=pp.getY(i)/1.03,x=pp.getX(i)-.55*t*t,z=pp.getZ(i),l=hypot(x,z)||1;nn.setXYZ(i,x/l*.95,.25,z/l*.95)}return g})();"""+s[j:]
r("hi:vi(crown(13,0,9),60,true),lo:vi(crown(8,0,4),110,true)","hi:vi(crown(13,0,12),60,true),lo:vi(crown(8,0,4),110,true)")
r("w=len*.36*sin(min(1,t*.86+.12)*PI)+.05","w=len*(n>9?.33:.36)*sin(min(1,t*.86+.12)*PI)+.05")
# settings
r("const SET0={df:1,","const SET0={look:2,df:1,")
r("save[k]??=structuredClone(v);for(const k in SET0)","save[k]??=structuredClone(v);save.set.look??=save.set.art===0?0:2;for(const k in SET0)")
r("+o('art','الشكل',['السابق','الجديد'])","+o('look','الشكل',['الأول','السابق','الجديد'])")
r("if(b.dataset.k==='art'&&from!=='play'&&from!=='pause')load(G.lv)","if(b.dataset.k==='look'){applyLook();if(from!=='play'&&from!=='pause')load(G.lv);else envTick(1)}")
r("drawSet();dress();portraits();applyQ();load(0);","applyLook();drawSet();dress();portraits();applyQ();load(0);")
r("const STEPS=[[2,1],[1,1],[0,1],[0,.82],[0,.66]];","const STEPS=[[2,1],[1,1],[1,.84],[0,1],[0,.82],[0,.66]];")
r("aq=clamp(n,0,4)","aq=clamp(n,0,5)");r("if(a>21&&aq<4)","if(a>21&&aq<5)");r("clamp(save.aq??1,1,4)","clamp(save.aq??1,1,5)")
r("window.SAHM={","window.SAHM={look:v=>{save.set.look=v;applyLook();envTick(1)},")
open('src/game.js','w',encoding='utf8').write(s)
