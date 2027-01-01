const $=s=>document.querySelector(s),KEY='last-shadow-3';
const cv=$('#cv'),C=cv.getContext('2d');
const W=900,H=700,TOP=130;
const NEW=()=>({v:3,name:'',mute:false,done:{},coins:0,own:[],wear:{}});
let S=NEW();
const G={on:false,ents:[],pl:{x:450,y:600,d:2,ph:0,mv:false,carry:null},sj:{x:420,y:560},cam:{x:0,y:0},t:0,lock:false,path:null,joy:null,keys:{},fx:[],room:null,bg:null,dark:0,slots:null};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}try{window.claude?.hot?.snapshot(()=>S)}catch{}};
let ac;function snd(k){if(k==='bad')G.miss++; /* every wrong answer plays this sound, so it also counts mistakes */ if(S.mute)return;try{ac??=new AudioContext();({pop:[660],ok:[523,784],bad:[190,140],win:[523,659,784,1046],step:[150]})[k].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.1;o.type=k==='bad'?'square':'triangle';o.frequency.value=f;g.gain.setValueAtTime(k==='step'?.02:.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.22)})}catch{}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/* collision: entity box is w wide, h deep, feet line at y */
const free=(x,y)=>x>40&&x<W-40&&y>TOP+14&&y<H-24&&!G.ents.some(e=>e.w&&x>e.x-e.w/2-13&&x<e.x+e.w/2+13&&y>e.y-e.h-4&&y<e.y+12)&&!(G.room.block?.(x,y));
const roomy=(x,y)=>free(x-6,y-6)&&free(x+6,y-6)&&free(x-6,y+6)&&free(x+6,y+6); // margin, so a route never grazes an edge
function path(x,y,ent){ // breadth-first search on a 20px grid
 const q=20,nx=W/q,ny=H/q,id=(a,b)=>b*nx+a,s=[G.pl.x/q|0,G.pl.y/q|0],prev=new Int32Array(nx*ny).fill(-2),Q=[s];prev[id(...s)]=-1;let best=s,bd=1e9;
 const cost=(a,b)=>Math.hypot(a*q+10-x,b*q+10-y);
 for(let i=0;i<Q.length;i++){const[a,b]=Q[i],d=cost(a,b);if(d<bd){bd=d;best=[a,b]}for(const[i2,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const m=a+i2,n=b+j;if(m<0||n<0||m>=nx||n>=ny||prev[id(m,n)]!==-2||!roomy(m*q+10,n*q+10))continue;prev[id(m,n)]=id(a,b);Q.push([m,n])}}
 const r=[];let k=id(...best);while(k>=0&&prev[k]!==-1){r.unshift({x:k%nx*q+10,y:(k/nx|0)*q+10});k=prev[k]}G.path=r;G.want=ent||null}
const foot=e=>({x:e.x,y:e.y+(e.w?22:0)});
const usable=()=>{let b=null,m=1e9;for(const e of G.ents){const l=e.act&&(!e.can||e.can());if(!l)continue;const d=dist(G.pl,foot(e));if(d<(e.r||62)&&d<m){m=d;b=e}}return b};
function use(e){if(!e||G.lock)return;G.path=null;G.want=null;snd('pop');const p=G.pl,dx=e.x-p.x,dy=e.y-p.y;p.d=Math.abs(dx)>Math.abs(dy)?(dx<0?1:3):dy<0?2:0;e.act(e)}
/* talk: lines = [[who,text],...] */
const WHO={sj:['سراج',(c,t)=>lantern(c,38,62,0)],hu:['المديرة هدى',(c)=>person(c,38,92,HUDA)],co:['زميل العمل',(c)=>person(c,38,92,G.co||HUDA)],sh:['الظل',(c)=>shadowMan(c,38,84,0)],me:['',(c)=>person(c,38,92,look())],rb:['الروبوت',(c)=>bot(c,38,86,'#7ee0ff',1)],wi:['الشاهدة',(c)=>person(c,38,92,{skin:'#e8b48c',hair:'#7a4a2a',shirt:'#9b6bff',sh2:'#7a4ad8',pants:INK,long:1})]};
let TQ=[],TD=null;
function talk(lines,done){TQ=[...lines];TD=done||null;G.lock=true;G.path=null;G.joy=null;next()}
function next(){const l=TQ.shift();if(!l){$('#talk').hidden=true;G.lock=false;const f=TD;TD=null;f?.();return}
 const[w,s]=l,T=$('#talk');T.hidden=false;T.querySelector('b').textContent=w==='me'?S.name:WHO[w][0];T.querySelector('p').textContent=s;const c=T.querySelector('canvas').getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,76,76);WHO[w][1](c);snd('pop')}
