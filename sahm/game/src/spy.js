/* ================= the spy mission: the palace of the Scale =================
   four acts on one road (s = metres): garden 0-86, courtyard 88-152, vault 156-206, roofs 209-end */
const SPY={down:0,seen:0,code:[],got:[],n:2};let SPYI,spyGo,spyWin;
/* the two men of this story. The father wears the same purple scarf as his son */
const SPYG={aqr:()=>human('#8a1f24','#17131f','#9a5f38',1.3,{brow:'#17110f',x:[part(sph,'#17110f',0,1.72,-.2,0,0,0,.2,.13,.1),part(cone,'#17110f',0,1.55,-.2,PI,0,0,.11,.34,.08),part(box,'#17110f',.1,1.9,-.235,0,0,0,.13,.1,.03),part(box,'#17110f',0,1.97,-.2,0,0,-.35,.46,.03,.1),part(box,'#c9705a',-.13,1.8,-.235,0,0,.5,.02,.16,.02),part(sph,'#ffd05c',0,2.12,-.24,0,0,0,.05,.06,.03),part(box,'#17131f',0,.8,.34,.08,0,0,.95,1.5,.06),part(sph,'#c8a040',-.36,1.42,0,0,0,0,.17,.13,.19),part(sph,'#c8a040',.36,1.42,0,0,0,0,.17,.13,.19),part(tor,'#ffd05c',0,1.12,-.33,0,0,0,.09,.09,.09),part(cone,'#ffd05c',0,1.3,-.33,0,0,.5,.03,.16,.03),part(box,'#d8dde6',.56,1.25,-.35,.7,0,0,.09,1.5,.05),part(box,'#c8a040',.56,.72,.1,.7,0,0,.3,.09,.09)]}),
 dad:()=>human('#1d1a2e','#2a2542','#c68a5e',1.12,{x:[part(sph,'#1d1a2e',0,1.5,-.12,0,0,0,.2,.13,.14),part(tor,'#7a2874',0,1.31,-.02,PI/2,0,0,.2,.17,.34),part(box,'#7a2874',.12,1.08,-.27,0,0,.1,.13,.4,.05),part(box,'#1d1a2e',0,.75,.27,0,0,0,.7,1.25,.06)]})};{
WHO.dad=['المقنّع',''];WHO.aqr=['العقرب',''];
ENV.spy={...ENV.night,h:'#3c5288',hs:'#b4c0f2',hg:'#6a5a78',hi:1.55,sc:'#ffe6cc',si:1.5};EO.spy=mkEnv('spy');LUXE.spy=[.05,.8,1.3,[.16,.24,.5],[.97,.98,1.12]];
LOOK.roofs={top:'#c99a72',side:'#7d5a52',bank:['#8fa4e0','#7f94d6']};TH.roofs={e:9,a:-6.5,b:3,r:.4};
const CHIM=[[464,-3.1],[464,3.1],[481,-3.1],[481,3.1]];
const RIDD=[[1,'كم قمرًا في السماء؟'],[2,'كم سنامًا على ظهر جملين؟'],[3,'كم ضلعًا للمثلث؟'],[4,'كم رِجلًا للجمل؟'],[5,'كم إصبعًا في اليد الواحدة؟'],[6,'كم وجهًا للمكعب؟']];
const ORD=['الأول','الثاني','الثالث'];
/* walls and things to hide behind */
const SW=(s,x,wx,ls,h,l)=>{solid(s-ls/2,s+ls/2,x-wx/2,x+wx/2,h,h,{wall:true,cov:h});l.forEach(p=>put(s,p))};
const hedge=(s,x,wx,ls=1.5)=>{const l=[part(box,'#2f6b46',x,.8,-s,0,0,0,wx,1.6,ls,true),part(box,'#8a6a4a',x,.12,-s,0,0,0,wx+.2,.24,ls+.2,true)];for(let i=0;i<wx*1.4;i++)l.push(part(ico1,i%2?'#3f8a55':'#357a4c',x-wx/2+(i+.5)/1.4,1.6,-s+(hash(i,s)-.5)*.5,i,i,0,.5,.34,.6));SW(s,x,wx,ls,1.75,l)};
const crate=(s,x,n=1)=>{const w=n*1.25,l=[];for(let i=0;i<n;i++){const q=x-w/2+.625+i*1.25;l.push(part(box,i%2?'#a8743f':'#96653a',q,.48,-s,0,0,0,1.2,.96,1.2,true),part(box,'#6b4426',q,.48,-s+.61,0,0,.78,1.4,.13,.05,true),part(box,'#6b4426',q,.95,-s,0,0,0,1.24,.08,1.24,true))}SW(s,x,w,1.25,.98,l)};
const pillar=(s,x,c='#d8c39a')=>SW(s,x,1.3,1.3,5,[part(cyl,c,x,2.4,-s,0,0,0,.5,4.8,.5),part(box,'#a88a5c',x,.2,-s,0,0,0,1.3,.4,1.3,true),part(box,'#a88a5c',x,4.75,-s,0,0,0,1.3,.4,1.3,true),part(cyl,'#c8a040',x,3.9,-s,0,0,0,.54,.14,.54)]);
const wallX=(a,b,x,h=5,c='#a87a58')=>{for(let q=a;q<b;q+=6){const l=min(6,b-q),m=q+l/2;put(m,part(box,c,x,h/2-1,-m,0,0,0,1.2,h+2,l,true));put(m,part(box,'#c99a68',x,h+.1,-m,0,0,0,1.5,.3,l,true));for(let i=0;i<l/2;i++)put(m,part(box,'#c99a68',x,h+.55,-q-1-i*2,0,0,0,1.3,.7,.9,true));if(fl(q/6)%2)glow.push(part(sph,'#ffc25a',x-Math.sign(x)*.8,2.7,-m,0,0,0,.16,.24,.16)),put(m,part(box,'#4a3424',x-Math.sign(x)*.75,2.4,-m,0,0,0,.3,.12,.3))}};
/* a house whose roof you run on */
const RFS=[];const roof=(a,b,x,w,y,o={})=>{solid(a,b,x-w,x+w,y,9);RFS.push([a,b,x,w,y]);const m=(a+b)/2,l=b-a,c=['#a8795e','#96695a','#b58a68','#8a6a6e'][fl(hash(a,3)*4)];put(m,part(box,c,x,y/2-4.1,-m,0,0,0,w*2-.2,y+8,l-.2,true));put(m,part(box,'#d2a67c',x,y-.15,-m,0,0,0,w*2+.25,.3,l+.25,true));for(let q=a+1.6;q<b-1;q+=2.6)for(const k of[-1,1])glow.push(part(box,hash(q,k)<.6?'#ffc25a':'#5a4a6a',x+k*w,y-2.2-hash(q)*.8,-q,0,0,0,.12,.9,.6));for(let i=-1;i<2;i++)glow.push(part(box,hash(a,i)<.6?'#ffb84a':'#5a4a6a',x+i*w*.55,y-2.1,-a+.02,0,0,0,.6,.9,.12));if(o.b)for(const[s,q,ww]of o.b){solid(s-.5,s+.5,x+q-ww/2,x+q+ww/2,y+.95,.95,{wall:true});put(s,part(box,'#8a5f4a',x+q,y+.47,-s,0,0,0,ww,.95,1,true));put(s,part(box,'#d2a67c',x+q,y+.95,-s,0,0,0,ww+.2,.12,1.2,true))}if(o.d)put(m,part(sph,'#3f8f9a',x+o.d,y+.1,-m,0,0,0,1.2,1.5,1.2))};
LV.push({id:'spy',spy:1,o:12,ch:12,sx:1,req:()=>false,rt:'',pals:0,name:'قصر الميزان',title:'خرجت بالدفتر',goal:'تسلل إلى القصر، وافتح الخزنة، واهرب بالدفتر السري',env:'spy',mode:'spy',par:240,
 sec:[D('bazaar',-40,8.5,0,'spy'),D('hall',154,5.5,0,'hall'),D('roofs',208.5,6,0,'spy')],
 intro:tl(['elder|سهم، هذا صوتي في أذنك. أنا الشيخ، وسأرشدك طوال الليل.','sahm|أسمعك. ما الخطة؟','elder|ثلاث خطوات. اجمع رمز الخزنة، وخذ الدفتر الأسود، ثم اهرب من السطح.','sahm|وإن رآني العقرب؟','elder|فاركض... ولا تلتفت.']),
 outro:tl(['|على السطح الأخير رجل مقنّع. على عنقه وشاح بنفسجي، مثل وشاح سهم تمامًا.','sahm|هذا الوشاح نسجته جدتي! من أنت؟','dad|أنا أبوك يا سهم.','sahm|لكن العقرب قبض عليك!','dad|هربت منه. ومنذ عام وأنا أتخفّى بين رجاله، لأعرف من هو زعيم الميزان.','sahm|وعرفت؟','dad|اسمه في الدفتر الذي معك. افتح الصفحة الأخيرة.','|«زعيم منظمة الميزان: الشيخ».','sahm|الشيخ؟! هو من أرسلني إلى هنا!','dad|هذا الدفتر هو الدليل الوحيد ضده. أرسلك لتحضره إليه، فيحرقه.','elder|أحسنت يا سهم. لا تتحرك من مكانك... أنا قادم إليك.','dad|اركض يا بني!']),
 why:'أبو سهم دخل هذا القصر قبل عام ولم يخرج. والدفتر الأسود يكشف ما حدث له',
 build(){floor(-14,154);floor(154,208.5);
  const gd=(s,c)=>{door(s,0);movers.at(-1).cond=c};
  wallX(16,152,-9.3);wallX(16,152,9.3);for(const k of[-1,1]){for(const s of[20,88,150]){put(s,part(cyl,'#b58662',k*10.4,3.6,-s,0,0,0,2,11,2));put(s,part(sph,'#2f8f94',k*10.4,9.2,-s,0,0,0,2,2.3,2));put(s,part(cone,'#ffd05c',k*10.4,12,-s,0,0,0,.2,1.4,.2))}}
  /* the gate and its sleepy guard */
  crate(6,-3,2);hedge(10,4.5,3.5);gd(22,()=>!!MD?.key);
  /* the garden */
  hedge(29,-4,4.5);hedge(29,4.8,4);hedge(39,0,5);hedge(45.5,-5.6,4);SW(51,0,3.4,3.4,1,[part(cyl,'#d8c39a',0,.45,-51,0,0,0,1.75,.9,1.75),part(cyl,'#c9b183',0,1.3,-51,0,0,0,.25,1.6,.25),part(cyl,'#d8c39a',0,2,-51,0,0,0,.8,.16,.8)]);glow.push(part(cyl,'#4fd6f0',0,.93,-51,0,0,0,1.5,.04,1.5));
  hedge(57,4.6,4.4);hedge(61,-3.4,4.4);hedge(68,2,5);hedge(74,-5.2,4);crate(79,3,2);gd(86,()=>SPY.got[0]);
  /* the courtyard */
  crate(93,-3.4,2);crate(93,4,2);pillar(99,0);pillar(99,-6);pillar(99,6);crate(106,-1.6,2);crate(106,5.6,2);pillar(113,-3.6);pillar(113,3.6);crate(118.5,0,3);crate(125,-5.4,2);crate(125,5.4,2);pillar(131,0);pillar(131,-5);pillar(131,5);crate(138,-2.6,2);crate(138,4.6,2);hedge(143.5,0,3.6);gd(152,()=>SPY.got.filter(Boolean).length>2);
  /* the hall and the vault */
  for(const s of[160,166,172])for(const k of[-1,1])pillar(s,k*3.1);gd(178,()=>!MD?.vt||MD.ph>1);gd(195,()=>MD?.ph>0);gd(207,()=>MD?.ph>1);
  put(198,part(box,'#5a3b22',0,.5,-200,0,0,0,1.6,1,1,true));put(198,part(box,'#c8a040',0,1.02,-200,0,0,0,1.8,.1,1.2,true));
  /* the roofs */
  roof(208.4,226,0,3.4,0);roof(229.4,241,-1.6,2.8,.6,{b:[[235,-1.1,3.4]]});roof(245,258,1.4,3,0,{d:2.6});roof(261.4,272,-.6,2.6,1);crum(275,279,0,1.6,1);crum(281.6,285.6,1,1.6,1);roof(288.6,304,0,3.4,.6,{b:[[294,-1.6,3.4],[299.5,1.6,3.4]]});roof(308.2,320,-2,2.6,1.4);roof(323.6,334,1.6,2.4,2.4);
  zip(332.6,1.6,5.4,366,-1,2.6);roof(363,382,-1,3.4,-1.6,{b:[[373,0,6.8]]});roof(386,397,1.6,2.6,-1);crum(400,404,.6,1.5,-1);crum(406.8,410.8,-1,1.5,-1);crum(413.6,417.6,.4,1.5,-1);roof(420.8,436,0,3.2,-.6,{b:[[427,0,6.4]]});roof(440.4,452,-1.6,2.6,.6);roof(456.2,490,0,5.4,-.4);for(const[q,x]of CHIM){for(const k of[-1,1])if(q>470&&x>0)put(473,part(box,'#d2a67c',k*5.35,0,-473.1,0,0,0,.25,.9,33.6,true));solid(q-.8,q+.8,x-.8,x+.8,2.4,2.8,{wall:true,chim:1});put(q,part(box,'#8a5f4a',x,1,-q,0,0,0,1.6,2.8,1.6,true));put(q,part(box,'#d2a67c',x,2.45,-q,0,0,0,1.9,.3,1.9,true));glow.push(part(box,'#ffb84a',x,1.6,-q+.82,0,0,0,.5,.6,.05))}roof(493.4,512,0,3.4,-.4);
  dline(231,240,4,-1.6,.6);dline(247,256,4,1.4);dline(290,303,5,0,.6);dline(310,319,4,-2,1.4);dline(367,380,5,-1,-1.6);dline(423,434,4,0,-.6);dline(442,451,4,-1.6,.6);
  for(let s=212;s<516;s+=9)for(const k of[-1,1]){const h=hash(s,k)*3.4-1.6,x=k*(9.6+hash(s,k+2)*2),c=['#8a6458','#7a5a5e','#a0785e'][fl(hash(s,k+5)*3)];put(s,part(box,c,x,h/2-3.6,-s,0,0,0,5,h+7,7.6,true));put(s,part(box,'#b58a6a',x,h,-s,0,0,0,5.3,.3,7.9,true));for(let i=0;i<3;i++)glow.push(part(box,hash(s,i+k*3)<.55?'#ffc25a':'#4c4064',x-k*2.52,h-1.6-(i%2)*.2,-s+2.4-i*2.4,0,0,0,.1,.9,.7));if(hash(s,k+9)<.3){put(s,part(sph,'#2f7f8a',x,h+.1,-s,0,0,0,1.7,1.9,1.7));put(s,part(cone,'#ffd05c',x,h+2.5,-s,0,0,0,.14,.9,.14))}}
  {const m=new T.Mesh(new T.PlaneGeometry(260,420).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x3a57a8}));m.position.set(0,-5.6,-400);W.add(m)}
  for(let s=216;s<530;s+=11)for(const k of[-1,1]){const h=hash(s,k+20)*3-2.4,x=k*(17.5+hash(s,k+3)*3);put(s,part(box,'#6d5054',x,h/2-3.6,-s,0,0,0,7,h+7,8.6,true));put(s,part(box,'#8f6e5e',x,h,-s,0,0,0,7.3,.3,8.9,true));glow.push(part(box,'#ffc25a',x-k*3.52,h-1.4,-s+1.5,0,0,0,.1,.8,.6))}
  goalAt(503,-.4,null)}});
