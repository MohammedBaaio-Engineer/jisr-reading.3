// Reusable mission mechanics. Each takes content and returns a room.
const ar=s=>/[\u0600-\u06ff]/.test(s);
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function lines(c,s,max,size){c.font=`700 ${size}px Changa,Tahoma,sans-serif`;const o=[];let l='';for(const w of s.split(' ')){const t=l?l+' '+w:w;if(l&&c.measureText(t).width>max){o.push(l);l=w}else l=t}o.push(l);return o}
// text card whose bottom edge is y
function card(c,s,x,y,bg='#fff',f=INK,max=190,size=17){const L=lines(c,s,max,size),h=L.length*size*1.45+12,w=Math.max(...L.map(l=>c.measureText(l).width))+24;box(c,x-w/2-3,y-h-3,w+6,h+6,12,INK);box(c,x-w/2,y-h,w,h,10,bg);L.forEach((l,i)=>txt(c,l,x,y-h+6+size*1.45*(i+.5),size,f,!ar(s)));return h}
function plant(c,x,y){shade(c,x,y,20);for(const[a,b]of[[-14,-52],[14,-54],[0,-66],[-20,-36],[20,-38]]){c.strokeStyle='#1f9a63';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(x,y-20);c.quadraticCurveTo(x+a*.4,y+b,x+a,y+b);c.stroke()}box(c,x-14,y-26,28,26,5,'#e8703a');box(c,x-16,y-28,32,8,3,'#ff9a5c')}
function desk(c,x,y,on,t){shade(c,x,y,54);box(c,x-50,y-34,100,12,5,'#c98a4a');box(c,x-46,y-24,92,24,4,'#a86c34');box(c,x-20,y-76,40,32,5,INK);box(c,x-16,y-72,32,24,3,on?'#7cffb2':Math.sin(t*6)>0?'#ff5d6e':'#b83a52');box(c,x-4,y-45,8,9,0,INK);box(c,x+27,y-42,10,10,2,'#fff')}
function bin(c,x,y,col,s){shade(c,x,y,58);box(c,x-52,y-52,104,52,10,col);box(c,x-52,y-52,104,14,[10,10,0,0],'#0003');box(c,x-44,y-47,88,7,3,INK);card(c,s,x,y-60,'#fff',INK,125,18)}
const decor=f=>{const e=(x,y,w,d)=>add({x,y,w,h:20,draw:c=>d(c,x,y)});e(70,230,20,plant);e(830,230,20,plant);if([0,1,4].includes(f)){e(150,210,60,(c,x,y)=>rack(c,x,y,1,T()));e(750,210,60,(c,x,y)=>rack(c,x,y,1,T(),'#2fa8ff'))}else{e(160,210,90,(c,x,y)=>desk(c,x,y,1,T()));e(740,210,90,(c,x,y)=>desk(c,x,y,1,T()))}};
const COL=['#ff9f45','#2fa8ff','#ff5d8f','#9b6bff'];
const open1=(q,f)=>talk(q.say,f);

/* carry each item to the right box. bins:[name], items:[text,bin,why] */
const sort=q=>({...q,at:[450,520],start(s){decor(q.f);const n=q.bins.length,xs=n===2?[350,550]:[290,450,610];s.left=q.items.length;
 const it=mix(q.items).map((i,k)=>{const e=add({x:[140,330,570,760][k%4],y:k<4?430:600,draw(c){if(!e.g){shade(c,e.x,e.y,30);card(c,i[0],e.x,e.y,'#fff3b0',INK,160)}},tall:60,label:'خذ البطاقة',can:()=>!e.g&&!s.h,act(){e.g=1;s.h=i;s.w=0;G.pl.carry=(c,x,y)=>card(c,i[0],x,y+8,'#fff3b0',INK,170);goal(q.ask||'إلى أي صندوق تنتمي؟')}});return e});
 const bs=q.bins.map((b,i)=>add({x:xs[i],y:300,w:104,h:36,tall:110,draw:c=>bin(c,xs[i],300,COL[i],b),label:'ضعها في: '+b,can:()=>!!s.h,act(){const h=s.h;if(h[1]===i){snd('ok');boom(xs[i],280);s.h=null;G.pl.carry=null;G.arrow=null;s.left--;if(!s.left)return finish();goal(h[2]+` (بقي ${s.left})`)}else{snd('bad');s.w++;talk([['sj',s.w>1?h[2]:'ليست هنا. فكّر مرة أخرى.']],()=>{if(s.w>1)G.arrow=bs[h[1]]})}}}));
 goal(q.goal);open1(q)}});