$('#talk').onclick=next;
const goal=s=>$('#gt').textContent=s;
const boom=(x,y,cols=['#ffd23f','#ff5d8f','#7ee0ff'],n=22)=>{for(let i=0;i<n;i++){const a=i*TAU/n;G.fx.push({x,y:y-30,vx:Math.cos(a)*(90+i*37%90),vy:Math.sin(a)*(90+i*53%90)-60,l:.9,c:cols[i%cols.length]})}};
const float=(s,x,y,c='#7cffb2')=>G.fx.push({x,y:y-70,vx:0,vy:-34,l:1.5,s,c});

const HUDA={skin:'#e8b48c',hair:'#33406b',shirt:'#33406b',sh2:'#262f52',pants:'#2a1650',long:1,glass:1};
const look=()=>{const w=S.wear,o={...HERO};for(const k in w){const i=SHOP.find(x=>x.id===w[k]);if(i)Object.assign(o,i.o)}return o};
function enter(r){
 Object.assign(G,{room:r,ents:[],path:null,want:null,joy:null,fx:[],lock:false,dark:1,lit:false,slots:null,arrow:null,miss:0});Object.assign(G.pl,{x:r.at?.[0]??450,y:r.at?.[1]??620,d:2,carry:null});G.sj={x:G.pl.x-40,y:G.pl.y-30};
 $('#pan').hidden=$('#card').hidden=$('#talk').hidden=true;TQ=[];TD=null;
 const b=document.createElement('canvas');b.width=W*2;b.height=H*2;const c=b.getContext('2d');c.scale(2,2);paint(c,r);G.bg=b;
 $('#skip').hidden=!r.id;$('#who').textContent=r.id?`${rank()}: ${S.name}`:S.name;$('#dots').innerHTML=r.id?FLOORS[r.f].st.map(x=>`<i class="${S.done[x.id]?'on':''}"></i>`).join(''):'';$('#hud').hidden=false;
 r.start(r.s={});$('#slots').hidden=!G.slots;cam(1)}
function paint(c,r){
 const[a,b,wl,wt]=r.col;box(c,0,0,W,H,34,wt);box(c,0,0,W,TOP,[34,34,0,0],wl);
 for(let y=TOP;y<H-18;y+=48)for(let x=18;x<W-18;x+=48){c.fillStyle=((x/48|0)+(y/48|0))%2?a:b;c.fillRect(x,y,Math.min(48,W-18-x),Math.min(48,H-18-y))}
 const g=c.createLinearGradient(0,TOP,0,TOP+34);g.addColorStop(0,'#1c144055');g.addColorStop(1,'#1c144000');c.fillStyle=g;c.fillRect(18,TOP,W-36,34);c.fillStyle='#fff2';c.fillRect(0,TOP-8,W,8);
 for(let x=70;x<W;x+=150){box(c,x,28,74,56,10,'#1c144066');box(c,x+6,34,62,44,6,'#7ee0ff44');poly(c,'#fff3',[x+12,78],[x+32,34],[x+46,34],[x+26,78])}
 r.paint?.(c);if(r.id)tag(c,r.name,W/2,54,INK,'#ffd23f',30)}
function finish(){const r=G.room;if(G.lit)return;G.lit=true;G.arrow=null;snd('win');boom(G.pl.x,G.pl.y);$('#slots').hidden=true;G.lock=true;
 const st=Math.max(1,3-Math.ceil(G.miss/2)),old=S.done[r.id]||0,was=rank(),pay=Math.max(0,st-old)*10;S.done[r.id]=Math.max(st,old);S.coins+=pay;save();
 setTimeout(()=>{if(G.room!==r)return;const nx=after(r),up=rank()!==was;$('#card').hidden=false;
  $('#card>div').innerHTML=`<h2>${r.boss?'أنقذت الشركة يا':'أحسنت يا'} ${esc(S.name)}!</h2><div class="stars">${'★'.repeat(st)}${'☆'.repeat(3-st)}</div>${pay?`<p>مكافأة: ${pay} عملة</p>`:''}${up?`<p class="why"><b>ترقية! منصبك الجديد: ${rank()}</b></p>`:''}<p>${r.fact}</p>${r.clue?`<p class="clue"><b>دليل جديد عن الظل:</b> ${r.clue}</p>`:''}<p id="more" hidden>${r.more}</p><div class="row">${nx?'<button id="nx">المهمة التالية</button>':''}<button class="b2" id="mr">أعرف أكثر</button><button class="b2" id="of">مكتبي</button></div>`;
  $('#mr').onclick=()=>{$('#more').hidden=!$('#more').hidden};if(nx)$('#nx').onclick=()=>enter(nx);$('#of').onclick=()=>enter(HUB);($('#nx')||$('#of')).focus({preventScroll:true})},1000)}