SPYI=LV.length-1;
/* the men of the Scale. p: the way they walk, [s,x] each. r: how far they see */
const GUARDS=[{p:[[16,1.2]],a:0,r:6,key:1},
 {p:[[34.5,-6.5],[34.5,6.5]],r:7},{p:[[46,4.6],[64,7.2]],r:7.5},{p:[[71.4,-7],[71.4,6.5]],r:7},
 {p:[[102.5,-7],[102.5,7]],r:7.5},{p:[[109.6,-6.5],[121.6,-6.5],[121.6,6.5],[109.6,6.5]],loop:1,r:7,cap:1},{p:[[134.5,6.8],[134.5,-6.8]],r:7},{p:[[147,-4.6],[147,4.6]],r:7.5},
 {p:[[175.2,0],[157.5,0]],r:7.5,w:2.6}];
const SCR=[[60,-7,0],[112.5,7.4,1]],WIRES=[163,169,175.2+1.2],SHADES=[[36.5,-7.4],[65.5,-7.3],[76.5,7],[96,-7.2],[116,7.2],[141,-7.2]],SCP=[88,156,180,209,261.6,308.4,364,420.9,457];
const gKey=k=>k===0?{r:'#2a2440',h:'#7a2230'}:{r:'#5a2030',h:'#d6a23c'};
const RAYS=16,FOV=.62;
const castR=(l,x,z,dx,dz,R,hh)=>{let t=R;for(const b of l){if(b.y+b.hy<hh)continue;const ax=(b.x-b.hx-x)/(dx||1e-6),bx=(b.x+b.hx-x)/(dx||1e-6),az=(b.z-b.hz-z)/(dz||1e-6),bz=(b.z+b.hz-z)/(dz||1e-6),n=max(min(ax,bx),min(az,bz)),f=min(max(ax,bx),max(az,bz));if(f>0&&n<f&&n<t)t=max(0,n)}return t};
const obj=t=>{const e=$('spo');if(e.dataset.t!==t){e.dataset.t=t;e.innerHTML='<s>الهدف</s> '+t;e.classList.remove('new');void e.offsetWidth;e.classList.add('new')}};
const rad=(...l)=>{SPY.q=SPY.q||[];for(const t of l){const i=t.indexOf('|');SPY.q.push([t.slice(0,i),t.slice(i+1)])}},radNow=(...l)=>{SPY.q=[];SPY.rt=0;rad(...l)};
const radTick=dt=>{SPY.rt=(SPY.rt||0)-dt;if(SPY.rt>0)return;const e=$('rad'),n=SPY.q?.shift();if(!n){if(!e.hidden)e.hidden=true;return}e.className=n[0];e.innerHTML=face(n[0],n[1])+`<p><b>${WHO[n[0]][0]}</b>${n[1]}</p>`;e.hidden=false;SPY.rt=1.5+n[1].length*.058;tone(n[0]==='aqr'?150:520,n[0]==='aqr'?110:700,.09,'square',.05)};
const act=(n,t)=>{const e=$('act');e.innerHTML=`<s>${n}</s>${t}`;e.className='';void e.offsetWidth;e.className='on';dumA()},dumA=()=>{tone(70,40,.7,'sine',.6);tone(146,73,.9,'triangle',.18)};
const card=(n,t)=>{const e=$('spn');e.innerHTML=n?`<b>${n}</b>${t}`:'';e.className='';void e.offsetWidth;if(n)e.className='on'};
const boomAt=(x,y,z,k=1)=>{sfx.boom();buzz(50);G.shake=max(G.shake,.4*k);burst(x,y+.5,z,['#ffb52e','#ff6b2c','#fff1cf','#4a3a34'],fl(26*k),9*k,.26*k,.9);puff(x,y+.6,z,fl(9*k),1.3*k,'#6a5a6a',.7,1.4,1.4,3)};
MODES.spy={
init(){const sh=[...RIDD].sort(()=>rnd()-.5).slice(0,3);SPY.code=sh;SPY.got=[];SPY.n=2;SPY.seen=0;SPY.down=0;this.ph=0;this.key=0;this.i=0;this.al=0;this.vt=0;this.beat=0;this.said={};this.bh=3;this.bs=null;SPY.q=[];SPY.rt=0;
 this.g=GUARDS.map((q,i)=>{const g=new T.Group(),c=gKey(q.cap?1:0),b=M([...human(c.r,c.h),part(cyl,'#6b4a2c',.42,.95,-.1,0,0,0,.035,2.1,.035),part(cone,'#d8dde6',.42,2.15,-.1,0,0,0,.09,.34,.09),...(q.cap?[part(box,'#f6e6b8',-.26,.72,.24,0,.3,.2,.2,.26,.08)]:[])]);g.add(b);if(q.key){const k=M([part(tor,'#ffd05c',-.28,.72,.2,0,0,0,.09),part(box,'#ffd05c',-.28,.56,.2,0,0,0,.04,.2,.04)]);g.add(k);g.k=k}
  const e=new T.Mesh(merge([part(sph,'#ff4a3a',0,.42,0,0,0,0,.1,.26,.1),part(sph,'#ff4a3a',0,0,0,0,0,0,.1)]),glowMat);e.position.y=2.35;g.add(e);const star=new T.Mesh(merge([0,1,2].map(i=>part(sph,'#ffd76b',cos(i*2.1)*.42,0,sin(i*2.1)*.42,0,0,0,.09))),glowMat);W.add(g,star);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array((RAYS+2)*3),3));const ix=[];for(let k=0;k<RAYS;k++)ix.push(0,k+1,k+2);geo.setIndex(ix);const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffd05c,transparent:true,opacity:.4,depthWrite:false,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=3;W.add(m);
  const mn=min(...q.p.map(p=>p[0]))-26,mx=max(...q.p.map(p=>p[0]))+26;return{...q,i,g,e,star,m,b,bx:solids.filter(b=>b.cov&&-b.z>mn&&-b.z<mx)}});
 this.sc=SCR.map(([s,x,k])=>{const m=M([part(cyl,'#f6e6b8',0,0,0,0,0,PI/2,.16,.7,.16),part(cyl,'#c8433a',0,0,0,0,0,PI/2,.18,.14,.18)]);W.add(m);put(s,part(cyl,'#6b4426',x,.4,-s,0,0,0,.5,.8,.5));return{s,x,k,m}});
 this.w=WIRES.map(s=>{const m=new T.Mesh(new T.CylinderGeometry(.03,.03,11).rotateZ(PI/2),new T.MeshBasicMaterial({color:0xff5a4a}));m.position.set(0,.42,-s);W.add(m);return{s,m,t:0}});
 this.sd=SHADES.map(([s,x])=>{const m=new T.Mesh(new T.CircleGeometry(1.7,28).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x0a0d2a,transparent:true,opacity:.62,depthWrite:false}));m.position.set(x,.03,-s);W.add(m);const c=M([part(box,'#3b2f5e',0,2.9,0,.1,0,0,3.4,.08,3),...[-1.5,1.5].flatMap(a=>[-1.3,1.3].map(b=>part(cyl,'#6b4426',a,1.4,b,0,0,0,.05,2.9,.05)))]);c.position.set(x,0,-s);W.add(c);return{s,x}});
 const spot=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide});this.sp=new T.Group();this.sp.add(new T.Mesh(new T.CircleGeometry(2,30).rotateX(-PI/2),spot(0xfff0b0,.55)));W.add(this.sp);
 this.pd=[0,1,2,3,4,5].map(i=>pad(-4.5+i*1.8,188,i+1,'#0f5c66',.62,.8));this.doc=M([part(box,'#17131f',0,0,0,0,0,0,.7,.16,.9,true),part(box,'#ffd05c',0,.09,0,0,0,0,.24,.03,.24)]);W.add(this.doc);
 this.ru=[0,1,2].map(i=>{const m=M(!i?SPYG.aqr():[...human('#2a2440','#7a2230'),part(box,'#d8dde6',.42,1.25,-.3,.6,0,0,.06,.9,.05)]);W.add(m);return m});
 this.ar=[...Array(5)].map(()=>{const r=new T.Mesh(new T.RingGeometry(.75,1.05,28).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xff4a3a,transparent:true,opacity:.8,depthWrite:false})),a=M([part(cyl,'#6b4426',0,.8,0,0,0,0,.04,1.6,.04),part(cone,'#d8dde6',0,-.05,0,PI,0,0,.1,.24,.1),part(box,'#c8433a',0,1.5,0,0,0,0,.24,.3,.03)]);W.add(r,a);return{r,a,t:9}});
 this.man=M(SPYG.dad());this.man.position.set(0,-.4,-506);this.man.rotation.y=PI;this.aq=new T.Group();this.aq.add(M(SPYG.aqr()));this.aq.add(M([part(cyl,'#6b4a2c',-.55,1.1,-.3,0,0,0,.03,.5,.03),part(sph,'#ffd76b',-.55,.8,-.3,0,0,0,.14,.18,.14)]));W.add(this.aq);
 this.ln=new T.Mesh(new T.PlaneGeometry(1.8,13).rotateX(-PI/2).translate(0,0,-6.5),new T.MeshBasicMaterial({color:0xff2f22,transparent:true,opacity:.5,depthWrite:false}));W.add(this.ln);this.bst=new T.Mesh(merge([0,1,2,3].map(i=>part(sph,'#ffd76b',cos(i*1.57)*.6,0,sin(i*1.57)*.6,0,0,0,.12))),glowMat);W.add(this.bst);
 this.mk=new T.Mesh(merge([part(cone4,'#ffd05c',0,.35,0,PI,0,0,.34,.6,.34,true),part(cyl,'#ffd05c',0,.95,0,0,0,0,.09,.5,.09)]),glowMat);W.add(this.mk);W.add(this.man);this.hud()},