/* touch steps in order. steps:[label,explanation] */
const order=q=>({...q,start(s){decor(q.f);s.i=0;s.w=0;const n=q.steps.length,pos=mix([[170,330],[450,300],[730,330],[170,500],[450,470],[730,500]].slice(0,n));
 const es=q.steps.map((p,i)=>{const[x,y]=pos[i],e=add({x,y,w:60,h:16,tall:90,draw(c){const ok=i<s.i;shade(c,x,y,36);box(c,x-26,y-20,52,20,8,ok?'#1d8a55':'#5a4a94');box(c,x-20,y-28,40,14,7,ok?'#7cffb2':'#ff5d8f');card(c,p[0],x,y-36,ok?'#7cffb2':'#fff',INK,190);if(ok){dot(c,x,y-10,0,INK);tag(c,String(i+1),x,y-8,INK,'#ffd23f',18)}},label:'هذه الخطوة التالية',can:()=>i>=s.i,act(){if(i===s.i){s.i++;s.w=0;G.arrow=null;snd('ok');boom(x,y);goal(`${s.i}. ${p[1]}`);if(s.i===n)setTimeout(()=>G.room.s===s&&finish(),1200)}else{snd('bad');s.w++;float('ليس الآن! ما الذي يسبقها؟',x,y-40,'#ff9ab5');if(s.w>1)G.arrow=es[s.i]}}});return e});
 goal(q.goal);open1(q)}});

/* join left to right. pairs:[a,b,why] */
const link=q=>({...q,at:[450,600],start(s){const ys=[260,370,480,590],R=mix(q.pairs.map((_,i)=>i));s.ok=[];s.h=null;
 const A=q.pairs.map((p,i)=>add({x:290,y:ys[i],w:80,h:20,i,r:74,tall:80,draw(c){shade(c,290,ys[i],46);box(c,250,ys[i]-20,80,20,6,COL[i]);card(c,p[0],290,ys[i]-24,'#fff',INK,165,16);dot(c,336,ys[i]-10,7,s.ok.includes(i)?'#7cffb2':INK)},label:'خذ الكابل',can:()=>s.h===null&&!s.ok.includes(i),act(){s.h=i;s.w=0;G.pl.carry=(c,x,y)=>{box(c,x-8,y-18,16,20,4,COL[i]);box(c,x-5,y-26,3,9,1,INK);box(c,x+2,y-26,3,9,1,INK)};goal('أوصل الكابل إلى ما يناسب: '+p[0])}}));
 const B=R.map((i,k)=>add({x:610,y:ys[k],w:80,h:20,i,r:74,tall:80,draw(c){shade(c,610,ys[k],46);box(c,570,ys[k]-20,80,20,6,s.ok.includes(i)?COL[i]:'#5a4a94');card(c,q.pairs[i][1],610,ys[k]-24,'#fff',INK,165,16);dot(c,564,ys[k]-10,7,s.ok.includes(i)?'#7cffb2':INK)},label:'أوصل هنا',can:()=>s.h!==null&&!s.ok.includes(i),act(){if(s.h===i){s.ok.push(i);s.h=null;G.pl.carry=null;G.arrow=null;snd('ok');boom(610,ys[k]);if(s.ok.length===q.pairs.length){goal(q.pairs[i][2]);setTimeout(()=>G.room.s===s&&finish(),900)}else goal(q.pairs[i][2])}else{snd('bad');s.w++;float('غير مناسب',610,ys[k]-30,'#ff9ab5');if(s.w>1)G.arrow=B.find(b=>b.i===s.h)}}}));
 s.A=A;s.B=B;goal(q.goal);open1(q)},
 under(c,s){const L=(x1,y1,x2,y2,f)=>{for(const[w,k]of[[11,INK],[6,f]]){c.strokeStyle=k;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.bezierCurveTo((x1+x2)/2,y1+30,(x1+x2)/2,y2+30,x2,y2);c.stroke()}};for(const i of s.ok||[]){const b=s.B.find(z=>z.i===i);L(336,s.A[i].y-10,564,b.y-10,COL[i])}if(s.h!=null)L(336,s.A[s.h].y-10,G.pl.x,G.pl.y-30,COL[s.h])}});