function cam(k){const w=innerWidth,h=innerHeight,s=Math.min(w/500,h/720),vw=w/s,vh=h/s,pt=84/s,pb=130/s,fit=(p,v,m,a,b)=>m+a+b<=v?(m+b-a-v)/2:Math.max(-a,Math.min(m+b-v,p-v/2));const x=fit(G.pl.x,vw,W,10,10),y=fit(G.pl.y-20,vh,H,pt,pb);G.cam.x+=(x-G.cam.x)*k;G.cam.y+=(y-G.cam.y)*k;G.s=s}
function step(dt){
 G.t+=dt;const p=G.pl;let vx=0,vy=0,cap=1e9;
 if(!G.lock&&G.on){const K=G.keys;vx=(K.ArrowRight||K.KeyD?1:0)-(K.ArrowLeft||K.KeyA?1:0);vy=(K.ArrowDown||K.KeyS?1:0)-(K.ArrowUp||K.KeyW?1:0);
  if(vx||vy)G.path=G.want=null;else if(G.joy?.on){vx=G.joy.dx;vy=G.joy.dy}
  else if(G.path?.length){const n=G.path[0],d=dist(p,n);if(d<7)G.path.shift();else{vx=n.x-p.x;vy=n.y-p.y;cap=d}}
  if(G.want&&!G.lock&&(usable()===G.want||!G.path?.length)){const e=G.want;G.want=null;if(dist(p,foot(e))<(e.r||62)+14&&(!e.can||e.can()))use(e)}}
 const m=Math.hypot(vx,vy);p.mv=m>.1;
 if(p.mv){const v=Math.min(215*dt,cap);vx=vx/m*v;vy=vy/m*v;const a=free(p.x+vx,p.y),b=free(p.x,p.y+vy),stuck=!free(p.x,p.y);if(a||stuck)p.x=Math.max(42,Math.min(W-42,p.x+vx));if(b||stuck)p.y=Math.max(TOP+16,Math.min(H-26,p.y+vy));if(!a&&!b)G.path=null;p.d=Math.abs(vx)>Math.abs(vy)*1.05?(vx<0?1:3):vy<0?2:0;const o=p.ph;p.ph+=dt*13;if((o/Math.PI|0)!==(p.ph/Math.PI|0))snd('step')}else p.ph+=dt*8;
 G.sj.x+=(p.x-44-G.sj.x)*dt*4;G.sj.y+=(p.y-34-G.sj.y)*dt*4;
 if(G.on){for(const e of[...G.ents])e.tick?.(e,dt);if(!G.lock)G.room.tick?.(G.room.s,dt)}
 G.dark+=((G.lit?0:.2)-G.dark)*dt*3;G.fx=G.fx.filter(f=>(f.l-=dt)>0);for(const f of G.fx){f.x+=f.vx*dt;f.y+=f.vy*dt;if(!f.s)f.vy+=260*dt}
 const u=G.on&&!G.lock?usable():null,A=$('#act');A.hidden=!u;if(u){const l=typeof u.label==='function'?u.label(u):u.label;if(A.textContent!==l)A.textContent=l}
 cam(Math.min(1,dt*6))}
function draw(){
 const d=Math.min(2,devicePixelRatio||1),w=innerWidth,h=innerHeight;if(cv.width!==(w*d|0)||cv.height!==(h*d|0)){cv.width=w*d|0;cv.height=h*d|0}
 const c=C,s=G.s*d;c.setTransform(1,0,0,1,0,0);c.fillStyle='#1c1440';c.fillRect(0,0,cv.width,cv.height);if(!G.bg)return;c.setTransform(s,0,0,s,-G.cam.x*s,-G.cam.y*s);
 c.drawImage(G.bg,0,0,W,H);G.room.under?.(c,G.room.s);
 const p=G.pl,L=[...G.ents.map(e=>[e.z??e.y,()=>e.draw(c,e)]),[p.y,()=>{person(c,p.x,p.y,look(),p.d,p.ph,p.mv);if(G.on)tag(c,S.name,p.x,p.y+17,INK,'#7ee0ff',14);p.carry?.(c,p.x,p.y-84)}],[G.sj.y+20,()=>lantern(c,G.sj.x,G.sj.y,G.t)]];L.sort((a,b)=>a[0]-b[0]);for(const l of L)l[1]();
 if(G.dark>.01){const X=p.x,Y=p.y-30,g=c.createRadialGradient(X,Y,120,X,Y,520);g.addColorStop(0,'rgba(28,20,64,0)');g.addColorStop(1,`rgba(28,20,64,${Math.min(.95,G.dark*1.6)})`);c.fillStyle=g;c.fillRect(-20,-20,W+40,H+40)}
 G.room.over?.(c,G.room.s);
 for(const f of G.fx){c.globalAlpha=Math.min(1,f.l*2);f.s?tag(c,f.s,f.x,f.y,INK,f.c,17):dot(c,f.x,f.y,5,f.c)}c.globalAlpha=1;
 const a=G.on&&!G.lock&&(typeof G.arrow==='function'?G.arrow():G.arrow);
 if(a){const vw=w/G.s,vh=h/G.s,ax=a.x,ay=a.y-(a.tall||110)+Math.sin(G.t*6)*6,x0=G.cam.x+34,x1=G.cam.x+vw-34,y0=G.cam.y+110/G.s,y1=G.cam.y+vh-120/G.s,x=Math.max(x0,Math.min(x1,ax)),y=Math.max(y0,Math.min(y1,ay)),off=x!==ax||y!==ay;c.save();c.translate(x,y);if(off)c.rotate(Math.atan2(a.y-40-y,ax-x)-Math.PI/2);poly(c,INK,[-20,-15],[20,-15],[0,20]);poly(c,'#ffd23f',[-13,-11],[13,-11],[0,13]);c.restore()}
 if(G.path?.length&&!G.want){const e=G.path.at(-1);c.strokeStyle='#fff9';c.lineWidth=3;c.beginPath();c.ellipse(e.x,e.y,14,7,0,0,TAU);c.stroke()}
 if(G.joy?.on){c.setTransform(d,0,0,d,0,0);dot(c,G.joy.x,G.joy.y,52,'#fff3');dot(c,G.joy.x+G.joy.dx*40,G.joy.y+G.joy.dy*40,24,'#fffb')}}