reset(s){G.snk=false;this.sm=null;this.al=0;SPY.n=2;this.ch=null;this.vt=0;if(s<207)this.ph=min(this.ph,0);if(s>207)this.ph=2;if(s<20)this.key=0;this.i=0;this.ci=SCP.filter(c=>c<=s+.1).length;this.w.forEach(w=>w.t=0);this.ar.forEach(a=>a.t=9);this.at=0;
 G.slo=0;G.fx=0;this.bs=null;if(s<456)this.bh=3;this.g.forEach(q=>{if(q.dn&&q.sv)return;const p=q.p[0];Object.assign(q,{s:p[0],x:p[1],n:q.p.length>1?1:0,d:1,a:q.a0??(q.a0=q.a??0),wt:0,al:0,st:0,ch:0,dn:0,lk:0})});if(this.ph>1)this.cs=s-15;meter('الانتباه','#ffb83a');G.mt.v=0;this.hud()},
caught(t){if(P.dead)return;P.inv=0;P.shield=false;SPY.seen++;tell(t||'قُبض عليك! حاول من جديد',3);sfx.slam();die()},
hud(){$('spk').textContent=SPY.n;$('spk').parentNode.classList.toggle('off',!SPY.n);$('sps').classList.toggle('on',!!G.snk);$('spc').innerHTML=this.ph?'':SPY.code.map((c,i)=>SPY.got[i]?`<span><u>${ORD[i]}</u>${c[1]}</span>`:'').join('')},
smoke(){if(!SPY.n||P.dead||this.ph>1||G.mode!=='play')return;SPY.n--;this.sm={x:P.x,z:P.z,t:5};sfx.slam();buzz(30);puff(P.x,.6,P.z,40,1.5,'#c9cfe6',.8,.8,2.4,5);this.hud();tell('دخان! اختفِ قبل أن ينقشع',2.4)},
take(i){SPY.got[i]=1;sfx.cp();buzz(30);setFace('joy',1.4);{const n=SPY.got.filter(Boolean).length;rad(n>2?'elder|معك الرمز كاملًا! الخزنة خلف الباب الكبير.':n>1?'sahm|قصاصتان. بقيت واحدة.':'sahm|القصاصة الأولى معي. بقيت اثنتان في الساحة.')}tell('قصاصة من الرمز. الرقم '+ORD[i]+': '+SPY.code[i][1],5.5);this.hud()},
once(k,f){if(this.said[k])return;this.said[k]=1;f()},
/* where the next thing to do is */
tgt(s){if(this.ph>1)return this.bs?.st==='daze'?[this.bs.x,this.bs.s,2.7]:this.bh<1?[0,505,2.4]:null;if(!this.key)return[this.g[0].x,this.g[0].s,2.9];if(!SPY.got[0])return[-7,60,1.7];if(s<87)return[0,86,2.6];if(!SPY.got[1])return[7.4,112.5,1.7];if(!SPY.got[2])return[this.g[5].x,this.g[5].s,2.9];if(s<178)return[0,s<152?152:181,2.6];return this.ph?[0,200,1.8]:null},
/* is the boy seen from x,z along a? */
shut(q,s){return movers.some(m=>m.door&&m.y>m.base-2.6&&(-m.z-q.s)*(-m.z-s)<0)},
sees(q){if(P.dead||P.inv>1.0&&G.time<1.5)return 0;const dx=P.x-q.x,dz=P.z+q.s,d=hypot(dx,dz),R=q.r*(G.snk?.8:1)*(q.ch?1.7:1);if(d>R)return 0;if(this.hid||this.sm&&(hypot(this.sm.x-P.x,this.sm.z-P.z)<3.6||hypot(this.sm.x-q.x,this.sm.z+q.s)<3.6))return 0;const a=Math.atan2(-dx,-dz),df=abs(Math.atan2(sin(a-q.a),cos(a-q.a)));if(df>(q.ch?1.5:FOV)&&d>.9)return 0;if(castR(q.bx,q.x,-q.s,dx/(d||1),dz/(d||1),d,P.y+(G.snk?.72:1.15))<d-.05)return 0;return 1-d/R*.75},
walk(q,s,x,v,dt){const dx=x-q.x,ds=s-q.s,d=hypot(dx,ds);if(d>.05){const a=Math.atan2(-dx,ds),e=Math.atan2(sin(a-q.a),cos(a-q.a));q.a+=e*(1-Math.exp(-7*dt));if(abs(e)<1.2){const m=min(d,v*dt);q.x+=dx/d*m;q.s+=ds/d*m;q.run=(q.run||0)+m}}return d},
push(q){for(const b of q.bx){const px=b.hx+.4-abs(q.x-b.x),pz=b.hz+.4-abs(-q.s-b.z);if(px>0&&pz>0){if(px<pz)q.x+=q.x>b.x?px:-px;else q.s-=-q.s>b.z?pz:-pz}}q.x=clamp(q.x,-8,8)},
alarm(q){if(q.ch<=0){G.slo=.45;rad(q.cap?'aqr|أمسكوه حالًا!':'elder|رأوك! اختبئ بسرعة!');SPY.seen++;sfx.hurt();sfx.boom();buzz(80);G.shake=.25;setFace('fear',1.6);tell('رآك! اقطع نظره، أو ارمِ الدخان، أو اضربه')}q.ch=3.2},
step(dt,s){
 if(this.ph<2&&s>SCP[this.ci]&&SCP[this.ci]<209||this.ph>1&&s>SCP[this.ci]&&P.gr){const c=SCP[this.ci++],r=RFS.find(r=>c>=r[0]-.2&&c<=r[1]);Object.assign(SPAWN,{s:c+.8,x:r?r[2]:0,y:r?r[4]:0});this.g.forEach(q=>{if(q.dn)q.sv=1});sfx.tick();if(c<209)SPY.n=2;this.hud();$('spv').className='';void $('spv').offsetWidth;$('spv').className='on'}
 if(this.sm){this.sm.t-=dt;if(rnd()<dt*26)puff(this.sm.x+(rnd()-.5)*5,.4,this.sm.z+(rnd()-.5)*5,1,1.5,'#c9cfe6',.6,.5,1.6,1);if(this.sm.t<=0)this.sm=null}
 if(this.ph>1){this.flee(dt,s);return}
 this.hid=G.snk&&this.sd.some(q=>hypot(q.x-P.x,q.s-s)<1.7);
 obj(!this.key?'خذ المفتاح من حارس البوابة':!SPY.got[0]?'ابحث في الحديقة عن قصاصة الرمز':s<87?'ادخل الساحة':!SPY.got[1]||!SPY.got[2]?(SPY.got[1]?'اسرق القصاصة من حزام القائد':'قصاصة على البرميل، وأخرى مع القائد'):s<178?'اعبر الأسلاك إلى غرفة الخزنة':this.ph?'خذ الدفتر الأسود':'افتح الخزنة: '+this.i+' من 3');
 if(s<20)this.once('a1',()=>act('الفصل الأول','التسلل إلى الحديقة'));
 if(s>24)this.once('g',()=>rad('elder|ثلاثة حراس هنا. اختبئ خلف الشجيرات حين يلتفتون.'));
 if(s>88.5)this.once('a2',()=>{act('الفصل الثاني','ساحة العقرب');rad('aqr|زيدوا الحراسة! أشمّ رائحة لص في قصري.','sahm|هذا هو... العقرب. فوق السور.','elder|ضوء مصباحه يكشفك. وقائد الساحة ذو العمامة الذهبية معه قصاصة، فاسرقها من خلفه.')});
 if(s>154.5)this.once('a3',()=>{act('الفصل الثالث','غرفة الخزنة');rad('elder|أسلاك حمراء على الأرض! اقفز فوقها ولا تلمسها.')});
 let top=0;const v=hypot(P.vx,P.vz),loud=P.gr&&v>5.4&&!G.snk;
 for(const q of this.g){if(q.dn)continue;const d=hypot(q.x-P.x,q.s-s);if(d>40)continue;const far=this.shut(q,s);if(far&&q.ch>0){q.ch=0;q.al=0}
  if(q.st>0){q.st-=dt;q.al=0;continue}
  if(this.sm&&hypot(this.sm.x-q.x,this.sm.z+q.s)<3.4){q.st=2.4;q.ch=0;continue}
  const aw=q.ch>0;
  if(P.spin>0&&!far&&d<1.9&&P.y<1.2&&castR(q.bx,q.x,-q.s,(P.x-q.x)/(d||1),(P.z+q.s)/(d||1),d,1)>=d-.1){sfx.foe();burst(q.x,1.2,-q.s,['#ffd76b','#fff'],14,5);if(aw){q.st=5;q.ch=0;tell('أسقطته، لكنه سينهض. اهرب!',2.4)}else{q.dn=1;SPY.down++;setFace('joy',1);if(q.key)this.gkey();else if(q.cap&&!SPY.got[2])this.take(2);else tell('أسقطته بلا صوت',2)}continue}
  if(!aw&&d<1.5&&G.snk&&(q.key&&!this.key||q.cap&&!SPY.got[2])){const a=Math.atan2(-(P.x-q.x),-(P.z+q.s));if(abs(Math.atan2(sin(a-q.a),cos(a-q.a)))>1.7){if(q.key)this.gkey();else this.take(2)}}
  const k=far?0:this.sees(q);
  if(aw){q.ch-=dt;if(k)q.ch=3.2;const e=this.walk(q,s,P.x,6.9*DF(),dt);this.push(q);top=1;if(e<.95&&P.y<1.3){this.caught();return}if(q.ch<=0){q.al=.5;tell('أضاعوا أثرك',2);q.lk=1.6}continue}
  if(k)q.al+=dt*(.75+2.1*k)*DF();else q.al=max(0,q.al-dt*.32);
  if(loud&&!far&&d<3.6){q.al=max(q.al,min(.62,q.al+dt*1.6));q.lk=1.1}
  if(q.al>=1){this.alarm(q);for(const o of this.g)if(o!==q&&!o.dn&&o.st<=0&&hypot(o.x-q.x,o.s-q.s)<9)o.ch=2.6;continue}
  if(k&&q.al>.3)q.lk=1;top=max(top,q.al);
  if(q.lk>0){q.lk-=dt;const a=Math.atan2(-(P.x-q.x),-(P.z+q.s));if(k||loud)q.a+=Math.atan2(sin(a-q.a),cos(a-q.a))*(1-Math.exp(-3.4*dt));continue}
  if(q.p.length<2){q.a+=Math.atan2(sin(q.a0-q.a),cos(q.a0-q.a))*(1-Math.exp(-2*dt));continue}
  if(q.wt>0){q.wt-=dt;continue}
  const p=q.p[q.n];if(this.walk(q,p[0],p[1],2.3*DF(),dt)<.12){if(q.loop)q.n=(q.n+1)%q.p.length;else{if(q.n+q.d<0||q.n+q.d>=q.p.length)q.d*=-1;q.n+=q.d}q.wt=.9}}
 /* the lamp of the watchtower */
 if(s>84&&s<152){const u=time*.55*DF(),x=sin(u)*6.6,c=109+sin(u*.63+1)*5;this.sx=x;this.ss=c;if(!this.hid&&hypot(x-P.x,c-s)<1.9&&!this.sm&&!(G.snk&&solids.some(b=>b.cov&&b.cov>.9&&abs(b.x-P.x)<b.hx+.7&&abs(b.z-P.z)<b.hz+.7))){this.al+=dt*1.5;if(this.al>=1){this.al=0;const q=this.g.filter(q=>!q.dn&&q.s>95&&q.s<150).sort((a,b)=>hypot(a.x-P.x,a.s-s)-hypot(b.x-P.x,b.s-s))[0];if(q)this.alarm(q)}}else this.al=max(0,this.al-dt*.5);top=max(top,this.al)}
 for(const w of this.w){w.t-=dt;if(w.t<=0&&abs(w.s-s)<.3&&P.y<.36){w.t=3;sfx.cp();tone(1400,1200,.7,'square',.12);tone(1700,1500,.7,'square',.1,.1);tell('لمست السلك! اقفز فوقه في المرة القادمة');const q=this.g[8];if(!q.dn)this.alarm(q);else if(s<178){this.caught('الجرس! أغلقوا القاعة عليك');return}}}
 for(const c of this.sc)if(!SPY.got[c.k]&&hypot(c.x-P.x,c.s-s)<1.35)this.take(c.k);
 /* one minute with the safe */
 if(s>180.5&&!this.vt&&this.ph<1){this.vt=60/DF();sfx.slam();G.shake=.2;tell('قف على رقم الرمز واضرب. الأول، ثم الثاني، ثم الثالث',7);radNow('aqr|من أغلق باب الخزنة؟! اكسروه!','elder|أمامك دقيقة واحدة قبل أن ينكسر الباب!');this.bg=3}
 if(this.vt&&this.ph<1){this.vt-=dt;if(G.mt.l!=='الوقت')meter('الوقت','#ff7a4a');G.mt.v=this.vt/60*100;this.bg-=dt;if(this.bg<=0){this.bg=lerp(1.1,4,this.vt/60);sfx.slam();G.shake=max(G.shake,lerp(.42,.14,this.vt/60));burst(0,2,-178.6,['#8f6540','#ffd76b'],8,5,.14,.6)}if(this.vt<35)this.once('v1',()=>rad('aqr|أسمعك في الداخل أيها الصغير!'));if(this.vt<14)this.once('v2',()=>rad('elder|الباب ينكسر! أسرع!'));if(this.vt<10&&fl(this.vt)!==this.tk){this.tk=fl(this.vt);sfx.tick()}if(this.vt<=0){boomAt(0,1,-179,1.3);this.caught('انكسر الباب! قبض عليك العقرب');return}
  const o=near1(this.pd,1.05);if(o){const k=this.pd.indexOf(o)+1;if(k===SPY.code[this.i][0]){this.i++;sfx.cp();burst(o.x,.4,-o.s,['#7fffb0','#fff'],12,4);if(this.i>2){this.ph=1;sfx.win();sfx.boom();G.shake=.3;meter('الانتباه','#ffb83a');G.mt.v=0;tell('انفتحت الخزنة!',3);radNow('sahm|انفتحت! الدفتر الأسود أمامي.');this.hud()}else tell('طَقّ... الرقم '+ORD[this.i]+': '+SPY.code[this.i][1],6)}else{this.vt-=8;this.i=0;sfx.hurt();G.shake=.2;tell('رقم خاطئ! ضاعت ثماني ثوانٍ. ابدأ من الأول')}}return}
 if(this.ph===1&&hypot(P.x,s-200)<2){this.steal();return}
 G.mt.v=top*100;$('mtb').style.background=top>.99?'#ff3b2f':top>.45?'#ff8a3a':'#ffb83a';
 this.beat-=dt;if(top>.12&&this.beat<=0){this.beat=lerp(.95,.34,top);tone(74,46,.16,'sine',.5)}},