/* visitors or requests come one by one: yes or no. cases:[{t,c?,ok,w,k?}] */
const LOOKS=[['#2fa8ff','#1b7fd0',{bag:1}],['#ffb02e','#d98c12',{hat:'#ff4d5e'}],['#37b98a','#25956c',{glass:1}],['#e86bd0','#c048a8',{long:1}],['#ff7a5c','#d9583c',{hat:'#2f8fff'}],['#9b6bff','#7a4ad8',{long:1,glass:1}]];
const judge=q=>({...q,at:[450,575],paint(c){box(c,390,TOP,120,H-TOP-18,0,'#fff5');for(const x of[300,520])box(c,x,TOP-20,80,90,8,'#5b62c0')},
 start(s){s.i=-1;s.go=0;const y=q.yes||'اسمح',n=q.no||'امنع';for(const x of[90,810])add({x,y:300,w:20,h:10,draw:c=>plant(c,x,300)});
  const v=add({x:450,y:170,draw(c){if(!s.v)return;c.save();c.translate(v.x,v.y);if(s.v.k==='bot')bot(c,0,0,'#ff7a5c',T());else if(s.v.k==='sj')lantern(c,0,-6,T());else{const[a,b,o]=LOOKS[s.i%6];person(c,0,0,P(a,b,o),0,T()*(s.go?13:3),!!s.go);if(s.v.c)box(c,-16,-32,32,24,3,'#fff')}c.restore()}});
  add({x:450,y:212,z:200,draw(c){for(let i=0;i<5;i++)box(c,388+i*26,110,12,88,4,'#ffd23f')}});
  s.next=()=>{s.i++;if(s.i>=q.cases.length){s.v=null;if(q.end)return q.end();return finish()}s.v=q.cases[s.i];v.x=450;v.y=170;s.go=1};
  s.mv=dt=>{if(s.go===1){v.y+=130*dt;if(v.y>300){s.go=0;s.ask=true;goal(`${q.goal} (${s.i+1} من ${q.cases.length})`)}}if(s.go===2){v.y+=(s.yes?200:-200)*dt;if(s.yes)v.x+=190*dt;if(v.y<150||v.y>500){s.go=0;s.next()}}};
  const de=yes=>{s.ask=false;const z=s.v,ok=yes===!!z.ok;s.yes=!!z.ok;if(ok){snd('ok');float('قرار صحيح!',450,300)}else snd('bad');talk([['sj',z.w]],()=>s.go=2)};
  s.no=add({x:310,y:525,w:96,h:16,r:110,draw:c=>stand(c,310,525,'#ff7a8f',n),label:n,can:()=>s.ask,act:()=>de(false)});
  s.ye=add({x:590,y:525,w:96,h:16,r:110,draw:c=>stand(c,590,525,'#7cffb2',y),label:y,can:()=>s.ask,act:()=>de(true)});
  goal(q.goal);talk(q.say,()=>s.next())},
 tick(s,dt){s.mv(dt)},
 over(c,s){if(!s.v||s.go===2)return;const L=lines(c,s.v.t,390,19).map(l=>[l,19]);if(s.v.c){L.push(...lines(c,s.v.c,390,17).map(l=>[l,17,1]))}let q_=0;for(const l of L){c.font=`700 ${l[1]}px Changa,Tahoma,sans-serif`;q_=Math.max(q_,c.measureText(l[0]).width)}q_+=36;const h=L.length*27+14,vw=innerWidth/G.s,x=Math.max(G.cam.x+q_/2+10,Math.min(G.cam.x+vw-q_/2-10,450)),y=326;box(c,x-q_/2-3,y-3,q_+6,h+6,16,INK);poly(c,INK,[438,y],[462,y],[450,y-14]);box(c,x-q_/2,y,q_,h,14,'#fff');L.forEach((l,i)=>txt(c,l[0],x,y+20+i*27,l[1],l[2]?'#7a2fd0':INK,!!l[2]))}});

