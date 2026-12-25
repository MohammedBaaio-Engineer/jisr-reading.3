s=open('src/game.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:130]);s=s.replace(a,b)
R=lambda f:open('src/'+f,encoding='utf8').read()
# wide twins of the worlds, for the places where stories are settled
r("const WIDE={field:12,field2:12,bazaar:12}","""const ALIAS={shore:'beach',hallw:'hall',snow:'peak',quay:'port',deep:'reef',dunew:'dunes',ruinw:'ruins'};for(const k in ALIAS)if(k!=='shore'){LOOK[k]=k==='snow'?{...LOOK.peak,top:'#f4f8ff',side:'#aab6cc',bank:['#eef3fb','#b9c4d8']}:LOOK[ALIAS[k]];TH[k]={...TH[ALIAS[k]],e:15,a:k==='hallw'?5:k==='snow'?-1:k==='deep'?2:TH[ALIAS[k]].a}}for(const k in ALIAS)SKIN[k]??=SKIN[ALIAS[k]];
const WIDE={field:12,field2:12,bazaar:12,shore:12,hallw:12,snow:12,quay:12,deep:12,dunew:12,ruinw:12}""")
r("for(let zi=0;zi<SEC.length;zi++){const n=SEC[zi].n,w=SEC[zi].w,it=","for(let zi=0;zi<SEC.length;zi++){const n=SEC[zi].n,w=SEC[zi].w,it=",s.count("for(let zi=0;zi<SEC.length;zi++){const n=SEC[zi].n,w=SEC[zi].w,it="))
i=s.index("function decorG");j=s.index("const n=SEC[zi].n",i);s=s[:j]+"const n=ALIAS[SEC[zi].n]||SEC[zi].n"+s[j+len("const n=SEC[zi].n"):]
r("const floor2=o=>",R('quest.js')+R('plan.js')+"const floor2=o=>")
# acts carry their own words; a ride needs a little more width
r("w=SEC[SEC.length-1].w,A={s,w,d,","w=SEC[SEC.length-1].w=bs.includes('ride')?4.4:SEC[SEC.length-1].w,A={L,s,w,d,")
r("else if(v===1){jar(s+8,k*(A.w-1.2),0,'b')","else if(v===1){jar(s+8,k*(A.w-1.2),0,'b')")
r("function extend(L,acts,{base,sec,d,seed,start}={}){L.build=()=>{L.sec.length=0;","function extend(L,acts,{base,sec,d,seed,start}={}){L.build=()=>{L.ni=0;L.sec.length=0;")
r("L.start=[s0,0,0];portals.push","L.start=[s0,0,L.op==='fall'?13:0];portals.push")
# who does what
r("if(L.new){if(L.arena){","""{const p=PLAN[id];const nx=PLAN[ids[i+1]]?.acts||EXR[ids[i+1]]?.[0];if(p){L.acts=stretch(id,c,p.acts,nx);L.rm=p.rm;L.say=p.say;L.goal=p.goal;L.op=p.op;L.q=p.q;L.x=p.x;L.quiet0=p.quiet0;L.arena=p.am;L.as=p.as;L.tk=null}const e=EXR[id];if(e){L.rx=stretch(id,c,e[0],nx);L.rm=e[1];L.say=e[2]}}
  if(L.new&&!L.arena&&L.op==='fall')L.start=[0,0,13];
  if(L.new&&L.arena&&!AB[L.arena]){const nf=L.arena==='tiles';AB[L.arena]={sec:[D('field',-40,12)],ar:[-3,45],build(){nf?floor(-14,4.2):floor(-14,52);goalAt(9999,0,null);LEN=48}}}
  if(L.new){if(L.arena){""")
r("extend(L,longer(id,c,i,L.acts,1),{base:B0.build,sec:L.sk==='brine'?[D('shore',-40,12)]:L.sk==='cloud'?[D('sky',-40,12)]:B0.sec","extend(L,L.acts,{base:B0.build,sec:L.as&&L.as!=='field'?[D(L.as,-40,12)]:B0.sec")
r("else extend(L,longer(id,c,i,L.acts,1),{d,seed})","else extend(L,L.acts,{d,seed})")
r("extend(L,LONGO.has(id)?EXT[id]:longer(id,c,i,EXT[id],0),","extend(L,L.rx||EXT[id],")
# engine hooks
r("if(m.blink||m.echo){mechPlat(m);continue}","if(m.blink||m.echo||m.flip!=null){mechPlat(m);continue}")
r("else{if(m.mx)m.x=m.bx+","else if(m.fn){m.fn(time);m.y=m.base}else{if(m.mx)m.x=m.bx+")
r("const o=m.all?m.all.every(i=>tasks[i].done):","const o=m.cond?m.cond():m.all?m.all.every(i=>tasks[i].done):")
r("const platOn=m=>m.echo?","const platOn=m=>m.flip!=null?(G.fl||0)===m.flip:m.echo?")
r("left=m.echo?m.echo.t:","left=m.flip!=null?9:m.echo?m.echo.t:")
r(":.24,14,1/60)",":m.flip!=null?.5:.24,14,1/60)")
r("P.co=0;P.jb=0;P.held=true;P.on=null;sfx.jump();","P.co=0;P.jb=0;P.held=true;G.fl=1-(G.fl||0);P.on=null;sfx.jump();")
r("P.vy=0;P.gr=true;P.on=b.j?null:b}","P.vy=0;P.gr=true;P.on=b.j?null:b;if(b.flip==null)G.fl=0}")
r("if(P.spin>0&&b.t<b.T-.5&&hypot(b.x-P.x,-b.s-P.z)<2.3&&abs(P.y-b.y)<1.6){","if(P.spin>0&&b.t<b.T-.5&&hypot(b.x-P.x,-b.s-P.z)<2.3&&abs(P.y-b.y)<1.6&&b.need&&!G.wat){if(b.t<=0&&hintT<=0)say('البذرة عطشى. ابحث عن قطرة ماء')}else if(P.spin>0&&b.t<b.T-.5&&hypot(b.x-P.x,-b.s-P.z)<2.3&&abs(P.y-b.y)<1.6){if(b.need)G.wat=0;")
r("for(const j of jets)if(hypot(","for(const j of jets)if((!j.per||(time+j.s)%j.per<1.7)&&hypot(")
r("for(const j of jets)j.l.forEach((m,i)=>{","for(const j of jets)j.l.forEach((m,i)=>{m.visible=!j.per||(time+j.s)%j.per<1.7;")
r("P.y=lerp(q.y0,q.y1,t)-1.95-sin(t*PI)*.35;","P.y=lerp(q.y0,q.y1,t)-1.95+sin(t*PI)*(q.arc||-.35);if(q.arc&&t<.05&&!z.b){z.b=1;sfx.boom();G.shake=.4;burst(P.x,P.y+1,P.z,['#fff','#ffd05c','#8a8a9a'],20,6,.2,.8)}")
r("if(t>=1||In.jp){In.jp=false;P.vy=t>=1?6:10.5;","if(t>=1||In.jp&&!q.arc){In.jp=false;P.vy=t>=1?(q.arc?0:6):10.5;")
r(" if(AUX){const f=sleepers"," questStep(dt,s);if(P.dead||G.mode!=='play')return;\n if(AUX){const f=sleepers")
r("AUX?.draw(dt)}","AUX?.draw(dt);questDraw(dt)}")
r("G.fly=false;G.mt=null;$('mt').hidden=true;G.wl=-1.5}}","G.fly=false;G.mt=null;$('mt').hidden=true;G.wl=-1.5;G.cn=0;$('ctx').hidden=true;$('tk').hidden=!tasks.length;taskUI()}if(RM&&(pre(s)||!L0().P0))RM.reset(s)}")
r("function place(s,x,y){","function place(s,x,y){G.cn=0;G.fl=0;G.wat=0;orbs.forEach(o=>o.on=true);plates.forEach(p=>p.t=0);")
r("const taskUI=()=>","const taskUI=()=>{if(!G.cn)taskUI0()},taskUI0=()=>")
r("AUX=null;for(const a of[...MECH","AUX=null;RM=null;RS={};G.tq=[];G.tu=0;for(const a of[...MECH")
r("AUX=Object.create(MODES.quiet);AUX.init()}","AUX=Object.create(MODES.quiet);AUX.init()}if(L.rm){RM=Object.create(QM[L.rm[0]]);RM.init(L.rm[1])}")
r("wx=In.x*cos(inYaw)-In.y*sin(inYaw);wz=-In.x*sin(inYaw)-In.y*cos(inYaw);","const ix=RM?.inv&&(pre(-P.z)||!L0().P0)?-In.x:In.x;wx=ix*cos(inYaw)-In.y*sin(inYaw);wz=-ix*sin(inYaw)-In.y*cos(inYaw);")
r("function play(i){if(G.lv!==i||!W.children.length)load(i);else reset();","function play(i){load(i);")
r("{const r=mahri.userData.r;if(!G.ride&&!mahri.userData.run&&r&&s>r.a&&s<r.a+30)","{const r=mahri.userData.r;if(!G.ride&&!mahri.userData.run&&r&&s>r.a&&s<r.a+30)")
# herd and defend learn other names and shapes
r("].map(([s,x])=>{const g=M(goatG);W.add(g);","].map(([s,x])=>{const K=L0().q?.g,g=M(K==='turtle'?WALK.turtle():K==='boat'?[part(sph,['#c8433a','#1f8f94','#f0b429'][fl(hash(s,x)*3)],0,.35,0,0,0,0,.6,.35,1.1),part(cyl,'#6b4226',0,1.2,0,0,0,0,.05,1.7,.05),part(cone4,'#fff1cf',.3,1.3,0,0,0,-.15,.5,1.2,.05,true)]:goatG);W.add(g);")
r("say(n<6?'دخل الحظيرة '+n+' من 6':'اكتمل القطيع!')","say(n<6?'وصل إلى '+(L0().q?.n||'الحظيرة')+' '+n+' من 6':L0().q?.g?'وصلوا كلهم!':'اكتمل القطيع!')")
r("say('ذئب! أبعده عن القطيع بالدوران')","say(L0().q?.g==='boat'?'ذئب! أبعده عن المرسى بالدوران':'ذئب! أبعده بالدوران')")
r("meter('البئر','#4fd6f0');","meter(L0().q?.n||'البئر','#4fd6f0');")
r("'! احمِ البئر')","'! احمِ '+(L0().q?.n||'البئر'))")
r("say('جفّت البئر. حاول من جديد')","say(L0().q?.n?'سقط '+L0().q.n+'. حاول من جديد':'جفّت البئر. حاول من جديد')")
r("aux:()=>AUX,","aux:()=>AUX,rm:()=>RM,pends,orbs,plates,roadEnd,")
r("if(abs(q.x0-P.x)<1.3&&abs(q.s0-s)<1.15&&","if(abs(q.x0-P.x)<(q.arc?2.4:1.3)&&abs(q.s0-s)<(q.arc?1.5:1.15)&&")
r("function dum(t,v){","function dum(t,v){if(!AC)return;")
open('src/game.js','w',encoding='utf8').write(s)

import re
p='src/index.src.html';h=open(p,encoding='utf8').read()
h,n1=re.subn(r"(#hint\{[^}]*?)border-radius:99px;white-space:nowrap",r"\1border-radius:calc(24px*var(--u));width:max-content;max-width:84vw;text-align:center;text-wrap:balance",h)
h,n2=re.subn(r"(#mt\{position:absolute;top:)calc\(56px",r"\1calc(100px",h)
print('css',n1,n2)
open(p,'w',encoding='utf8').write(h)