gkey(){this.key=1;sfx.cp();buzz(20);tell('معك المفتاح! انفتحت البوابة',3);if(this.g[0].g.k)this.g[0].g.k.visible=false},
steal(){this.ph=2;this.cs=186;this.ci=SCP.indexOf(209);G.snk=false;this.hud();sfx.life();const go=()=>{meter('الحراس خلفك','#ff5a4a');this.cs=-P.z-13;act('الفصل الرابع','الهروب');radNow('elder|النافذة خلف الخزنة! إلى الأسطح!');this.x3=0};film([{d:2.2,p:[2.6,2.5,-203.4],p2:[2,2.2,-202.8],l:[0,1.1,-199.6],x:'سهم: الدفتر الأسود... هنا سرّ أبي.',f:36,on:()=>{this.bk=1;setFace('surprise',2)}},{d:1.5,p:[3,2.4,-186],p2:[2.6,2.2,-185],l:[0,1.3,-179],x:'',f:48,sh:.12,on:()=>{this.bk=0;movers.forEach(m=>{if(m.door&&abs(m.z+178)<1){m.cond=()=>1;m.base-=6;m.y=m.base}});boomAt(0,1.5,-178,1.6);this.cs=179.5;this.x3=1}},{d:2.3,p:[.9,1.5,-183.4],p2:[.6,1.6,-182.6],l:[0,1.75,-179.6],x:'العقرب: ابن ياسر! أغلقوا القصر كله!',f:38,sh:.03,on:()=>{for(let i=0;i<6;i++)tone(i%2?620:880,i%2?600:860,.34,'square',.16,i*.36);buzz([90,60,90,60,90])}}],go)},
/* the roofs: men behind, arrows from above */
flee(dt,s){G.fx=damp(G.fx||0,s<456?10:0,3,dt);if(s>456.8&&P.gr&&this.bh>0||this.bs){this.fight(dt,s);return}obj(this.bh<1?'اقترب من الرجل المقنّع':'اهرب على الأسطح! لا تتوقف');if(this.bh<1){G.wl=-6;G.mt=null;return}
 if(s>214)this.once('r1',()=>rad('aqr|لن تفلت مني! أبوك أيضًا ظنّ أنه سيهرب!','sahm|أبي كان هنا...'));if(s>304)this.once('r2',()=>rad('elder|في آخر السطح حبل. اقفز وتعلّق به!'));if(s>365)this.once('r3',()=>{rad('aqr|ارموا القنابل! أسقطوا الأسطح!');act('','قنابل!')});if(s>421)this.once('r4',()=>rad('elder|بقي سطحان! لا تتوقف!'));
 if(G.zip&&!this.zp){this.zp=1;G.slo=.7;setFace('joy',1.5)}if(!G.zip)this.zp=0;
 for(const[q,x]of[[388,4.6],[405,-4.8],[424,5],[443,3.6],[449,-5.2]])if(s>q)this.once('x'+q,()=>{boomAt(x,0,-q-7,1.5);G.slo=.22});
 if(s>207)G.wl=-6;const g=s-this.cs;let v=(g>15?8.7:g>10?7.2:5.7)*DF();if(s>456)v=0;if(G.zip)v=min(v,5);this.cs+=v*dt;G.mt.l!=='الحراس خلفك'&&meter('الحراس خلفك','#ff5a4a');G.mt.v=clamp(100-(g-1.5)*6,0,100);if(g<1.3){this.caught('أمسكوا بك!');return}
 this.beat-=dt;if(this.beat<=0&&g<9){this.beat=.36;tone(74,46,.16,'sine',.5)}
 this.sir=(this.sir||0)-dt;if(this.sir<=0&&s<330){this.sir=1.6;tone(640,860,.7,'triangle',.05);tone(860,640,.7,'triangle',.05,.75)}
 if(s>232&&s<452&&!G.zip){this.at+=dt;if(this.at>(s>364?1.35:1.6)/DF()){this.at=0;const q=this.ar.find(a=>a.t>1.4),f=s-P.vz*.95,r=RFS.find(r=>f>r[0]+3.2&&f<r[1]-.6);if(q&&r)Object.assign(q,{t:0,b:s>364,x:clamp(P.x+(rnd()-.5)*1.6,r[2]-r[3]+.8,r[2]+r[3]-.8),s:f,y:r[4]})}}
 this.rain(dt,s)},
