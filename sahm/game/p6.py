s=open('src/game.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]);s=s.replace(a,b)
R=lambda f:open('src/'+f,encoding='utf8').read()
r("const CHP=[","""LV.forEach((L,i)=>{L.id='o'+i;L.o=i;L.mi=i;L.ch=fl(i/4)});
LV[0].gap=[1157,1290];LV[2].outro[1]=['elder','طريق الوادي طويل. ساعد أهل واحتك أولًا، فمن يسقي غيره لا يعطش.'];
{const K=LV[3],b0=K.build;K.start=[200,0,0];K.gap=[62,184];K.sec=[D('field',-40,12),D('cave',186,3.6,0,'cave')];K.goal='اعبر النفق ثم اهزم ملك العقارب';K.par=130;K.build=()=>{b0();floor(190,222);dline(204,212,5);foe('scorp',214,-2.6,2.6,3);jarsRow(218,[-2.4,2.4]);crum(224.6,227.8,0,1.7);crum(230.4,233.6,-1.2,1.7);crum(236.2,239.4,1.2,1.7);floor(242,276);cp(245);spike(251,0,3.6,0);foe('scorp',256,-2.6,2.6,3.4);foe('scorp',260,-2.6,2.6,2.8);crusher(266,-1.85,1.8,0);crusher(266,1.85,1.8,1.5);jar(271,0,0,'q');raft(278.6,281.8,0,1.6,0,{mx:1.8,sp:1.3,stone:1});raft(284.4,287.6,0,1.6,.4,{mx:1.8,sp:-1.4,stone:1});floor(290,312);jar(295,-2.4,0,'s');hint(293,'ندى: أسمع شيئًا ضخمًا يتنفس...');glow.push(part(tor,'#ffb46a',0,.12,-304,PI/2,0,0,1.3,1.3,.4));portals.push({s:304,x:0,y:0,r:1.3,to:[0,0,0],drop:4,say:'ملك العقارب! اجعله ينطح الأعمدة',in:()=>{Object.assign(SPAWN,{s:0,x:0,y:0});MD.reset(0);if(!G.sn.k){G.sn.k=1;film(FILMS.king())}}})}}
"""+R('ch1.js')+"""
LV.splice(3,0,...NEW1);NEW1.forEach(L=>{L.o=2.5;L.ch=0});
const CHP=[""")
r("'مئة","",0)
r("ما بقي يكفي أهلي عشرين يومًا.","ما بقي يكفي أهلي مئة يوم.");r("سبعة. وطريق القافلة","القليل. وطريق القافلة");r("بقي أربعة أيام. من هنا نمشي","من هنا نمشي");r("بقي يوم واحد. ننام الليلة","ننام الليلة")
# themes
r("canyon:{top:'#dd9f62'","grove:{top:'#e9b970',side:'#a8693a',bank:['#dcb163','#79ad48']},bazaar:{top:'#e4bd84',side:'#a9744a',bank:['#dcb37a','#cfa468']},canyon:{top:'#dd9f62'")
r("canyon:{e:12,a:3,b:20,r:5}}","canyon:{e:12,a:3,b:20,r:5},grove:{e:14,a:-.5,b:4,r:1.4},bazaar:{e:18,a:.2,b:3,r:.4}}")
# generic
r("const ALV=()=>save.set.art&&!!LV[G.lv].a2;","const ALV=()=>!!save.set.art;")
r("if(ALV())decor();",R('decor2.js').split('function decorG')[0]*0+"if(ALV())(G.lv===0?decor:decorG)();")
r("const fallMat=",R('decor2.js')+"\nconst fallMat=")
r("if(SLEN&&c*CH>1160&&c*CH<1255)continue;","{const g=LV[G.lv].gap;if(g&&c*CH>g[0]&&(c+1)*CH<g[1])continue}")
r("if(SLEN&&s>1155&&s<1296)continue;","{const g=LV[G.lv].gap;if(g&&s>g[0]&&s<g[1])continue}")
r("if(ALV()&&!G.sn.dam)","if(G.lv===0&&save.set.art&&!G.sn.dam)")
r("SLEN=0;portals.length=evs.length=0;","SLEN=0;portals.length=evs.length=zips.length=sleepers.length=forks.length=PATHX.length=0;")
r("max(LEN,SLEN)/CH)","min(1560,max(LEN>9000?60:LEN,SLEN,L0().sec.at(-1).s+60))/CH)");r("s<max(LEN,SLEN)+30;","s<min(1560,max(LEN>9000?60:LEN,SLEN,L0().sec.at(-1).s+60))+30;")
r("function scenery(){","const L0=()=>LV[G.lv];\nfunction scenery(){")
r("'field'){[x,y]=at(2+r2*3)","'field'||S==='bazaar'&&r<.25||S==='grove'){[x,y]=at(2+r2*3)") if s.count("'field'){[x,y]=at(2+r2*3)") else None
# start point, arena limits
r("Object.assign(SPAWN,{s:0,x:0,y:0});place(0,0,0);ui()}","{const q=L0().start||[0,0,0];Object.assign(SPAWN,{s:q[0],x:q[1],y:q[2]});place(...q)}ui()}")
r("{const a=LV[G.lv].ar;if(a)P.z=clamp(","{const a=LV[G.lv].ar;if(a&&P.z>-150)P.z=clamp(")
r("if(LV[G.lv].ar&&!title&&!won){","if(wide()&&!title&&!won){");r("P.x*(title?1:LV[G.lv].ar?.88:.72)","P.x*(title?1:wide()?.88:.72)")
r("let memT=0,camYaw=0,","const wide=()=>LV[G.lv].ar&&P.z>-150||LV[G.lv].mode==='gears'&&P.z<-238;\nlet memT=0,camYaw=0,")
r("function place(s,x,y){","function place(s,x,y){G.zip=null;")
# zip + bounce
r("if(P.dead||G.mode!=='play')return;grab();foesHit();return}","if(P.dead||G.mode!=='play')return;grab();foesHit();return}\n if(zips.length&&!G.ride&&zipStep(dt)){grab();foesHit();return}")
r("P.y=b.y+b.hy;P.vy=0;P.gr=true;P.on=b.j?null:b}","if(b.bn&&!wasG){P.y=b.y+b.hy;P.vy=b.bn;P.bn=true;P.dj=false;sfx.boing();buzz(20);burst(P.x,P.y,P.z,['#ffd05c','#7db23f'],8,3,.1,.5);b.hx=b.hx;continue}P.y=b.y+b.hy;P.vy=0;P.gr=true;P.on=b.j?null:b}")
i=s.index("function pose2(");j=s.index("/* --- soft puffs",i);b=s[i:j].replace("G.fly","(G.fly||G.zip)");s=s[:i]+b+s[j:]
r("const air=!P.gr&&!G.ride;if(P.sk>0)","const air=!P.gr&&!G.ride&&!G.zip;if(P.sk>0)")
# tasks
r("if(k==='cage'){t.sp=","if(k==='bunch'){t.sp=add([part(cyl,'#7a4d2c',.95,1.3,0,0,0,0,.06,2.6,.06),part(box,'#7a4d2c',.5,2.5,0,0,0,0,1,.08,.08),...[...Array(16)].map((_,i)=>part(ico1,i%3?'#d9702a':'#f0a030',.1+cos(i*2.4)*(.12+.018*i),2.3-i*.075,sin(i*2.4)*(.12+.018*i),0,0,0,.12,.17,.12))])}\n if(k==='gear'){t.sp=add([part(cyl,'#c98f3c',0,1.5,0,PI/2,0,0,.7,.22,.7),part(cyl,'#6b4226',0,1.5,0,PI/2,0,0,.24,.3,.24),...[...Array(10)].map((_,i)=>part(box,'#a8702c',cos(i*PI/5)*.78,1.5+sin(i*PI/5)*.78,0,0,0,i*PI/5,.26,.2,.2))]);const b=add([part(box,'#a98a5c',0,.2,0,0,0,0,1.3,.4,1.3,true)])}\n if(k==='cage'){t.sp=")
r("if(!auto&&k!=='vortex')t.sol=","if(!auto&&!['vortex','bunch','gear'].includes(k))t.sol=")
r("const TX={","const TX={bunch:['عذق كبير! الحبل مفتوح','يكفي نصف القرية','أحلى تمر في الواحة!'],gear:['ترس كبير! بقي اثنان','وجدت الثاني','اكتملت التروس. إلى الساقية!'],")
r("for(const t of tasks)if(t.k==='vortex'){","for(const t of tasks)if(t.k==='bunch'||t.k==='gear'){t.sp.visible=!t.done;t.sp.rotation.y=t.k==='gear'?time*1.6:sin(time*2+t.s)*.12;if(t.k==='gear')t.sp.position.y=sin(time*2.4)*.12;if(!t.done)halo(t.x,t.y+1.6,-t.s,2.2,'#8a5a14')}\n for(const t of tasks)if(t.k==='vortex'){")
r("const c=t.k==='vortex'?","const c=t.k==='bunch'||t.k==='gear'?['#d9702a','#ffd05c','#fff']:t.k==='vortex'?")
# hazards
r("twist:[0,1,2,3,4,5,6]","whirl:[0,1,2,3].flatMap(i=>[part(tor,i%2?'#dff8ff':'#2a9fb5',0,-.02-i*.05,0,PI/2,0,i,.4+(3-i)*.34,.4+(3-i)*.34,.35),part(sph,'#eafcff',cos(i*1.6)*(.5+i*.25),.06,sin(i*1.6)*(.5+i*.25),0,0,0,.09,.05,.09)]),\n twist:[0,1,2,3,4,5,6]")
r("if(f.k==='twist'){if(hypot(f.x-P.x,f.zz-P.z)<1.05&&P.y<1.7)","if(f.k==='twist'||f.k==='whirl'){if(hypot(f.x-P.x,f.zz-P.z)<1.05&&P.y<(f.k==='whirl'?-.55:1.7))")
r("for(const f of foes)if(f.k==='twist'&&f.on&&f.g.visible){","for(const f of foes)if(f.k==='whirl'&&f.g.visible)f.g.rotation.y=-time*5;\n for(const f of foes)if(f.k==='twist'&&f.on&&f.g.visible){")
r("parkMahri(-P.z+(boat.visible?999:0));","parkMahri(-P.z+(boat.visible&&!rides.some(r=>r.a>-P.z)?999:0));")
# modes
r("const songStep=",R('modes1.js')+"\nconst songStep=")
# herd: a wolf at sunset
r("return{x,z:-s,x0:x,z0:-s,vx:0,vz:0,g,ok:false,h:rnd()*6}})}","return{x,z:-s,x0:x,z0:-s,vx:0,vz:0,g,ok:false,h:rnd()*6}});this.wf=M(jackG.map(g=>g.clone()));const co=this.wf.geometry.attributes.color;for(let i=0;i<co.count;i++){const v=(co.getX(i)+co.getY(i)+co.getZ(i))/3*.62;co.setXYZ(i,v,v*1.02,v*1.15)}this.wf.scale.setScalar(1.35);W.add(this.wf);this.w={on:0,x:0,z:4,t:0}}")
r("step(dt){G.mt.v-=dt/1.2*DF();","step(dt){{const w=this.w,k=this.l.filter(q=>q.ok).length;if(!w.on&&k>=2){w.on=1;w.x=-11;w.z=-24;say('ذئب! أبعده عن القطيع بالدوران');sfx.hurt();setFace('surprise',2)}if(w.on){w.t-=dt;let g=null,b=99;for(const q of this.l)if(!q.ok){const d=hypot(q.x-w.x,q.z-w.z);if(d<b){b=d;g=q}}if(w.t>0){const d=hypot(w.x-P.x,w.z-P.z)||1;w.x+=(w.x-P.x)/d*8*dt;w.z+=(w.z-P.z)/d*8*dt;w.x=clamp(w.x,-12,12);w.z=clamp(w.z,-33,2);w.a=Math.atan2(-(w.x-P.x),-(w.z-P.z))}else if(g){w.x+=(g.x-w.x)/(b||1)*3.5*DF()*dt;w.z+=(g.z-w.z)/(b||1)*3.5*DF()*dt;w.a=Math.atan2(-(g.x-w.x),-(g.z-w.z));if(b<1.2){g.vx=(g.x-w.x)*14;g.vz=9;w.t=1.6}if(P.spin>0&&near2(w.x,w.z,2.4)){w.t=7;sfx.foe();burst(w.x,1,w.z,['#9aa3b5','#fff'],14,5);addDates(3)}else if(near2(w.x,w.z,.9)&&P.y<1){hurt();w.t=2;if(P.dead)return}}}this.wf.visible=!!w.on;this.wf.position.set(w.x,abs(sin(time*10))*.12,w.z);this.wf.rotation.y=w.a||0}G.mt.v-=dt/1.5*DF();")
# scorpion king: fairer rhythm, tunnel aware
r("reset(){meter('ملك العقارب','#e2483d');","reset(s=0){if(s>150){G.mt=null;return}meter('ملك العقارب','#e2483d');")
r("step(dt){hazStep(dt);if(P.dead)return;this.t+=dt;const sp=(15+(3-this.hp)*3)*DF()","step(dt){if(P.z<-150)return;hazStep(dt);if(P.dead)return;this.t+=dt;const sp=(14+(3-this.hp)*2.2)*DF()")
r("else{this.st='aim';this.t=.15;if(hit===2&&this.hp<3)","else{this.st='aim';this.t=hit===2?-.75:-.1;if(hit===2&&this.hp<2)")
r("this.t>2.15)","this.t>2.35)");r("near2(this.x,this.z,2)&&P.y<2)","near2(this.x,this.z,1.75)&&P.y<1.6)")
r("const FILMS={","const FILMS={king:()=>[{d:2.6,p:[-5,2.2,-22],p2:[-3.4,1.7,-23.6],l:[0,1.4,-30],x:'',f:40,sh:.04,on:()=>{sfx.boom();buzz([80,40,120])}},{d:1.6,p:[.9,1.3,-2.6],l:[0,1.1,0],x:'سهم: هذا... أكبر مما قالوا.',f:36,on:()=>setFace('fear',2)}],")
# ordinals instead of raw numbers
r("G.lv===20?'hub'","G.lv===20?'hub'",0)
for a,b,n in [("G.lv===20)return'hub'","L.id==='hub')return'hub'",1),("G.dates=G.lv===20?save.wallet:0","G.dates=L0().id==='hub'?save.wallet:0",1),("if(G.lv===20)G.lives=9;","if(L0().id==='hub')G.lives=9;",1),("if(G.lv>15&&rnd()","if(L0().o>15&&L0().o<20&&rnd()",1),("!P.dj&&G.lv>=4&&","!P.dj&&L0().o>=4&&",1),("P.spin=G.lv>=8?.6:.42;P.sc=G.lv>=8?.72:.62;","P.spin=L0().o>=8?.6:.42;P.sc=L0().o>=8?.72:.62;",1),("(G.lv>=8?1.9:1.45)","(L0().o>=8?1.9:1.45)",1),("P.gl=G.lv>=12&&","P.gl=L0().o>=12&&",1),(":fl(G.lv/4)}",":L.ch}",1),("classList.toggle('hub',G.lv===20)","classList.toggle('hub',L0().id==='hub')",1),("k==='gibli'&&G.lv<19","k==='gibli'&&!L0().boss",1),("if(G.lv<1||G.lv>19||","if(L0().o<1||L0().o>19||",1),("c.length>2&&i<20","c.length>2&&L.id!=='hub'",1)]:
    r(a,b,n)
r("mem=i<20?{x:MP[i][1],y:MP[i][2]+.75,z:-MP[i][0],on:true}:null;","{const m=L.mp||(L.mi!=null?MP[L.mi]:null);mem=m?{x:m[1],y:m[2]+.75,z:-m[0],on:true}:null}")
s=s.replace("save.mem[G.lv]","save.mem[L0().id]").replace("save.lv[G.lv]","save.lv[L0().id]")
# save by stable id
i=s.index("let TOTAL=0,save=");j=s.index("let flags=[]",i)
s=s[:i]+"""let TOTAL=0,save={v4:1,r5:1,lv:{},mem:{}};const has=id=>!!save.lv[id],nDone=()=>LV.filter(L=>L.id!=='hub'&&has(L.id)).length,NL=()=>LV.length-1,firstOpen=()=>{let i=0;while(i<NL()&&has(LV[i].id))i++;return i},isOpen=i=>i===0||has(LV[i].id)||has(LV[i-1].id);
try{const g=k=>JSON.parse(localStorage.getItem(k)||'null'),v4=g('sahm.v4'),v3=g('sahm.v3'),v2=g('sahm.v2'),v1=g('sahm.l1');if(v4)save=v4;else{let o=v3;if(!o){o={lv:{},mem:{}};if(v2)for(const k in v2.lv)o.lv[[0,4,9,13,19][k]]=v2.lv[k];else if(v1)o.lv[0]=v1}save={...o,v4:1,r5:1,lv:{},mem:{}};for(const k in o.lv||{})save.lv['o'+k]=o.lv[k];for(const k in o.mem||{})save.mem['o'+k]=o.mem[k];if(save.lv.o0&&!o.r5)save.lv.o0.time=0}}catch(e){}
for(const[k,v]of Object.entries({mem:{},own:{},eq:{scarf:'red',hat:'none',trail:'none'},set:SET0,wallet:0}))save[k]??=structuredClone(v);for(const k in SET0)save.set[k]??=SET0[k];
"""+s[j:]
s=s.replace("localStorage.setItem('sahm.v3'","localStorage.setItem('sahm.v4'")
r("save.done=firstOpen();","",s.count("save.done=firstOpen();"))
r("const mc=Object.keys(save.mem).length,","const mc=Object.keys(save.mem).filter(k=>k[0]==='o').length,")
r("$('wm').textContent=G.mem?'القبلي: '+MEM[G.lv]:","$('wm').textContent=G.mem?(L.mi!=null?'القبلي: '+MEM[L.mi]:'حكاية الأهل: '+L.tale):")
r("[['shade0',TEASE[G.lv]]]","[['shade0',L.tease||TEASE[L.mi]]]")
i=s.index("$('wd').textContent=G.lv<19?");j=s.index(";\n",i)
s=s[:i]+"$('wd').textContent=!L.boss?'بقي '+daysTx(100-nDone())+'. التالية: '+LV[G.lv+1].name:'عاد الماء قبل اليوم المئة'"+s[j:]
r("const daysTx=n=>n===1?","const daysTx=n=>n===100?'مئة يوم':n===1?")
r("(G.lv+1)%4?'اليوم التالي'","LV[G.lv+1].ch===L.ch?'اليوم التالي'");r("if(G.lv<19&&(G.lv+1)%4)play(G.lv+1);","if(LV[G.lv+1].ch===L0().ch)play(G.lv+1);")
r("if(i===0&&save.set.art)film(","if(i===0&&save.set.art)film(")
# hub follows people, not numbers
r("LV.push({name:'الواحة',title:''","LV.push({id:'hub',o:20,ch:9,name:'الواحة',title:''")
r("const n=save.done,g=n/20;this.pals=","const n=Math.round(nDone()*20/NL()),g=n/20;this.pals=")
r("this.pals=save.te?1:n>19?0:n>11?3:n>7?2:n>0?1:0;","this.pals=save.te?1:has('o19')?0:has('o11')?3:has('o7')?2:has('o0')?1:0;")
r("MODES.hub={init(){const n=save.done;","MODES.hub={init(){const n=Math.round(nDone()*20/NL());")
for a,b in [("if(n>4)add(","if(has('o4'))add("),("if(n>13)add(","if(has('o13'))add("),("if(n>5)add(","if(has('o5'))add("),("if(n>3){const k=","if(has('o3')){const k="),("if(n>1)for(","if(has('o1'))for("),("if(n>9)for(","if(has('o9'))for("),("if(n>13)for(","if(has('o13'))for(")]: r(a,b)
r("const goHub=()=>{load(20);show('play');say(save.done?","const goHub=()=>{load(LV.length-1);show('play');say(nDone()?")
# map
i=s.index("let ch=0;\nfunction drawMap(c){");j=s.index("let sc='scarf'",i)
s=s[:i]+"""let ch=0;
function drawMap(c){const nx=min(NL()-1,firstOpen());ch=c??LV[nx].ch;const ls=LV.map((L,i)=>i).filter(i=>LV[i].ch===ch&&LV[i].id!=='hub'),big=ls.length>5;$('tabs').innerHTML=CHP.map((t,i)=>`<button class="tab${i===ch?' on':''}" data-c="${i}">${t[0]}</button>`).join('');$('way').className=big?'big':'';
 $('days').innerHTML=ls.map(i=>{const L=LV[i],b=save.lv[L.id],o=isOpen(i);return`<button class="day${b?' dn':o?' now':''}${L.mi==null?' nw':''}" data-i="${i}" ${o?'':'disabled'}><i>${i+1}</i><b>${L.name}</b>${big?'':`<span>${o?L.goal:'لم تصل إليها بعد'}</span>`}<em>${b?(b.time?fmt(b.time):b.jars+' جرة'):'&nbsp;'}<svg viewBox="0 0 12 16" class="${save.mem[L.id]?'on':''}"><path d="M6 0l5 8-5 8-5-8z"/></svg></em></button>`}).join('');
 const dn=ls.filter(i=>has(LV[i].id)).length;let fr=0;while(fr<(big?5:ls.length)&&has(LV[ls[fr]].id))fr++;$('flow').style.width=clamp(big?(fr-1)*25:dn/(ls.length-1)*100,0,100)+'%';$('mh').textContent=CHP[ch][1];$('ml').textContent=has('o19')?'عاد الماء إلى الوادي. يمكنك أن تعيد أي يوم.':(d=>'ماء الواحة يكفي '+(d===100?'مئة يوم':daysTx(d)))(100-nDone())}
"""+s[j:]
r("const n=Object.keys(save.mem).length;$('mc').textContent=n===20?","const n=Object.keys(save.mem).filter(k=>k[0]==='o').length;$('mc').textContent=n===20?")
r("$('ml2').innerHTML=MEM.map((t,i)=>`<li class=\"${save.mem[i]?'on':''}\">${save.mem[i]?t:'اليوم '+(i+1)+': ذكرى ضائعة'}</li>`).join('')","$('ml2').innerHTML=MEM.map((t,i)=>{const k=LV.findIndex(L=>L.mi===i),h=save.mem['o'+i];return`<li class=\"${h?'on':''}\">${h?t:'اليوم '+(k+1)+': ذكرى ضائعة'}</li>`}).join('')+LV.map((L,i)=>L.tale?`<li class=\"${save.mem[L.id]?'on tl':''}\">${save.mem[L.id]?L.tale:'اليوم '+(i+1)+': حكاية من الأهل'}</li>`:'').join('')")
r("MP,reviewHero,","MP,isOpen,nDone,zips,sleepers,PATHX,reviewHero,")
r("total:()=>TOTAL","byId:k=>LV.findIndex(L=>L.id===k),total:()=>TOTAL")
import re
left=re.findall(r".{30}(?:save\.done|G\.lv[<>=]=?=?\s*\d+).{30}",s)
print('left:',left)
open('src/game.js','w',encoding='utf8').write(s)
h=open('src/index.src.html',encoding='utf8').read()
def q(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:80]);h=h.replace(a,b)
q("عشرون يومًا قبل أن يجف آخر ماء","مئة يوم قبل أن يجف آخر ماء")
q("through twenty story levels","through many story levels")
q("#top{display:flex","#way.big #days{grid-template-columns:repeat(5,minmax(0,1fr));gap:calc(6px*var(--u)) calc(8px*var(--u))}#way.big .day i{width:calc(46px*var(--u));height:calc(46px*var(--u));font-size:calc(25px*var(--u))}#way.big .day{gap:calc(1px*var(--u))}#way.big .day b{font-size:calc(17px*var(--u))}#way.big #river{top:calc(19px*var(--u));inset-inline:9%}#way.big+#mb{margin-top:-4px}.tl{color:#9ff0e4!important}#ml2 li{font-size:calc(12.500px*var(--u));line-height:1.36}#top{display:flex")
q("#s-map{","#s-map{padding-block:8px!important;")
open('src/index.src.html','w',encoding='utf8').write(h)