/* three doors per question. qs:[question,[right,wrong,wrong],why] */
const exam=q=>({...q,at:[450,460],start(s){decor(2);s.q=mix(q.qs);s.total=s.q.length;const xs=[280,450,620];
  const set=()=>{s.cur=s.q.shift();s.op=mix([0,1,2]);goal(s.cur[0])};
  s.d=xs.map((x,k)=>add({x,y:320,w:70,h:20,tall:150,draw(c){shade(c,x,320,44);box(c,x-36,220,72,100,[14,14,0,0],COL[k]);box(c,x-28,228,56,92,[10,10,0,0],'#0003');dot(c,x+18,278,4,'#ffd23f');if(s.cur)card(c,s.cur[1][s.op[k]],x,216,'#fff',INK,138,17)},label:()=>'ادخل: '+(s.cur?.[1][s.op[k]]||''),can:()=>!!s.cur,act(){const ok=s.op[k]===0,cur=s.cur;if(ok){snd('ok');boom(x,300)}else{snd('bad');s.q.push(cur)}talk([['sj',(ok?'صحيح! ':`الصحيح: ${cur[1][0]}. `)+cur[2]]],()=>{G.pl.x=450;G.pl.y=460;if(!s.q.length){s.cur=null;if(q.end)return q.end();return finish()}set()})}}));
  set();const g=s.cur[0];talk(q.say,()=>goal(g))}});

/* colleagues' computers: build the right command. tasks:[{p,tk,a,out,why,h}] */
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const desks=q=>({...q,at:[450,600],start(s){const pos=[[200,330],[700,330],[200,540],[700,540]];s.n=0;for(const x of[70,830])add({x,y:220,w:20,h:10,draw:c=>plant(c,x,220)});
 q.tasks.forEach((t,i)=>{const[x,y]=pos[i],L=LOOKS[(i*2+q.f)%6],o=P(L[0],L[1],L[2]),e=add({x,y,w:100,h:36,r:80,tall:120,draw(c){person(c,x-66,y-6,o,0,T()*3+i);desk(c,x,y,e.ok,T());if(!e.ok){dot(c,x-66,y-104+Math.sin(T()*5)*4,15,'#ffd23f');txt(c,'؟',x-66,y-103+Math.sin(T()*5)*4,20,INK)}else tag(c,'تم',x,y-90,'#1d8a55','#fff',16)},label:'ساعد زميلك',can:()=>!e.ok,act(){G.co=o;talk([['co',t.p]],()=>{G.lock=true;panel(t,()=>{e.ok=true;s.n++;G.lock=false;boom(x,y);goal(`${q.goal} (${s.n} من ${q.tasks.length})`);if(s.n===q.tasks.length)finish()})})}})});
 goal(q.goal);open1(q)}});
function panel(t,done){const B=[];let w=0;const el=$('#pan>div');$('#pan').hidden=false;const tk=mix(t.tk.map((x,i)=>[x,i]));
 el.innerHTML=`<div class="top"><h2>جهاز زميلك</h2><button class="b2" id="px">لاحقًا</button></div><p style="margin:0 0 10px">${esc(t.p)}</p><div class="scr" id="ps"></div><div class="tk"></div><div id="pw" aria-live="polite"></div><div class="row"><button id="pg">نفّذ الأمر</button><button class="b2" id="pc">امسح</button></div>`;
 if(t.rtl)for(const e of[$('#ps'),el.querySelector('.tk')]){e.style.direction='rtl';e.style.textAlign='right'}
 const draw=()=>{$('#ps').textContent='> '+B.map(b=>t.tk[b]).join(t.j??' ')+'▌';el.querySelectorAll('[data-k]').forEach(b=>b.disabled=B.includes(+b.dataset.k))};
 el.querySelector('.tk').innerHTML=tk.map(([x,i])=>`<button data-k="${i}">${esc(x)}</button>`).join('');el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{B.push(+b.dataset.k);snd('pop');draw()});
 $('#pc').onclick=()=>{B.length=0;draw()};$('#px').onclick=()=>{$('#pan').hidden=true;G.lock=false};
 $('#pg').onclick=()=>{const v=B.map(b=>t.tk[b]).join(t.j??' ');if(!v)return;if([].concat(t.a).includes(v)){snd('ok');$('#ps').textContent='> '+v+'\n'+t.out;el.querySelector('.tk').hidden=true;$('#pw').innerHTML=`<div class="why">${t.why}</div>`;el.querySelector('.row').innerHTML='<button id="pd">ممتاز، أكمل</button>';$('#px').hidden=true;$('#pd').onclick=()=>{$('#pan').hidden=true;done()};$('#pd').focus()}
  else{snd('bad');w++;$('#pw').innerHTML=`<div class="why no">${w<3?'لم يعمل الأمر. '+t.h:'الأمر الصحيح: <bdi dir="ltr"><b>'+esc([].concat(t.a)[0])+'</b></bdi>. ركّبه بنفسك.'}</div>`}};draw()}