rain(dt,s){for(const a of this.ar){const o=a.t;a.t+=dt;if(o<.95&&a.t>=.95){if(a.b)boomAt(a.x,a.y,-a.s,.8);else sfx.tick();if(hypot(a.x-P.x,a.s-s)<(a.b?1.25:1)&&abs(P.y-a.y)<1.1){hurt();if(P.dead)return}}}},
/* the Scorpion comes down in front of him */
fight(dt,s){G.wl=-6;let b=this.bs;if(!b){b=this.bs={x:0,s:476,y:16,st:'in',t:0,a:PI,n:0};this.once('lv',()=>{G.lives=max(G.lives,3)});act('المواجهة','العقرب');for(const a of this.ar)a.t=9;radNow('aqr|انتهى الطريق يا ابن ياسر.','sahm|أنت تعرف أبي؟','aqr|أنا من قبض عليه! والآن دورك.')}
 obj(b.st==='daze'?'العقرب دائخ! اضربه الآن!':'قف أمام مدخنة، ثم ابتعد حين يندفع');if(G.mt?.l!=='قوة العقرب')meter('قوة العقرب','#e2483d');G.mt.v=this.bh/3*100;
 P.z=clamp(P.z,-489,-456.9);P.x=clamp(P.x,-5.1,5.1);b.t+=dt;const dx=P.x-b.x,ds=s-b.s,d=hypot(dx,ds),ang=Math.atan2(-dx,ds),rage=3-this.bh;
 if(b.st==='in'){b.y=max(-.4,b.y-dt*26);if(b.y<=-.4&&!b.ld){b.ld=1;sfx.boom();G.shake=.6;G.slo=.3;burst(b.x,0,-b.s,['#d2a67c','#8a5f4a'],24,8,.24,.8)}if(b.t>2.6){b.st='aim';b.t=0}}
 else if(b.st==='aim'){const T_=1.15-rage*.17;if(b.t<T_-.3)b.a+=Math.atan2(sin(ang-b.a),cos(ang-b.a))*(1-Math.exp(-9*dt));if(b.t>T_){b.st='run';b.t=0;b.n++;sfx.slam()}}
 else if(b.st==='run'){const v=(15+rage*2)*DF();b.x-=sin(b.a)*v*dt;b.s+=cos(b.a)*v*dt;if(rnd()<dt*40)burst(b.x,-.2,-b.s,'#e6cfa0',2,3,.2,.5);let hit=0;for(const[q,x]of CHIM)if(abs(b.x-x)<1.4&&abs(b.s-q)<1.4)hit=2;if(abs(b.x)>4.7||b.s<457.2||b.s>489)hit=hit||1;if(d<1.25&&P.y<1.3){hurt();if(P.dead)return}
  if(hit){b.x-=-sin(b.a)*.5;b.s-=cos(b.a)*.5;b.x=clamp(b.x,-4.6,4.6);b.s=clamp(b.s,457.4,488.8);if(hit>1){b.st='daze';b.t=0;sfx.boom();G.shake=.5;burst(b.x,1.4,-b.s,['#8a5f4a','#d2a67c','#ffd76b'],22,7,.22,.8);tell('اصطدم! اضربه الآن!',2.4)}else{b.st='aim';b.t=-.35;sfx.boom();G.shake=.25}}else if(b.t>1.5){b.st='aim';b.t=0}}
 else if(b.st==='daze'){if(P.spin>0&&d<2.6){this.bh--;G.slo=.6;G.shake=.6;sfx.foe();sfx.boom();buzz([60,40,60]);burst(b.x,1.2,-b.s,['#ffd05c','#c8433a','#fff'],28,8,.22,.9);const l=d||1;P.vx=dx/l*13;P.vz=-ds/l*13;P.vy=7;P.gr=false;P.inv=max(P.inv,1);b.st='aim';b.t=-1.3;if(this.bh===2)radNow('aqr|ضربة محظوظة! القنابل!');else if(this.bh===1)radNow('aqr|لا أحد يهزم العقرب!','elder|ضربة واحدة أخيرة!');else{this.fall();return}}else if(b.t>3.6){b.st='aim';b.t=0}}
 if(rage>0&&b.st!=='daze'&&b.st!=='in'){this.at+=dt;if(this.at>2.3/rage+.5){this.at=0;const q=this.ar.find(a=>a.t>1.4);if(q)Object.assign(q,{t:0,b:1,x:clamp(P.x+(rnd()-.5)*2,-4.6,4.6),s:clamp(s-P.vz*.5,458,488),y:-.4})}}
 this.rain(dt,s)},
