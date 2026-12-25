/* ================= the first screen is alive: Sahm runs in from the dunes, stops, and waits for you ================= */
const TITLE=(()=>{const LY=TLAYERS,cv=$('tcv'),x=cv.getContext('2d'),W0=1536,H0=688,PX=600,PY=660,pc=document.createElement('canvas'),px=pc.getContext('2d'),sc=document.createElement('canvas'),sx=sc.getContext('2d');cv.width=W0;cv.height=H0;pc.width=PX;pc.height=PY;sc.width=PX/3;sc.height=PY/3;
 const IM={};let left=0,on=false,t=0,last=0,RUN=3.5,birds=[],dr=[],du=[],stepK=-1,skid=0,gust=0,bl=2,tw=[0,0],ready=false;
 for(const k in LY){left++;const i=new Image();i.onload=()=>{IM[k]=i;if(!--left){ready=true}};i.src=LY[k][4]}
 const F=[637.5,574],HA=[630,492],HB=[565,494],ox=F[0]-330,oy=F[1]-630,D=PI/180;
 const spr=(k,pv,r,dx=0,dy=0,kx=1,ky=1)=>{const L=LY[k];px.save();px.translate(pv[0]-ox+dx,pv[1]-oy+dy);px.rotate(r*D);px.scale(kx,ky);px.drawImage(IM[k],L[0]-pv[0],L[1]-pv[1]);px.restore()};
 /* one leg: p goes round once per stride. first half on the ground, second half in the air */
 const leg=(h,p,k)=>{if(k<=0){spr('legA',HA,h===HA?0:5,h[0]-HA[0],h[1]-HA[1]);return}p-=fl(p);if(p<.5){const u=p*2;spr('legA',HA,lerp(-26,27,u)*k,h[0]-HA[0],h[1]-HA[1]-sin(u*PI)*2)}else{const u=(p-.5)*2;spr('legB',HB,lerp(14,-52,smooth(u))*k,h[0]-HB[0]+lerp(-2,8,u),h[1]-HB[1]-sin(u*PI)*12)}};
 const blink=k=>{if(k<=0)return;for(const[a,b,rx,ry,r]of[[593.4,296,22.5,16.5,.08],[665,292.5,13.5,16.5,-.05]]){px.save();px.translate(a-ox,b-oy);px.rotate(r);px.beginPath();px.ellipse(0,0,rx,ry,0,0,2*PI);px.clip();const g=px.createLinearGradient(0,-ry,0,ry);g.addColorStop(0,'#c98a4a');g.addColorStop(1,'#e6b878');px.fillStyle=g;px.fillRect(-rx,-ry-1,rx*2,ry*2*k+1);px.strokeStyle='#3a1f12';px.lineWidth=2.6;px.beginPath();px.ellipse(0,-ry+ry*2*k-3,rx,4,0,0,PI);px.stroke();px.restore()}};
 function sahm(ph,k,q){/* k: how much he is running, q: the settling after the stop */
  const s=sin(ph*2*PI),br=sin(t*2.1),idle=1-k,sl=skid;px.clearRect(0,0,PX,PY);const bob=-abs(sin(ph*2*PI+.6))*9*k+idle*br*.9+sl*9,ln=7*k-15*sl+q*3;
  px.save();const pv=[597-ox,492-oy];
  const body=f=>{px.save();px.translate(pv[0],pv[1]+bob);px.rotate(ln*D);px.scale(1-idle*br*.004,1+idle*br*.008);px.translate(-pv[0],-pv[1]);f();px.restore()};
  const hd=-ln*.62+k*sin(ph*4*PI)*1.6+idle*(sin(t*.8)*1.6+br*.4),ea=-9*k-4*sl*-3+sin(ph*4*PI-.9)*5*k,
   head=f=>{px.save();px.translate(600-ox,372-oy);px.rotate(hd*D);px.translate(-(600-ox),-(372-oy)+idle*br*.6);f();px.restore()};
  body(()=>{head(()=>{spr('earL',[531,257],ea+tw[0]*-9+idle*sin(t*1.3)*1.2);spr('earR',[673,237],ea*.7+tw[1]*8+idle*sin(t*1.1+1)*1.1)});spr('tail',[535,470],s*9*k+idle*sin(t*1.5)*5-sl*16);spr('armB',[651,410],-s*24*k+4*k+sl*-34+idle*br*1.2)});
  const lg=()=>{if(sl>.02){for(const h of[HB,HA])spr('legA',HA,-24*sl+(h===HA?0:5),h[0]-HA[0]+(h===HA?8:-6)*sl,h[1]-HA[1]+sl*6)}else{leg(HB,ph+.5,k);leg(HA,ph,k)}};px.save();px.translate(0,k?bob*.55:0);lg();px.restore();
  body(()=>{const fl_=sin(t*(k?13:2.6))*(k?9:5)+sin(t*4.1)*3;spr('scT',[541,373],fl_-6*k+sl*20,0,0,1+.05*sin(t*5),1+.1*sin(t*(k?17:3.4)));spr('torso',[597,492],0);head(()=>{spr('head',[600,372],0);const b=bl<.16?1-abs(bl-.08)/.08:0;blink(max(b*1.05,sl>.5?.35:0))});spr('armA',[557,400],s*27*k-3*k+sl*26+idle*(br*1.4-4*0))});
  px.restore()}
 const glow_=(a,b,r,c)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c);g.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)};
 const puffT=(a,b,n,s,v)=>{for(let i=0;i<n&&du.length<150;i++)du.push({x:a+(rnd()-.5)*30*s,y:b+(rnd()-.5)*8*s,vx:((rnd()-.5)*90+v)*s,vy:-(10+rnd()*60)*s,r:(5+rnd()*13)*s,l:0,T:.6+rnd()*.8,a:.2+rnd()*.25})};
 let spin=0,z0=0;
 const reset=()=>{t=0;stepK=-1;skid=0;du=[];bl=2.2;last=0;birds=[...Array(4)].map((_,i)=>({x:120+i*260,y:70+i*34+rnd()*20,v:16+rnd()*14,s:.7+rnd()*.7,p:rnd()*6}));dr=[...Array(54)].map(()=>({x:rnd()*W0,y:330+rnd()**1.4*350,v:120+rnd()*200,l:10+rnd()*34,a:.1+rnd()*.3}))};
 function frame(now){if(!on)return;requestAnimationFrame(frame);if(now-last<15)return;const dt=min(.05,last?(now-last)/1000:.016);last=now;if(!ready)return;step(dt)}
 function step(dt){t+=dt;gust=.5+.5*sin(t*.37)*sin(t*.23+1);
  /* he comes from far away: size follows distance */
  const T0=.35,u=clamp((t-T0)/RUN,0,1),z=lerp(6.2,1,1-(1-u)**1.12),k=t<T0?0:u<1?1:0,s=1/z,ph=(t-T0)*2.75,st=t-T0-RUN;skid=st>0?(st<.42?sin(min(1,st/.16)*PI/2)*(1-smooth(clamp((st-.2)/.22,0,1))):0):0;const q=st>.3?Math.exp(-(st-.3)*4.2)*sin((st-.3)*11):0,sl=st>0?(1-Math.exp(-st*9)):0;
  const hz=297,fx=lerp(462,F[0],(s-1/6.2)/(1-1/6.2))-22+sl*22,fy=hz+(F[1]-hz)*s;
  if(k){const n=fl(ph*2);if(n!==stepK){stepK=n;AMB.step(s,(fx/W0-.5)*1.2);puffT(fx-10*s,fy,3+fl(4*s),s,-60)}}else if(st>0&&stepK>=0){stepK=-1;AMB.skid();puffT(fx+20,fy,34,1.15,110)}
  if(st>0&&st<.3)puffT(fx+30,fy,3,1.2,150);
  bl-=dt;if(bl<0)bl=2.2+rnd()*2.6;for(const i of[0,1]){tw[i]=max(0,tw[i]-dt*3.2);if(st>1.4&&rnd()<dt*.35)tw[i]=1}
  const zm=1.045-.045*smooth(clamp(t/(RUN+1.2),0,1));x.setTransform(zm,0,0,zm,(1-zm)*700,(1-zm)*420);x.drawImage(IM.bg,0,0);
  /* palms lean with the wind */
  for(let y=196;y<322;y+=3){const w=(322-y)/126,d=(sin(t*1.7+y*.012)*1.1+gust*1.5)*w*w*2.1;x.drawImage(IM.bg,862,y,146,3.4,862+d,y,146,3.4)}
  /* glints on the pool */
  x.fillStyle='#fffbe0';for(let i=0;i<16;i++){const a=max(0,sin(t*2.2+i*2.4))**6*.75;if(a>.03){x.globalAlpha=a;x.fillRect(836+hash(i,3)*132,360+hash(i,5)*20,5+hash(i,8)*9,1.3)}}x.globalAlpha=1;
  /* birds */
  x.strokeStyle='#6b4a34';x.lineCap='round';for(const b of birds){b.x+=b.v*dt;if(b.x>1080)b.x=-20;const f=sin(t*7+b.p)*5*b.s,g=9*b.s;x.lineWidth=1.5*b.s;x.globalAlpha=.75;x.beginPath();x.moveTo(b.x-g,b.y-f);x.quadraticCurveTo(b.x-g*.4,b.y-f*.2-2,b.x,b.y);x.quadraticCurveTo(b.x+g*.4,b.y-f*.2-2,b.x+g,b.y-f);x.stroke()}x.globalAlpha=1;
  if(t>T0*.5){sahm(ph,k,q);
   /* his shadow is his own shape laid on the sand */
   sx.setTransform(1,0,0,1,0,0);sx.globalCompositeOperation='source-over';sx.clearRect(0,0,sc.width,sc.height);sx.drawImage(pc,0,0,sc.width,sc.height);sx.globalCompositeOperation='source-in';sx.fillStyle='#4a220a';sx.fillRect(0,0,sc.width,sc.height);
   const ap=clamp((t-T0*.5)*3,0,1);x.save();x.globalAlpha=.5*ap;x.translate(fx,fy);x.transform(s,.02*s,-.66*s,-.25*s,0,-15*s);for(const o of[-2,2]){x.globalAlpha=.27*ap;x.drawImage(sc,-330+o,-630,PX,PY)}x.restore();
   {const c=k?max(0,1-abs(sin(ph*2*PI+.6))*1.5):1;x.save();x.translate(fx-28*s,fy+1*s);x.scale(s,s*.17);x.globalAlpha=.55*ap*c;x.drawImage(SHD,-78,-62,156,124);x.restore()}
   x.save();x.globalAlpha=ap;x.translate(fx,fy);x.scale(s,s);x.drawImage(pc,-330,-630);x.restore();
   }
  for(let i=du.length;i--;){const p=du[i];p.l+=dt;if(p.l>p.T){du.splice(i,1);continue}const e=p.l/p.T;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-dt*2.4;p.vy*=1-dt*2;const r=p.r*(1+e*2.2);x.globalAlpha=p.a*(1-e)**1.3;x.drawImage(DST,p.x-r,p.y-r,r*2,r*2)}x.globalAlpha=1;
  /* sand carried low over the dune */
  x.strokeStyle='#fff0cf';for(const p of dr){p.x+=p.v*dt*(.35+gust*1.2);if(p.x>1130){p.x=-40;p.y=330+rnd()**1.4*350}const yy=p.y+sin(p.x*.012+p.l)*5;x.globalAlpha=p.a*(.25+gust)*clamp((1130-p.x)/160,0,1);x.lineWidth=(p.y-300)/300+.5;x.beginPath();x.moveTo(p.x,yy);x.lineTo(p.x-p.l*(.6+gust),yy+1.4);x.stroke()}x.globalAlpha=1;
  x.globalCompositeOperation='lighter';glow_(252,196,300+20*sin(t*.9),`rgba(255,180,100,${.07+.03*sin(t*.7)})`);x.globalCompositeOperation='source-over';
  AMB.set(gust,1);x.setTransform(1,0,0,1,0,0);if(t>RUN+1.1)$('go').classList.add('on')}
 const SHD=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),g=q.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(60,26,8,1)');g.addColorStop(.5,'rgba(60,26,8,.6)');g.addColorStop(1,'rgba(60,26,8,0)');q.fillStyle=g;q.fillRect(0,0,64,64);return c})();
 const DST=(()=>{const c=document.createElement('canvas');c.width=c.height=48;const q=c.getContext('2d'),g=q.createRadialGradient(24,24,2,24,24,24);g.addColorStop(0,'rgba(246,214,158,.95)');g.addColorStop(.55,'rgba(236,196,136,.45)');g.addColorStop(1,'rgba(230,188,128,0)');q.fillStyle=g;q.fillRect(0,0,48,48);return c})();
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 return{start(){reset();if(calm)t=RUN+3;on=true;last=0;requestAnimationFrame(frame);AMB.on(1)},stop(){on=false},again(){if(t>1.2)reset()},step:d=>step(d),ready:()=>ready,get t(){return t},cv,reset,hold(v){on=!v}}})();