/* pick up the good items, run from the viruses. items:[text,ok,why] */
const collect=q=>({...q,at:[450,600],start(s){s.n=0;s.inv=0;const good=q.items.filter(i=>i[1]).length,ps=mix([[140,270],[350,290],[560,270],[770,290],[140,430],[760,440],[330,450],[570,460],[160,600],[740,610]]);
 q.items.forEach((i,k)=>{const[x,y]=ps[k],e=add({x,y,tall:60,draw(c){shade(c,x,y,28);card(c,i[0],x,y-6+Math.sin(T()*3+k)*4,'#fff3b0',INK,170)},label:q.verb||'اجمع',act(){if(i[1]){snd('ok');del(e);boom(x,y);s.n++;goal(`${i[2]} (${s.n} من ${good})`);if(s.n===good)finish()}else{snd('bad');del(e);talk([['sj',i[2]]])}}})});
 for(let k=0;k<(q.bugs||2);k++){const v=add({x:[450,120,800,450][k],y:[230,520,520,380][k],h_:k,tick(_,dt){if(G.lock)return;const p=G.pl,d=dist(v,p),sp=(d<260?88:50)*dt;let tx=p.x,ty=p.y;if(d>260){tx=450+Math.sin(T()*.5+k*2)*330;ty=420+Math.cos(T()*.7+k)*180}const m=Math.hypot(tx-v.x,ty-v.y)||1;v.x+=(tx-v.x)/m*sp;v.y+=(ty-v.y)/m*sp;
   if(d<30&&s.inv<=0){s.inv=2.2;snd('bad');float('أمسك بك الفيروس!',p.x,p.y,'#ff9ab5');const a=Math.atan2(v.y-p.y,v.x-p.x);v.x+=Math.cos(a)*190;v.y+=Math.sin(a)*190;v.x=Math.max(70,Math.min(W-70,v.x));v.y=Math.max(180,Math.min(H-60,v.y))}},draw(c){shade(c,v.x,v.y,20);c.save();c.translate(v.x,v.y);c.scale(1.35,1.35);virus(c,0,0,T()*2);c.restore()}})}
 goal(q.goal);open1(q)},tick(s,dt){s.inv-=dt}});