fall(){const b=this.bs;this.bs=null;for(const a of this.ar)a.t=9;SPY.q=[];SPY.rt=0;G.mt=null;this.fl={x:0,s:489,y:-.4,r:0};P.x=-2.6;P.z=-485.2;P.y=-.4;P.vx=P.vy=P.vz=0;P.face=-.5;Object.assign(SPAWN,{s:488,x:0,y:-.4});film([{d:1.7,p:[1.9,1.5,-484.2],p2:[1.3,1.4,-485],l:[-.2,1,-489],x:'العقرب: مستحيل... ولد يهزمني؟!',f:42,sh:.03},{d:1.9,p:[2.6,4.4,-484.6],p2:[2.2,5,-485.6],l:[0,.4,-489.4],l2:[0,-3.4,-491.6],x:'العقرب: سنلتقي يا ابن ياسر!',f:50,tick:u=>{this.fl.s=489+u*3;this.fl.y=-.4-max(0,u-.3)**2*14;this.fl.r=u*2.2;if(u>.93&&!this.fl.w){this.fl.w=1;sfx.boom();burst(0,-5.4,-491.8,['#dff8ff','#6fd6d0'],30,9,.24,1)}}},{d:1.8,p:[1.8,1.5,-499],p2:[1.2,1.6,-500],l:[0,1.1,-506],x:'من هذا؟',f:42,on:()=>{this.fl=null;tone(110,104,1.6,'triangle',.2)}}],()=>{this.fl=null;show('play');P.inv=1;tell('اقفز إلى السطح الأخير',4)})},
draw(dt){const s=-P.z;if(G.mode==='play')radTick(dt||0);{const t=G.mode==='play'?this.tgt(s):null;this.mk.visible=!!t;if(t){this.mk.position.set(t[0],t[2]+.25+sin(time*4)*.16,-t[1]);this.mk.rotation.y=time*1.6;halo(t[0],t[2]+.6,-t[1],1.5,'#7a5a14')}const e=G.mode!=='play'?0:this.ph>1?(this.bs?.3:clamp(1.1-(s-this.cs)/13,0,1)):clamp((G.mt?.l==='الوقت'?1-this.vt/30:(G.mt?.v||0)/100),0,1);$('spd').style.opacity=(e*(.75+.25*sin(time*9))).toFixed(2)}
 {const b=this.bs,q=this.aq;this.ln.visible=b?.st==='aim'&&b.t>0;this.bst.visible=b?.st==='daze';if(this.pose){q.visible=true;q.position.set(this.pose[0],this.pose[1],-this.pose[2]);q.rotation.set(0,this.pose[3],0)}else if(b){q.visible=true;q.position.set(b.x,b.y+(b.st==='run'?abs(sin(time*18))*.2:0),-b.s);q.rotation.set(b.st==='run'?-.35:0,b.a,b.st==='daze'?sin(time*6)*.2:b.st==='aim'?sin(time*50)*.03:0,'YXZ');if(this.ln.visible){this.ln.position.set(b.x,-.32,-b.s);this.ln.rotation.y=b.a;this.ln.material.opacity=.25+.4*abs(sin(b.t*14))}if(b.st==='daze'){this.bst.position.set(b.x,2.9,-b.s);this.bst.rotation.y=time*4}}else if(this.fl){q.visible=true;q.position.set(this.fl.x,this.fl.y??-.4,-this.fl.s);q.rotation.set(this.fl.r||0,PI,0,'YXZ')}else{q.visible=this.ph<1&&s>60&&s<150;if(q.visible){const z=clamp((this.ss||109),100,118);q.position.set(9.3,5.7,-z);q.rotation.set(0,Math.atan2(-((this.sx||0)-9.3),z-(this.ss||109)+.01),0)}}}if(G.snk&&P.gr&&!P.dead){hero.scale.y*=.82;hero.rotation.x+=0}
 for(const q of this.g){const near_=abs(q.s-s)<48&&this.ph<2;q.g.visible=near_;q.m.visible=near_&&!q.dn&&q.st<=0;q.star.visible=near_&&(q.dn||q.st>0);if(!near_)continue;const dn=q.dn||q.st>0;q.fa=damp(q.fa||0,dn?1:0,9,dt||.016);q.g.position.set(q.x,q.fa*.25+(dn?0:abs(sin((q.run||0)*2.6))*.07),-q.s);q.g.rotation.set(-q.fa*PI/2,q.a,dn?0:sin((q.run||0)*2.6)*.05,'YXZ');q.e.visible=!dn&&(q.al>.28||q.ch>0);q.e.scale.setScalar(q.ch>0?1.35:.5+q.al*.6);
  if(q.star.visible){q.star.position.set(q.x+sin(q.a)*1.5,.75,-q.s+cos(q.a)*1.5);q.star.rotation.y=time*4}
  if(q.m.visible){const a=q.m.geometry.attributes.position,h=G.snk?.72:1.15,R=q.r*(G.snk?.8:1),f=q.ch>0?.9:FOV;a.setXYZ(0,q.x,.07,-q.s);for(let k=0;k<=RAYS;k++){const w=q.a-f+2*f*k/RAYS,dx=-sin(w),dz=-cos(w),t=castR(q.bx,q.x,-q.s,dx,dz,R,h);a.setXYZ(k+1,q.x+dx*t,.07,-q.s+dz*t)}a.needsUpdate=true;q.m.material.color.setHex(q.ch>0?0xff2f22:q.al>.4?0xff8a3a:0xffd86a);q.m.material.opacity=q.ch>0?.55:.36+q.al*.2}}
 for(const c of this.sc){c.m.visible=!SPY.got[c.k];c.m.position.set(c.x,1.15+sin(time*2.4)*.08,-c.s);c.m.rotation.y=time;if(c.m.visible&&abs(c.s-s)<40)halo(c.x,1.15,-c.s,1.8,'#8a6414')}
 for(const w of this.w)w.m.material.color.setHex(w.t>0?0xffffff:0xff5a4a);
 this.sp.visible=s>84&&s<154&&this.ph<1;if(this.sp.visible)this.sp.position.set(this.sx||0,.09,-(this.ss||109));
 this.doc.visible=this.bk||this.ph<2&&abs(s-200)<40;this.doc.position.set(0,1.2+sin(time*2)*.05,-200);this.doc.rotation.y=time*.8;if(this.doc.visible&&this.ph)halo(0,1.2,-200,2.2,'#8a6414');
 this.ru.forEach((m,i)=>{m.visible=this.ph>1&&G.mode!=='win'&&!G.after&&s<458&&!this.bs&&this.bh>0;if(!m.visible)return;const c=this.cs-i*1.5;let y=null;for(const b of solids)if(!b.wall&&!b.door&&abs(b.z+c)<b.hz+.3&&b.y>-20)y=max(y??-99,b.y+b.hy);m.y_=damp(m.y_??0,y??(m.gy??0)+1.7,9,dt||.016);if(y!=null)m.gy=y;const r=RFS.find(r=>c>r[0]-2&&c<r[1]+2);m.x_=damp(m.x_??0,(r?r[2]:P.x*.6)+(i-1)*1.1,4,dt||.016);m.position.set(m.x_,m.y_+abs(sin(time*11+i))*.14,-c);m.rotation.set(-.16,0,sin(time*11+i)*.07)});
 for(const a of this.ar){a.r.visible=a.t<1.05;a.a.visible=a.t<2.4;if(a.a.visible){a.a.visible=!a.b||a.t<.95;a.r.position.set(a.x,a.y+.06,-a.s);a.r.scale.setScalar((a.b?1.25:1)*(1.3-.3*min(1,a.t)));const u=clamp((a.t-.45)/.5,0,1);a.a.position.set(a.x-(1-u)*6,a.y+lerp(16,.1,u),-a.s-(1-u)*3);a.a.rotation.z=(1-u)*-.35-.12}}
 this.man.visible=s>470||G.mode==='cut';for(const m of movers)if(m.door)m.mesh.visible=-m.z>s-1;}};
