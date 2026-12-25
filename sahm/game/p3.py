s=open('src/game.v3.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]);s=s.replace(a,b)
story=open('src/story.js',encoding='utf8').read();hub=open('src/hub.js',encoding='utf8').read()
# --- level one: shorter, ends after the flood
i=s.index("/* --- 5. mahri ride --- */");j=s.index("}},",i)
s=s[:i]+"floor(666,722);dline(670,690,6);jarsRow(682,[-3,-2,2,3]);foe('scorp',690,-3,3,2.6);goalAt(708,0,'#4fd6f0');"+s[j:]
r("{n:'dunes',s:664,w:4.4,yaw:2*PI},{n:'ruins',s:955,w:3.8,yaw:2*PI}]","{n:'dunes',s:664,w:4.4,yaw:2*PI}]")
r("par:210,env:'day'","par:150,env:'day'")
r("chases.push({a:452,b:652});","") if s.count("chases.push({a:452,b:652});") else None
if "chases.push({a:452" not in s: r("cp(655);\n","cp(655);chases.push({a:452,b:652});\n")
r("GOAL.c&&th!=='tower'&&th!=='dunes'","GOAL.c&&th!=='tower'&&(th!=='dunes'||!G.lv)")
r("title:'وصل الماء إلى المريضة'","title:'وصل الماء إلى الشيخ'")
r("عجوز في طرف الواحة لا تقوى على المشي، وبئرها جفّت أمس.","شيخ في طرف الواحة لا يقوى على المشي، وبئره جفّت أمس.");r("سأحمل إليها جرة على رأسي.","سأحمل إليه جرة على رأسي.")
r("['elder','أمامك بئر القوافل،","['sahm','وجهك... ألم أحمل إليك الماء في الواحة؟'],['elder','الوجوه تتشابه في الصحراء يا بني. أمامك بئر القوافل،")
r("ترك له","",0) if 0 else None
# --- story + hub code
r("function win(){G.fly=false;",story.split("/* ---------- shop")[0]+hub+"\nfunction win(){G.fly=false;")
r("const picks=[];","const picks=[];\n/* ---------- shop"+story.split("/* ---------- shop")[1])
r("save.done=firstOpen()}}catch(e){}","save.done=firstOpen()}}catch(e){}\nif(!save.r4){save.r4=1;if(save.lv[0])save.lv[0]={time:0,jars:0}}for(const[k,v]of Object.entries({mem:{},own:{},eq:{scarf:'red',hat:'none',trail:'none'},set:SET0,wallet:0}))save[k]??=structuredClone(v);")
# --- golden jar, memory pickup, wallet
r(" i:[part(box,'#8d8478'"," g:[part(lathe,'#ffd34a'),band('#fff6cf',.42,.455,.1),band('#e09a1a',.24,.43),part(sph,'#fff6cf',0,.95,0,0,0,0,.12)],\n i:[part(box,'#8d8478'")
r("s:['#2c5fae','#fff'],c:","s:['#2c5fae','#fff'],g:['#ffd34a','#fff6cf','#ffb52e'],c:")
r("else{addDates(2+fl(hash(j.s,j.x)*4));","else{if(j.k==='g'){addDates(25);sfx.life();G.shake=.2;burst(j.x,j.y+.6,j.z,['#ffd34a','#fff','#ff9ab8'],30,8,.16,1.2,8);say('جرة ذهبية! خمس وعشرون تمرة')}else{addDates(2+fl(hash(j.s,j.x)*4));if(++G.stk>9){G.stk=0;bark('good')}}")
r("function addDates(n){G.dates+=n;","function addDates(n){G.got=(G.got||0)+n;G.dates+=n;")
r(" TOTAL=jars.filter("," {const c=jars.filter(j=>j.k==='n'&&!j.y);if(c.length>2&&i<20)c[fl(rnd()*c.length)].k='g'}\n mem=i<20?{x:MP[i][1],y:MP[i][2]+.75,z:-MP[i][0],on:true}:null;G.mem=false;\n TOTAL=jars.filter(")
r("const SHG=new Set","let mem=null;const SHG=new Set")
r("function reset(){G.lives=5;G.dates=0;","function reset(){G.lives=[9,5,3][save.set.df]+(perk('life')?2:0);G.got=0;G.stk=0;G.far=0;G.fail=0;if(mem)mem.on=true;G.mem=false;G.dates=G.lv===20?save.wallet:0;")
r("P.shield=false;jars.forEach(j=>{j.on=true;j.sv","P.shield=perk('charm');jars.forEach(j=>{j.on=true;j.sv")
r("for(const q of refills)if(q.on&&abs(q.z-P.z)<1.2","if(mem&&mem.on&&abs(mem.z-P.z)<1.3&&abs(mem.x-P.x)<1.2&&abs(mem.y-P.y-.6)<1.4){mem.on=false;G.mem=true;sfx.win();buzz([30,40,30]);burst(mem.x,mem.y,mem.z,['#b48cff','#e9dcff','#fff'],30,6,.13,1.3,3);say('ذكرى ضائعة! ستسمعها في نهاية المرحلة')}\n for(const q of refills)if(q.on&&abs(q.z-P.z)<1.2")
r(" for(const d of dates)if(d.on&&abs(d.z-P.z)<1.3","if(perk('magnet'))for(const d of dates)if(d.on){const h=hypot(d.x-P.x,d.y-P.y-.6,d.z-P.z);if(h<4.2&&h>.1){const k=dtG*13/h;d.ox??=d.x;d.oy??=d.y;d.oz??=d.z;d.x+=(P.x-d.x)*k;d.y+=(P.y+.6-d.y)*k;d.z+=(P.z-d.z)*k}}\n for(const d of dates)if(d.on&&abs(d.z-P.z)<1.3")
r("dates.forEach(d=>{if(!d.sv)d.on=true})","dates.forEach(d=>{if(!d.sv){d.on=true;if(d.ox!=null){d.x=d.ox;d.y=d.oy;d.z=d.oz}}})");r("dates.forEach(d=>{d.on=true;d.sv=false})","dates.forEach(d=>{d.on=true;d.sv=false;if(d.ox!=null){d.x=d.ox;d.y=d.oy;d.z=d.oz}})")
r("function step(dt){","let dtG=.016,idle=0;\nfunction step(dt){dtG=dt;")
# --- quick return, near miss, help after repeated falls, vibration
r("if(P.dead>1.35){G.lives--;","if(P.dead>.8){G.lives--;if(G.lv===20)G.lives=9;")
r("else respawn()}return}","else{const pc=fl(clamp(G.far/LEN,0,1)*100),arn=LV[G.lv].ar;respawn();G.fail=(G.fail||0)+1;if(G.fail>3||!save.set.df){P.shield=true;if(G.fail===4)say('ندى: خذ هذه التميمة، ستحميك')}if(G.fail!==4){if(!arn&&pc>70){say('وصلت إلى '+pc+'٪. بقي القليل!')}else if(G.lives<2)bark('low');else bark('back')}}}return}")
r("G.time+=dt;P.inv-=dt;","G.time+=dt;G.far=max(G.far||0,s);if(hypot(In.x,In.y)<.1&&!G.ride&&!G.fly){idle+=dt;if(idle>9){idle=-14;bark('idle')}}else idle=0;if(G.lv>15&&rnd()<dt*.012)bark('late');P.inv-=dt;")
r("function die(){if(P.dead||G.mode!=='play')return;","function die(){if(P.dead||G.mode!=='play')return;buzz(90);")
r("G.shake=.25;sfx.hurt();","G.shake=.25;buzz(40);sfx.hurt();")
r("function explode(j){if(!j.on)return;","function explode(j){if(!j.on)return;buzz(60);")
r("sfx.boom();G.shake=.4;wave.end=1}","sfx.boom();G.shake=.4;wave.end=1;G.calm=time+9;hintT=0;bark('calm')}")
r("sfx.cp();say('نقطة حفظ');","sfx.cp();buzz(20);G.fail=0;if(rnd()<.35&&G.lv>0&&time>bkT){hintT=0;bark('calm')}else say('نقطة حفظ');")
# --- difficulty
r("const a=time*f.sp/max(1,(f.x1-f.x0)/2)*1.1+f.ph,","const a=time*f.sp*DF()/max(1,(f.x1-f.x0)/2)*1.1+f.ph,")
r("waveS+=dt*clamp(6.9+(s-waveS-9)*.22,6.4,9.6);","waveS+=dt*clamp(6.9+(s-waveS-9)*.22,6.4,9.6)*[.9,1,1.05][save.set.df];")
r("G.mt.v-=dt*rate;","G.mt.v-=dt*rate*DF();");r("G.mt.v-=dt/1.2;","G.mt.v-=dt/1.2*DF();");r("G.mt.v-=dt*10;","G.mt.v-=dt*10*DF();")
r("clamp(.62+(P.y-G.wl-6)*.2,.55,2.1)","DF()*clamp(.62+(P.y-G.wl-6)*.2,.55,2.1)")
r("clamp(14.6+(s-this.s)*.045+this.s*.0008,13.6,16.4)","[.95,1,1.03][save.set.df]*clamp(14.6+(s-this.s)*.045+this.s*.0008,13.6,16.4)")
r("v:2.3+this.wv*.45+rnd()*.5","v:(2.3+this.wv*.45+rnd()*.5)*DF()")
# --- hazards shared by all bosses
i=s.index(" for(const q of B.sh){const o=q.t;q.t+=dt;");j=s.index("}\n",s.index("B.ri=B.ri.filter(q=>q.r<32)",i))
HZ=s[i:j];s=s[:i]+" hazStep(dt);"+s[j:]
HZ=HZ.replace("hypot(P.x,P.z+283)-q.r","hypot(P.x-(q.x||0),P.z-(q.z??-283))-q.r")
r("function bossStep(dt,s){","const rockAt=(x,z,t=0)=>{const a=LV[G.lv].ar;B.sh.push({x:clamp(x,-10.5,10.5),z:a?clamp(z,-a[1],-a[0]):z,t})},ringAt=(x,z,w=0)=>{if(B.ri.length<4){B.ri.push({r:w?-w:.6,x,z});sfx.slam();buzz(30)}};\nfunction hazStep(dt){\n"+HZ+"}\nfunction bossStep(dt,s){")
r("Object.assign(B,{st:'wait',t:0,sh:[],ri:[],orb:0});MD?.reset(s)}","Object.assign(B,{st:'wait',t:0,sh:[],ri:[],orb:0});B.sh=[];B.ri=[];MD?.reset(s)}")
r("setI(MK,a++,q.x,.06","setI(MK,a++,q.x,.06")
i=s.index("  let a=0,b=0;for(const q of B.sh){");j=s.index("orb.visible=!!B.orb;",i)
DR=s[i:j];s=s[:i]+"  "+s[j:]
DR=DR.replace('m.visible=!!q;if(q){','m.visible=!!q&&q.r>0;if(q&&q.r>0){').replace("m.position.set(0,.2,-283)","m.position.set(q.x||0,.2,q.z??-283)")
r("}else{MK.count=RK.count=0;RG.forEach(m=>m.visible=false);orb.visible=false}","}else orb.visible=false;\n {"+DR+"}")
# Gibli pulls the player in the last phase
r(" if(B.st==='atk'){const N="," if(B.ph>1&&B.st==='atk'&&B.t>0){P.z-=dt*2.1*DF();if(rnd()<dt*30&&parts.length<150)parts.push({x:P.x+(rnd()-.5)*8,y:.4+rnd()*2,z:P.z+5,vx:0,vy:0,vz:-16,c:'#fff0d0',sz:.08,life:.8,t:.8,g:0,r:0})}\n if(B.st==='atk'){const N=")
# scorpion king: shock rings, burrow attack
r("step(dt){this.t+=dt;const sp=15+(3-this.hp)*3,need=4-this.hp;","step(dt){hazStep(dt);if(P.dead)return;this.t+=dt;const sp=(15+(3-this.hp)*3)*DF(),need=4-this.hp;\n  if(this.st==='dig'){this.up=-min(1,this.t*3)*3.4;const d=hypot(P.x-this.x,P.z-this.z)||1,v=min(d,7.4*DF()*dt);if(this.t<1.7){this.x+=(P.x-this.x)/d*v;this.z+=(P.z-this.z)/d*v;if(rnd()<dt*50)burst(this.x+(rnd()-.5)*2,.1,this.z+(rnd()-.5)*2,['#e6cfa0','#c98f55'],2,3.4,.2,.5)}else if(this.t>2.15){this.up=0;this.st='aim';this.t=-.3;G.shake=.6;buzz(70);sfx.boom();burst(this.x,.5,this.z,['#e6cfa0','#c98f55','#fff1cf'],34,10,.26,.9);ringAt(this.x,this.z);if(near2(this.x,this.z,2.9)&&P.y<3){LV[G.lv].hp=this.hp;hurt();if(!P.dead)LV[G.lv].hp=undefined}}return}")
r("if(this.t>.95){this.st='run';","if(this.t>.95&&this.hp<3&&!this.dug){this.dug=1;this.st='dig';this.t=0;sfx.slam();say('غاص تحت الرمل! لا تقف')}else if(this.t>.95){this.dug=0;this.st='run';")
r("if(hit===2)say('تشققت درعه!","if(hit===2&&this.hp<3)ringAt(this.x,this.z,3.4);if(hit===2)say('تشققت درعه!")
r("LV[G.lv].hp=undefined},\n step(dt){hazStep","this.up=0;this.dug=0;LV[G.lv].hp=undefined},\n step(dt){hazStep")
r("W.add(this.g);this.hp=3},reset(){meter('ملك العقارب'","W.add(this.g);this.mk=new T.Mesh(new T.RingGeometry(2.5,2.9,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xd2261c,transparent:true,opacity:.8}));W.add(this.mk);this.hp=3},reset(){meter('ملك العقارب'")
r(" draw(dt){if(this.dead){this.dead+=dt;"," draw(dt){this.mk.visible=this.st==='dig';this.mk.position.set(this.x,.07,this.z);this.mk.scale.setScalar(this.t>1.7?1:.55+sin(time*14)*.06);if(this.dead){this.dead+=dt;")
r("sin(time*50)*.06:0),0,this.z)","sin(time*50)*.06:0),this.up||0,this.z)")
r("if(this.st!=='daze'&&near2(this.x,this.z,2)","if(this.st!=='daze'&&this.st!=='dig'&&near2(this.x,this.z,2)")
# golem: falling stones, heart needs three hits with rage in between
r("this.w=-2},\n step(dt){this.w+=dt;const n=5-this.k;","this.w=-2;this.rt=0;this.hh=this.hh??3;this.rage=0},\n step(dt){hazStep(dt);if(P.dead)return;this.w+=dt;const n=5-this.k;this.rt-=dt;if(this.k<4&&this.k>0&&this.rt<0){this.rt=(1+this.k*.45)/DF();rockAt(P.x+P.vx*.5,P.z+P.vz*.5)}if(this.rage>0){const o=this.rage;this.rage-=dt;if(fl(o*2)!==fl(this.rage*2))rockAt(P.x+(rnd()-.5)*5,P.z+(rnd()-.5)*5);if(fl(o/1.5)!==fl(this.rage/1.5))ringAt(0,-21)}")
r("if(!this.k&&P.spin>0&&near2(0,-21,3.2)){G.mt.v=0;","if(!this.k&&this.rage<=0&&P.spin>0&&near2(0,-21,3.2)&&--this.hh>0){this.rage=4.4;this.rt=0;G.mt.v=this.hh*6;sfx.boom();G.shake=.5;burst(0,3,-19.6,['#6ff0e4','#fff'],24,7,.2,1);say(this.hh===2?'نهض غاضبًا! ابتعد ثم عد':'ضربة أخيرة على قلبه!');const d=hypot(P.x,P.z+21)||1;P.vx=P.x/d*15;P.vz=(P.z+21)/d*15;P.vy=8;P.gr=false;P.inv=max(P.inv,1)}else if(!this.k&&this.hh<=0){G.mt.v=0;")
r("this.k?0:-1.4,3,dt)","this.k||this.rage>0?0:-1.4,3,dt)")
# --- music per chapter
i=s.index("const HZ=[0,1,4,5,7,8,10,12],TUNE=");j=s.index("function pluck(",i)
s=s[:i]+"""const _=-1,SC={hijaz:[0,1,4,5,7,8,10,12],bayati:[0,1.5,3,5,7,8,10,12],nahawand:[0,2,3,5,7,8,11,12],rast:[0,2,3.5,5,7,9,10.5,12],kurd:[0,1,3,5,7,8,10,12]};
const MUS={0:{b:118,r:293.7,s:'hijaz',t:[4,_,5,4,3,_,2,_,3,2,1,_,0,_,_,_,0,_,2,3,4,_,4,5,6,5,4,_,3,2,1,2,7,_,7,6,5,_,4,_,5,6,5,4,3,_,_,_,4,3,2,_,3,2,1,_,2,1,0,_,0,_,_,_]},
1:{b:126,r:261.6,s:'rast',t:[0,_,2,_,4,_,4,5,4,3,2,_,4,_,_,_,5,_,5,6,7,_,6,5,4,_,5,4,3,_,2,_,4,4,_,4,5,_,4,3,2,_,3,2,1,_,_,_,0,1,2,3,4,_,2,_,1,2,1,_,0,_,_,_]},
2:{b:100,r:220,s:'nahawand',t:[0,_,_,_,4,_,_,_,3,_,2,_,1,_,_,_,2,_,_,3,4,_,_,_,6,_,5,_,4,_,_,_,7,_,_,_,6,_,5,_,4,_,3,_,2,_,_,_,3,_,2,_,1,_,2,_,0,_,_,_,_,_,_,_]},
3:{b:108,r:246.9,s:'bayati',t:[0,1,2,_,3,_,2,1,0,_,_,_,4,_,3,_,2,3,4,_,4,_,5,4,3,_,2,_,1,_,_,_,7,_,6,_,5,_,4,_,5,4,3,_,2,_,_,_,3,_,2,1,2,_,1,_,0,_,_,_,0,_,_,_]},
4:{b:132,r:220,s:'kurd',t:[0,_,0,1,2,_,1,0,4,_,_,3,2,_,1,_,0,_,0,1,2,_,3,4,5,_,4,_,3,_,_,_,7,_,7,_,6,5,_,4,5,_,5,_,4,3,_,2,3,_,2,1,2,_,1,0,1,_,0,_,0,_,_,_]},
boss:{b:150,r:196,s:'hijaz',t:[0,0,_,0,1,_,0,_,0,0,_,0,2,_,1,_,0,0,_,0,3,_,2,1,2,_,1,_,0,_,_,_,4,4,_,4,5,_,4,_,4,4,_,3,2,_,1,_,2,2,_,1,3,_,2,_,1,2,1,0,0,_,_,_]},
hub:{b:84,r:293.7,s:'rast',t:[0,_,_,_,2,_,_,_,4,_,_,3,2,_,_,_,3,_,_,_,2,_,1,_,0,_,_,_,_,_,_,_,4,_,_,_,5,_,_,_,6,_,5,_,4,_,_,_,3,_,2,_,1,_,2,_,0,_,_,_,_,_,_,_]}};
const songKey=()=>{const L=LV[G.lv];if(G.mode==='title'||G.mode==='map'||G.lv===20)return'hub';return L.mode==='king'||L.mode==='golem'||(L.boss&&B.st&&B.st!=='wait'&&B.st!=='end')?'boss':fl(G.lv/4)};
"""+s[j:]
i=s.index("const fast=G.chase||G.ride,sp=60");j=s.index("function music(){");k=s.index("\n",i)
s=s[:j]+"""function music(){if(!AC||AC.state!=='running'||!save.set.mus)return;if(nextT<AC.currentTime)nextT=AC.currentTime+.05;const key=songKey(),m=MUS[key],calm=G.calm>time||key==='hub',fast=(G.chase||G.ride)&&!calm,sp=60/(m.b*(fast?1.22:1))/2;
 while(nextT<AC.currentTime+.15){const b=stepN%8,k=fl(stepN/64)%2,sc=SC[m.s],v=G.mode==='pause'?.35:1;if(!calm){if(b===0||b===4)dum(nextT,.95*v);if(b===1||b===3||b===6)hiss(2300,1.2,.06,.55*v,0,'bandpass',musicG,nextT);if(key==='boss'&&b%2===0)dum(nextT,.45*v);if(fast||stepN%2)hiss(7000,1,.03,.15*v,0,'highpass',musicG,nextT)}else if(b===0)dum(nextT,.3*v);
  const n=m.t[stepN%64];if(n>=0){const f=m.r*2**(sc[n]/12);pluck(f*(k||calm?1:.5),nextT,.34*v);if(k&&b===0)pluck(f*1.5,nextT,.12*v)}if(b===0)pluck(m.r/4*(stepN%32>=24?2**(sc[4]/12)/2*1:1),nextT,.46*v);stepN++;nextT+=sp}}"""+s[k:]
# --- outfits on the hero
r("hero.scale.setScalar(1.06);scene.add(hero);","""hero.scale.setScalar(1.06);scene.add(hero);
const HATS={shash:M([part(sph,'#b3201e',0,.5,-.03,0,0,0,.25,.2,.25),part(cyl,'#8f1715',0,.45,-.03,0,0,0,.26,.09,.26),part(caps,'#1b1a3a',.1,.62,.12,.6,0,-.5,.025,.1,.025)]),turb:M([part(tor,'#fff1cf',0,.43,-.02,PI/2,0,0,.27,.27,.42),part(tor,'#e8d3a0',0,.52,-.02,PI/2+.2,0,0,.2,.2,.36),part(sph,'#fff1cf',0,.56,-.02,0,0,0,.17,.12,.17),part(sph,'#2f9a98',0,.47,-.33,0,0,0,.06)]),crown:M([part(cyl,'#ffd05c',0,.5,-.03,0,0,0,.24,.14,.24),...[0,1,2,3,4].map(i=>part(cone4,'#ffd05c',cos(i*1.257)*.2,.64,-.03+sin(i*1.257)*.2,0,0,0,.07,.2,.07,true)),part(sph,'#e2483d',0,.5,-.27,0,0,0,.05)])};
for(const k in HATS)H.head.add(HATS[k]);const SCF=(()=>{const a=H.torso.geometry.attributes.color,o=[];for(const[h,d]of[['#d23b34',1],['#a92a28',.78]]){_c.set(h);for(let i=0;i<a.count;i++)if(abs(a.getX(i)-_c.r)<.002&&abs(a.getY(i)-_c.g)<.002&&abs(a.getZ(i)-_c.b)<.002)o.push([i,d])}return{a,o}})();
const dress=()=>{for(const k in HATS)HATS[k].visible=save.eq.hat===k;_c.set(SHOP.scarf[1].find(i=>i[0]===save.eq.scarf)[3]);for(const[i,d]of SCF.o)SCF.a.setXYZ(i,_c.r*d,_c.g*d,_c.b*d);SCF.a.needsUpdate=true};""")
# --- memory crystal drawing + trail
r("const RN=inst(","const shard=new T.Mesh(merge([part(cone4,'#d9c4ff',0,.3,0,0,0,0,.26,.6,.26,true),part(cone4,'#9a6bff',0,-.3,0,PI,0,0,.26,.6,.26,true)]),glowMat);scene.add(shard);\nconst RN=inst(")
r(" // jars\n const cn={};",""" {const v=!!mem&&mem.on&&G.mode==='play',d=v?hypot(mem.x-P.x,mem.z-P.z):99;shard.visible=v&&d<26;if(shard.visible){shard.position.set(mem.x,mem.y+sin(time*2)*.12,mem.z);shard.rotation.y=time*1.6;shard.scale.setScalar(clamp((26-d)/8,.05,1)*(save.mem[G.lv]?.6:1));if(d<9&&rnd()<dt*6)burst(mem.x,mem.y,mem.z,['#b48cff','#fff'],1,1.4,.07,1,-1);if(d<11&&time>memT){memT=time+6;tone(880,1320,.9,'sine',.05);tone(1320,1760,.9,'sine',.03,.15)}}const h=G.mem||save.mem[G.lv],e=$('ms');e.style.opacity=h?1:perk('ear')&&d<30?.35+.65*(1-d/30)*(.6+.4*sin(time*9)):.35;
  const tr=save.eq.trail;if(tr!=='none'&&G.mode==='play'&&hypot(P.vx,P.vz)>4&&rnd()<dt*22&&parts.length<150)parts.push({x:P.x+(rnd()-.5)*.4,y:P.y+.3+rnd()*.5,z:P.z+.2,vx:(rnd()-.5),vy:.6,vz:(rnd()-.5),c:SHOP.trail[1].find(i=>i[0]===tr)[3],sz:.1,life:.9,t:.9,g:tr==='drop'?5:0,r:rnd()*6})}
 // jars
 const cn={};""")
r("let camYaw=0,","let memT=0,camYaw=0,")
# --- finish
r("save.lv[G.lv]=nb;save.done=firstOpen();try{localStorage.setItem('sahm.v3',JSON.stringify(save))}catch(e){}","save.lv[G.lv]=nb;save.done=firstOpen();const nm=G.mem&&!save.mem[G.lv];if(G.mem)save.mem[G.lv]=1;const got=G.got||0;save.wallet+=got;const mc=Object.keys(save.mem).length,tru=L.boss&&mc>=20;if(tru)save.te=1;persist();buzz([40,60,40,60,120]);\n $('wm').textContent=G.mem?'القبلي: '+MEM[G.lv]:save.mem[G.lv]?'':'همس شيء في هذه المرحلة ولم تجده...';$('wg').textContent='+'+got;$('g4').className=save.mem[G.lv]?'on':'';\n const EO2=[...L.outro,...(L.boss?(tru?END_TRUE:END_NO(20-mc)):[['shade0',TEASE[G.lv]]])];")
r("talk(L.outro,()=>show('win'))","talk(EO2,()=>show('win'))")
r("'بقي '+daysTx(19-G.lv)","'بقي '+daysTx(19-G.lv)+'. غدًا: '+LV[G.lv+1].name")
r("jackal:['ابن آوى',","shade:['؟؟؟',`<path d=\"M22 78c-2-26 6-34 18-34s20 8 18 34z\" fill=\"#0a2a30\"/><path d=\"M24 34c0-22 32-22 32 0l4 20-10-8H30l-10 8z\" fill=\"#0a2a30\"/><circle cx=\"34\" cy=\"36\" r=\"2.500\" fill=\"#ffd05c\"/><circle cx=\"46\" cy=\"36\" r=\"2.500\" fill=\"#ffd05c\"/><path d=\"M66 26v52\" stroke=\"#0a2a30\" stroke-width=\"4\" stroke-linecap=\"round\"/>`],shade0:['','' ],jackal:['ابن آوى',")
r("$('tf').innerHTML=t[0]?face(t[0]):'';$('tf').hidden=!t[0];","const sh=t[0]==='shade0';$('tf').innerHTML=t[0]?face(sh?'shade':t[0]):'';$('tf').hidden=!t[0];$('box').classList.toggle('dark',sh);if(sh)tone(196,185,1.4,'sine',.12);")
# --- screens
r("for(const i of['title','map','talk','pause','over','win'])","$('ctx').hidden=true;if(m==='shop')drawShop();if(m==='mem')drawMem();if(m==='set')drawSet();for(const i of['title','map','talk','pause','over','win','shop','mem','set'])")
r("$('days').innerHTML=[0,1,2,3]","$('days').innerHTML=[0,1,2,3]")
r("<em>${b?fmt(b.time)+' · '+b.jars+' جرة':'&nbsp;'}</em>","<em>${b?(b.time?fmt(b.time)+' · ':'')+b.jars+' جرة':'&nbsp;'}<svg viewBox=\"0 0 12 16\" class=\"${save.mem[i]?'on':''}\"><path d=\"M6 0l5 8-5 8-5-8z\"/></svg></em>")
r("let rot=false,","""let sc='scarf',from='map';
function drawShop(){$('wal').textContent=save.wallet;$('stabs').innerHTML=Object.keys(SHOP).map(k=>`<button class="tab${k===sc?' on':''}" data-c="${k}">${SHOP[k][0]}</button>`).join('');
 $('items').innerHTML=SHOP[sc][1].map(([k,n,p,c])=>{const o=own(sc,k),e=sc!=='perk'&&save.eq[sc]===k;return`<button class="it${e?' eq':''}" data-k="${k}"><i style="background:${c||'#0a3d45'}"></i><b>${n}</b>${sc==='perk'?`<small>${PINFO[k]}</small>`:''}<em class="${!o&&p>save.wallet?'no':''}">${o?(sc==='perk'?'معك':e?'تلبسه الآن':'البس'):p+' تمرة'}</em></button>`}).join('')}
function drawMem(){const n=Object.keys(save.mem).length;$('mc').textContent=n===20?'اكتملت. واجه القبلي من جديد لترى النهاية الأخرى':n+' من 20';$('ml2').innerHTML=MEM.map((t,i)=>`<li class="${save.mem[i]?'on':''}">${save.mem[i]?t:'اليوم '+(i+1)+': ذكرى ضائعة'}</li>`).join('')}
function drawSet(){const S=save.set,o=(k,l,a)=>`<div class="op"><span>${l}</span><div>${a.map((t,i)=>`<button class="tab${S[k]===i?' on':''}" data-k="${k}" data-v="${i}">${t}</button>`).join('')}</div></div>`;$('ops').innerHTML=o('df','الصعوبة',['سهل','عادي','صعب'])+o('btn','حجم الأزرار',['صغير','متوسط','كبير'])+o('mus','الموسيقى',['بلا','تعمل'])+o('vib','الاهتزاز',['بلا','يعمل']);$('stage').style.setProperty('--b',[.84,1,1.2][S.btn])}
let rot=false,""")
r("$('s-talk').onclick=","""$('stabs').onclick=e=>{const b=e.target.closest('.tab');if(b){sc=b.dataset.c;sfx.tick();drawShop()}};
$('items').onclick=e=>{const b=e.target.closest('.it');if(!b)return;const k=b.dataset.k,p=SHOP[sc][1].find(i=>i[0]===k)[2];if(!own(sc,k)){if(save.wallet<p){sfx.hurt();$('shm').textContent='ينقصك '+(p-save.wallet)+' تمرة';return}save.wallet-=p;save.own[sc+k]=1;sfx.life();$('shm').textContent='مبارك عليك!'}else{sfx.tick();$('shm').textContent=''}if(sc!=='perk')save.eq[sc]=k;persist();dress();drawShop()};
$('ops').onclick=e=>{const b=e.target.closest('.tab');if(b){save.set[b.dataset.k]=+b.dataset.v;persist();initAudio();sfx.tick();buzz(30);drawSet()}};
for(const i of['cset','cset2'])$(i).onclick=()=>{from=G.mode;show('set')};$('xset').onclick=()=>show(from);$('xshop').onclick=()=>{G.dates=save.wallet;ui();show('play')};$('xmem').onclick=()=>show(from==='mem2'?'map':G.lv===20&&from!=='mem2'?'play':'map');$('omem').onclick=()=>{from='mem2';show('mem');from='map'};$('ohub').onclick=()=>{initAudio();goHub()};
$('ctx').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();MD?.c?.[1]()});
$('s-talk').onclick=""")
r("if(G.lv<19)play(G.lv+1);else{load(0);show('map')}","if(G.lv<19&&(G.lv+1)%4)play(G.lv+1);else goHub()")
r("G.lv<19?'اليوم التالي':'خريطة الرحلة'","(G.lv+1)%4?'اليوم التالي':'عد إلى الواحة'")
r("fit();load(0);show('title');","drawSet();dress();fit();load(0);show('title');")
r("LV,load,play,md:","mem:()=>mem,MP,goHub,LV,load,play,md:")

# --- fixes from review
r("camX=damp(camX,P.x*(LV[G.lv].ar?.88:.72),6,dt);","camX=damp(camX,P.x*(title?1:LV[G.lv].ar?.88:.72),6,dt);")
r("draw(){this.p.forEach((p,i)=>p.m.scale.y=","draw(){const v=G.mode!=='shop';this.p.forEach(p=>p.m.visible=v);this.go.forEach(q=>q.m.visible=v);this.p.forEach((p,i)=>p.m.scale.y=")
r("$('xmem').onclick=()=>show(from==='mem2'?'map':G.lv===20&&from!=='mem2'?'play':'map');$('omem').onclick=()=>{from='mem2';show('mem');from='map'};","$('xmem').onclick=()=>{const m=memRet;memRet='play';show(m)};$('omem').onclick=()=>{memRet='map';show('mem')};")
r("let sc='scarf',from='map';","let sc='scarf',from='map',memRet='play';")
r("$('ctx').hidden=true;if(m==='shop')","$('stage').classList.toggle('hub',G.lv===20);$('ctx').hidden=true;if(m==='shop')")
r("const off=title?1.25:0","const off=title?(G.mode==='shop'?2.7:1.25):0")
# --- graphics
r("put(s,part(sph,'#a3491f',px+cos(i*1.6)*.3","put(s,part(ico1,'#a3491f',px+cos(i*1.6)*.3")
r("caps=new T.CapsuleGeometry(1,1.4,4,10)","ico1=new T.IcosahedronGeometry(1,1),capL=new T.CapsuleGeometry(1,1.4,2,7),caps=new T.CapsuleGeometry(1,1.4,4,10)")
r("part(caps,'#8f3f17',0,0,0,0,0,.35,.13),part(caps,'#d98a3d',-.05,.05,.03,0,0,.35,.07)","part(capL,'#8f3f17',0,0,0,0,0,.35,.13),part(capL,'#d98a3d',-.05,.05,.03,0,0,.35,.07)")
r("for(const d of dates)if(d.on&&n<90&&abs(d.z-P.z)<60)","for(const d of dates)if(d.on&&n<90&&abs(d.z-P.z)<48)")
r("if(!j.on||abs(j.z-P.z)>85)continue;","if(!j.on||abs(j.z-P.z)>68)continue;")
r("const n=g.attributes.position.count,a=new Float32Array(n*3);_c.set(col);\n for(let i=0;i<n;i++){a[i*3]=_c.r;a[i*3+1]=_c.g;a[i*3+2]=_c.b}","const n=g.attributes.position.count,a=new Float32Array(n*3);_c.set(col);g.computeBoundingBox();const y0=g.boundingBox.min.y,yh=g.boundingBox.max.y-y0,py=g.attributes.position,sh=flat&&yh>.35;\n for(let i=0;i<n;i++){const q=sh?.7+.36*smooth((py.getY(i)-y0)/yh):1;a[i*3]=_c.r*q;a[i*3+1]=_c.g*q;a[i*3+2]=_c.b*(sh?q*.97+.03:1)}")
r("sph=new T.SphereGeometry(1,14,10)","sph=new T.SphereGeometry(1,18,13)")
r("diffuseColor.rgb*=1.+(vUp>.7?rp*.028:0.)+(g-.5)*.05;","vec2 wq=vWP.xz*.17;float big=sin(wq.x*2.1+sin(wq.y*1.7)*1.4)*sin(wq.y*1.9+sin(wq.x*1.3)*1.2);\n diffuseColor.rgb*=1.+(vUp>.7?rp*.034+big*.055:big*.03)+(g-.5)*.05;\n if(vUp>.7){float sp=fract(sin(dot(floor(vWP.xz*26.),vec2(39.3,11.1)))*9631.7);diffuseColor.rgb+=step(.9965,sp)*.16;}\n diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.1);")
r("const charMat=new T.MeshLambertMaterial({vertexColors:true}),","""const rimU={value:new T.Color('#ffe2b0')};
const charMat=new T.MeshLambertMaterial({vertexColors:true}),""")
r("/* ---------- geometry kit ---------- */","""charMat.onBeforeCompile=s=>{s.uniforms.uRim=rimU;
 s.vertexShader='varying vec3 vNv,vPv;\\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\\nvPv=mvPosition.xyz;vNv=normalize(transformedNormal);');
 s.fragmentShader='varying vec3 vNv,vPv;uniform vec3 uRim;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',`vec3 rn=normalize(vNv);if(!gl_FrontFacing)rn=-rn;float rv=1.-max(dot(rn,normalize(-vPv)),0.);outgoingLight+=uRim*pow(rv,3.)*(.35+.65*max(rn.y,0.))*.55;outgoingLight+=diffuseColor.rgb*pow(max(rn.y,0.),4.)*.06;
#include <opaque_fragment>`)};
/* ---------- geometry kit ---------- */""")
r("diffuseColor.rgb=mix(mix(vec3(.02,.36,.42),vec3(.06,.52,.54),a*.5+.5),vec3(.72,.95,.9),f);`)","diffuseColor.rgb=mix(mix(vec3(.015,.3,.4),vec3(.05,.55,.56),a*.5+.5),vec3(.72,.95,.9),f*.85);`).replace('#include <opaque_fragment>',`vec3 vd=normalize(cameraPosition-vWP);vec3 wn=normalize(vec3(cos(vWP.x*1.7+uT*1.3)*.13+cos(vWP.z*3.1-uT*2.)*.08,1.,sin(vWP.z*1.9+uT)*.13+sin(vWP.x*2.7+uT*1.6)*.08));float fr=pow(1.-max(dot(vd,wn),0.),3.5);outgoingLight=mix(outgoingLight,uSky,clamp(fr*.8,0.,.72));float gl2=pow(max(dot(reflect(-vd,wn),normalize(vec3(.45,.4,-.8))),0.),70.);outgoingLight+=uSunC*gl2*.9;\n#include <opaque_fragment>`)")
r("s.uniforms.uT=waterU.t;","s.uniforms.uT=waterU.t;s.uniforms.uSky=waterU.sky;s.uniforms.uSunC=waterU.sun;")
r("s.fragmentShader='uniform float uT;varying vec3 vWP;","s.fragmentShader='uniform float uT;uniform vec3 uSky,uSunC;varying vec3 vWP;")
r("const waterU={t:{value:0}};","const waterU={t:{value:0},sky:{value:new T.Color()},sun:{value:new T.Color()}};")
r("ridgeM.color.copy(EC.h)","waterU.sky.value.copy(EC.m);waterU.sun.value.copy(EC.sc);rimU.value.copy(EC.sc).lerp(EC.m,.35);ridgeM.color.copy(EC.h)")
# softer, layered clouds and a wider sun glow
r("(smoothstep(.9965,.9975,a)*.8+pow(a,24.)*.28*(1.-st*.6))","(smoothstep(.9965,.9975,a)*.8+(pow(a,180.)*.5+pow(a,24.)*.3+pow(a,5.)*.12)*(1.-st*.6))")
r(" float w=sin(d.x*9.+d.z*4.+sin(d.y*30.)*.9)*sin(d.y*46.+d.x*3.);c=mix(c,mix(uh,vec3(1.),.6),smoothstep(.35,.9,w)*smoothstep(.08,.2,h)*smoothstep(.62,.3,h)*.5*(1.-st));"," vec2 cq=d.xz/(h+.22)*1.5;float w=0.,am=.5;for(int i=0;i<4;i++){vec2 ip=floor(cq),fp=fract(cq);fp=fp*fp*(3.-2.*fp);w+=am*mix(mix(hs(ip),hs(ip+vec2(1.,0.)),fp.x),mix(hs(ip+vec2(0.,1.)),hs(ip+vec2(1.,1.)),fp.x),fp.y);cq=cq*2.03+7.1;am*=.5;}float cl=smoothstep(.5,.78,w)*smoothstep(.04,.22,h);c=mix(c,mix(mix(uh,um,.25),mix(uh,vec3(1.),.75),smoothstep(.52,.86,w)),cl*.8*(1.-st*.8));")
# halos and living air
r("const shard=new T.Mesh(","""const HL=inst(new T.PlaneGeometry(2,2),60,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec2 v;varying vec3 k;void main(){v=uv*2.-1.;k=instanceColor;vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float z2=m.z*m.z;m.y-=z2*.0010;m.x+=z2*.0011*sin(cameraPosition.z*.011);m.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 v;varying vec3 k;void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(k*a*a,a*a);}'}),false);HL.setColorAt(0,new T.Color(1,1,1));HL.renderOrder=3;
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
const shard=new T.Mesh(""")
r("water.position.y=G.wl;MD?.draw(dt);","water.position.y=G.wl;MD?.draw(dt);airDraw();")
open('src/game.js','w',encoding='utf8').write(s)
h=open('src/index.v3.html',encoding='utf8').read()
def q(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:80]);h=h.replace(a,b)
q('<b id="nt">0</b></span></div>','<b id="nt">0</b></span><span id="ms" aria-label="الذكرى"><svg viewBox="0 0 32 32"><path d="M16 2l9 14-9 14-9-14z" fill="#b48cff" stroke="#fff" stroke-width="2"/></svg></span></div>')
q('left:57%;width:22%','left:61%;width:18%')
q('<div id="pad" hidden>','<button id="ctx" hidden></button><div id="pad" hidden>')
q("#bj{width:calc(98px*var(--u));height:calc(98px*var(--u))","#ctx{position:absolute;left:50%;bottom:calc(20px*var(--u));transform:translateX(-50%);background:#ffd05c;color:#5a2c14;box-shadow:0 5px 0 #b98a2a;z-index:3}#bj{width:calc(98px*var(--u)*var(--b,1));height:calc(98px*var(--u)*var(--b,1))")
q("#bs{width:calc(82px*var(--u));height:calc(82px*var(--u));right:calc(132px*var(--u))","#bs{width:calc(82px*var(--u)*var(--b,1));height:calc(82px*var(--u)*var(--b,1));right:calc(34px*var(--u) + 98px*var(--u)*var(--b,1))")
q('<p id="wd" style="color:var(--gold)"></p>','<p id="wd" style="color:var(--gold)"></p><p id="wm"></p>')
q(' id="g3">',' id="g3">') if ' id="g3">' in h else None
q('</svg><span id="g3t"></span></div>','</svg><span id="g3t"></span></div><div id="g4"><svg viewBox="0 0 24 24" fill="#b48cff"><path d="M12 1l7 11-7 11-7-11z"/></svg>الذكرى</div>')
q('<dd id="rb"></dd></div></dl>','<dd id="rb"></dd></div><div><dt>المحفظة</dt><dd id="wg"></dd></div></dl>')
q('<button class="b2" id="snd">كتم الصوت</button>','<button class="b2" id="cset">الإعدادات</button><button class="b2" id="snd">كتم الصوت</button>')
q('<div id="days"></div></div></section>','<div id="days"></div></div><div class="row" id="mb"><button id="ohub">الواحة</button><button class="b2" id="omem">الذكريات</button><button class="b2" id="cset2">الإعدادات</button></div></section>')
q('<section class="sc card" id="s-pause"','''<style>
#mb{justify-content:center;margin-top:2px}#mb button{font-size:calc(19px*var(--u));padding:calc(9px*var(--u)) calc(20px*var(--u)) calc(11px*var(--u))}.day em svg{width:calc(11px*var(--u));margin-inline-start:7px;vertical-align:-2px;fill:#0a3d45;stroke:#b48cff;stroke-width:1.500}.day em svg.on{fill:#b48cff}
.dark{background:#071f26f2!important}#wm{color:#d9c4ff}#s-win{gap:calc(9px*var(--u))}#s-win h2{font-size:calc(38px*var(--u))}
#s-shop{align-items:flex-start;background:linear-gradient(to left,#0f5c66f5 0 58%,#0f5c6600 82%);gap:calc(10px*var(--u));padding-inline:calc(26px*var(--u))}#s-shop h2{font-size:calc(34px*var(--u))}#wal{color:var(--gold);font-family:Tajawal}.tabs{display:flex;gap:calc(7px*var(--u));flex-wrap:wrap}
#items{display:grid;grid-template-columns:repeat(5,calc(96px*var(--u)));gap:calc(8px*var(--u));min-height:calc(150px*var(--u))}.it{background:#083b43;box-shadow:none;padding:calc(9px*var(--u)) calc(5px*var(--u));display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:calc(5px*var(--u));border:3px solid transparent}.it.eq{border-color:var(--gold)}.it i{width:calc(38px*var(--u));height:calc(38px*var(--u));border-radius:50%;border:3px solid #fff6e0}.it b{font:700 calc(14.500px*var(--u))/1.25 Tajawal}.it small{font:700 calc(13px*var(--u))/1.3 Tajawal;color:#bfe3df}.it em{font:700 calc(14px*var(--u))/1.2 Tajawal;color:var(--gold)}.it em.no{color:#ff9d8f}
#s-mem{align-items:stretch;background:#071f26f0;padding-inline:calc(30px*var(--u));gap:calc(8px*var(--u))}#s-mem .hd{display:flex;justify-content:space-between;align-items:center}#s-mem h2{font-size:calc(31px*var(--u));color:#d9c4ff}#mc{margin:0}#ml2{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:calc(2px*var(--u)) calc(26px*var(--u));font-size:calc(14px*var(--u));line-height:1.5}#ml2 li{opacity:.45;border-bottom:1px solid #b48cff33;padding-block:calc(1px*var(--u))}#ml2 li.on{opacity:1;color:#efe6ff}
#ops{display:grid;gap:calc(9px*var(--u))}.op{display:flex;justify-content:space-between;align-items:center;gap:calc(30px*var(--u));font-size:calc(19px*var(--u))}.op div{display:flex;gap:7px}
</style>
<section class="sc" id="s-shop" hidden><h2>دكان الواحة، معك <span id="wal"></span> تمرة</h2><div class="tabs" id="stabs"></div><div id="items"></div><div class="row" style="align-items:center"><button id="xshop">خروج</button><p id="shm" style="margin:0;color:var(--gold)"></p></div></section>
<section class="sc" id="s-mem" hidden><div class="hd"><div><h2>ذكريات القبلي</h2><p id="mc"></p></div><button class="b2" id="xmem">رجوع</button></div><ol id="ml2"></ol></section>
<section class="sc card" id="s-set" hidden><h2>الإعدادات</h2><div id="ops"></div><button id="xset">تم</button></section>
<section class="sc card" id="s-pause"''')
q('#c{position:absolute;inset:0;width:100%;height:100%;display:block}','#c{position:absolute;inset:0;width:100%;height:100%;display:block}#vg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,#0000 58%,#1a0b2a55 100%)}.hub #hl>span:not(:nth-child(2)),.hub #bar,.hub #tm{display:none}')
q('<canvas id="c"></canvas>','<canvas id="c"></canvas><div id="vg"></div>')
open('src/index.src.html','w',encoding='utf8').write(h)