/* robot over water. tiles:[gx,gy] path, n: slots, cmds, loop */
const CMD={F:['تقدّم','#7cffb2'],R:['يمين','#7ee0ff'],L:['يسار','#ffb0d0'],W:['إذا ماء: يمين','#d9b8ff']};
const robot=q=>{const X=g=>272+g*71,Y=g=>190+g*76,D=[[0,1],[-1,0],[0,-1],[1,0]];return{...q,at:[330,630],
 paint(c){box(c,210,150,480,330,24,'#3fb4ea');for(let i=0;i<9;i++)box(c,240+i*97%400,175+i*61%280,40,5,3,'#a8e6ff');for(const[a,b]of q.tiles){box(c,X(a)-31,Y(b)-26,62,62,12,'#b5622a');box(c,X(a)-31,Y(b)-30,62,56,12,'#fff1d6')}},
 block:(x,y)=>x>196&&x<704&&y<496,
 start(s){G.slots=s.p=[];s.i=-1;const on=(x,y)=>q.tiles.findIndex(t=>t[0]===x&&t[1]===y),last=q.tiles.at(-1);
  const show=()=>$('#slots').innerHTML=Array.from({length:q.n},(_,i)=>`<span style="${s.p[i]==='W'?'font-size:11px;line-height:1.1;text-align:center':''}" class="${i===s.i?'now':''}">${s.p[i]?CMD[s.p[i]][0]:''}</span>`).join('');
  const rb=add({draw:c=>{if(rb.fall)return;bot(c,rb.x,rb.y,'#ff5d8f',T(),true,rb.a);if(!s.run){const d=D[rb.a];dot(c,rb.x+d[0]*30,rb.y-10+d[1]*16,6,'#ff5d8f')}},tick(_,dt){rb.x+=(X(rb.gx)-rb.x)*Math.min(1,dt*12);rb.y+=(Y(rb.gy)+10-rb.y)*Math.min(1,dt*12)}});
  const reset=()=>{Object.assign(rb,{x:X(0),y:Y(0)+10,a:3,gx:0,gy:0,fall:false});s.run=false;s.i=-1;show()};reset();
  const fail=m=>{s.run=false;snd('bad');talk([['sj',m]],reset)};
  s.step=()=>{if(!q.loop&&s.k>=s.p.length)return fail('انتهت الأوامر قبل الوصول. ماذا ينقص؟');if(s.k>80)return fail('الروبوت يدور في مكانه. نحتاج أمر «تقدّم».');s.i=s.k%s.p.length;const o=s.p[s.i];s.k++;show();snd('pop');const d=D[rb.a],wet=on(rb.gx+d[0],rb.gy+d[1])<0;
   if(o==='L')rb.a=[3,0,1,2][rb.a];if(o==='R'||o==='W'&&wet)rb.a=[1,2,3,0][rb.a];
   if(o==='F'){rb.gx+=d[0];rb.gy+=d[1];if(wet){s.run=false;G.lock=true;setTimeout(()=>{if(G.room.s!==s)return;rb.fall=true;boom(rb.x,rb.y,['#3fb4ea','#a8e6ff']);fail('سقط في الماء! انظر: في أي اتجاه كان وجهه؟')},450)}else if(rb.gx===last[0]&&rb.gy===last[1]){s.run=false;G.lock=true;setTimeout(()=>{if(G.room.s===s){G.lock=false;finish()}},500)}}};
  const btn=(x,t,col,label,can,act)=>add({x,y:570,w:86,h:14,draw:c=>{if(t.length>8){shade(c,x,570,40);box(c,x-7,542,14,28,3,'#5a4a94');card(c,t,x,546,col,INK,86,16)}else stand(c,x,570,col,t)},label,can,act});
  const f=q.cmds.map((o,i)=>btn(110+i*112,CMD[o][0],CMD[o][1],'أضف: '+CMD[o][0],()=>!s.run,()=>{if(s.p.length>=q.n){float('امتلأت! اضغط «امسح»',G.pl.x,G.pl.y,'#ff9ab5');return}s.p.push(o);show()}));
  const go=btn(620,'شغّل','#ffd23f','شغّل الروبوت',()=>!s.run&&s.p.length>0,()=>{reset();s.run=true;s.k=0;s.tm=.3});btn(740,'امسح','#fff','امسح الأوامر',()=>!s.run&&s.p.length>0,()=>{s.p.length=0;show()});
  add({x:X(last[0]),y:Y(last[1])-2,z:Y(last[1])-20,draw:c=>{const x=X(last[0]),y=Y(last[1])-22+Math.sin(T()*4)*4;dot(c,x,y,18,'#ffd23f55');dot(c,x,y,11,'#ffd23f');dot(c,x-3,y-3,4,'#fff')}});
  goal(q.goal);G.arrow=()=>s.p.length?(s.p.length===q.n&&!s.run?go:null):f[0];open1(q)},
 tick(s,dt){if(s.run&&(s.tm-=dt)<0){s.tm=q.sp||.5;s.step()}}}};