/* the way in, the first film, and the last page */
FILMS.spy=()=>{const A=(x,y,s,a)=>{MD.pose=[x,y,s,a]};return[
{d:3.4,p:[-8,10,-236],p2:[-3,8.5,-250],l:[0,-1,-290],x:'منظمة الميزان تسرق ماء المدينة، ثم تبيعه لأهلها.',f:54,on:()=>tone(110,104,3,'triangle',.2)},
{d:3,p:[1.3,1.3,-2.6],p2:[.9,1.35,-2.5],l:[-.42,1.05,0],x:'',f:36,on:()=>{card('سهم','أصغر عميل سري في المدينة');setFace('calm',4);dumA()}},
{d:3.4,p:[-7,9,-34],p2:[5,8,-46],l:[0,1,-66],x:'قبل عام دخل أبوه هذا القصر، ولم يخرج منه.',f:52,on:()=>card()},
{d:3.2,p:[1.7,1.2,-91.9],p2:[1.1,1.4,-92.5],l:[.75,1.6,-96],x:'',f:40,sh:.015,on:()=>{A(0,0,96,PI);card('العقرب','قائد حراس القصر. لم يهرب منه أحد');dumA()}},
{d:3.2,p:[1.8,2.3,-197.2],p2:[1.1,2,-198],l:[0,1.1,-200],x:'وفي خزنته دفتر أسود، فيه سرّ اختفاء أبيه.',f:36,on:()=>{MD.pose=null;card();MD.bk=1}},
{d:2.4,p:[-.8,1.2,-2.2],p2:[-.4,1.25,-1.8],l:[0,1.18,0],x:'سهم: الليلة... أدخل أنا.',f:34,on:()=>{MD.bk=0;setFace('anger',3);dumA()}}]};
spyGo=()=>{initAudio();full();G.clear=0;load(SPYI);film(FILMS.spy(),()=>{card();if(MD){MD.pose=null;MD.bk=0}talk(L0().intro,()=>{show('play');tell('اضغط «تسلل» واقترب من الحارس من خلفه',5)})})};
spyWin=()=>{if(!L0().spy)return;const t=fmt(G.time),g=SPY.seen;$('wd').textContent=g?'رآك الحراس '+(g===1?'مرة واحدة':g===2?'مرتين':g<11?g+' مرات':g+' مرة'):'لم يرك أحد';$('wm').textContent='ما عرفناه الليلة: أبو سهم حيّ، والشيخ هو زعيم الميزان. يتبع في المهمة الثانية.';$('bst').textContent='رتبتك: '+(g<1?'الشبح':g<3?'عميل محترف':g<6?'عميل ميداني':'متدرب');$('b2').className=g?'':'on'};
const snkT=()=>{if(L0().spy&&G.mode==='play'&&MD?.ph<2){G.snk=!G.snk;sfx.tick();MD.hud()}};
$('sps').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();snkT()});$('spm').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();MD?.smoke?.()});
addEventListener('keydown',e=>{if(e.repeat||!L0().spy)return;if(e.code==='KeyC')snkT();if(e.code==='KeyV')MD?.smoke?.()});
}