let lt=0;function loop(t){const dt=Math.min(.05,(t-lt)/1000);lt=t;if(G.room){for(let i=0;i<(G.fast||1);i++)step(dt);draw()}requestAnimationFrame(loop)}
/* input */
cv.onpointerdown=e=>{if(!G.on||G.lock)return;G.joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,on:false};try{cv.setPointerCapture(e.pointerId)}catch{}};
cv.onpointermove=e=>{const j=G.joy;if(!j||j.id!==e.pointerId)return;const x=e.clientX-j.x,y=e.clientY-j.y,m=Math.hypot(x,y);if(m>14){j.on=true;G.path=G.want=null}if(j.on){const k=Math.min(1,m/40)/(m||1);j.dx=x*k;j.dy=y*k}};
cv.onpointerup=cv.onpointercancel=e=>{const j=G.joy;G.joy=null;if(!j||j.on||G.lock||e.type!=='pointerup')return;const x=e.clientX/G.s+G.cam.x,y=e.clientY/G.s+G.cam.y;const t=G.ents.filter(n=>n.act&&(!n.can||n.can())&&Math.abs(n.x-x)<(n.w||50)/2+14&&y<n.y+20&&y>n.y-(n.tall||90)).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];walkTo(t,x,y)};
function walkTo(e,x,y){if(e){if(usable()===e)return use(e);const f=foot(e);path(f.x,f.y+(e.w?0:16),e)}else path(x,y)}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(/^(Arrow|Space)/.test(e.code)&&!/BUTTON/.test(document.activeElement?.tagName))e.preventDefault();if(e.code==='Space'||e.code==='Enter'||e.code==='KeyE'){if(e.repeat||/BUTTON/.test(document.activeElement?.tagName))return;if(!$('#talk').hidden)return next();if(!$('#pan').hidden||!$('#card').hidden)return;if(!G.lock&&G.on)use(usable())}else G.keys[e.code]=true});
addEventListener('keyup',e=>G.keys[e.code]=false);addEventListener('blur',()=>{G.keys={};G.joy=null});
$('#act').onclick=()=>{use(usable());$('#act').blur()};
$('#mute').onclick=e=>{S.mute=!S.mute;e.target.style.opacity=S.mute?.5:1;e.target.blur();save()};
$('#skip').onclick=e=>{e.target.blur();enter(HUB)};
function play(){G.on=true;$('#start').hidden=true;enter(HUB)}
function boot(o){let l;try{l=JSON.parse(localStorage.getItem(KEY))}catch{}for(const q of[l,o])if(q&&q.v===3)S={...S,...q};
 $('#mute').style.opacity=S.mute?.5:1;const any=Object.keys(S.done).length;
 $('#nm').value=S.name;if(any)$('#sb').textContent='أكمل عملك';
 $('#nm').oninput=()=>$('#ne').textContent='';
 $('#sf').onsubmit=ev=>{ev.preventDefault();const n=$('#nm').value.replace(/\s+/g,' ').trim();if(!n){$('#ne').textContent='اكتب اسمك أولًا';$('#nm').focus();return}S.name=n;$('#nm').blur();save();play()};
 enter(HUB);$('#hud').hidden=true;$('#talk').hidden=true;TQ=[];TD=null;G.lock=false;G.arrow=null;G.pl.d=0;cam(1);requestAnimationFrame(loop)}
