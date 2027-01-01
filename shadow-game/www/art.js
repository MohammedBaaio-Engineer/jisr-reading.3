// All drawing. c = canvas context; (x,y) is where the feet touch the floor.
const TAU=Math.PI*2, INK='#2a1650';
const box=(c,x,y,w,h,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const dot=(c,x,y,r,f,ry=r)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);c.fill()};
const poly=(c,f,...p)=>{c.fillStyle=f;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
const shade=(c,x,y,r)=>dot(c,x,y,r,'#1c144048',r*.38);
function txt(c,s,x,y,size=16,f='#fff',ltr=false){c.font=`700 ${size}px Changa,Tahoma,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.direction=ltr?'ltr':'rtl';c.fillStyle=f;c.fillText(s,x,y)}
function tag(c,s,x,y,bg=INK,f='#fff',size=16,ltr=false){c.font=`700 ${size}px Changa,Tahoma,sans-serif`;const w=c.measureText(s).width+18;box(c,x-w/2,y-size*.85,w,size*1.7,9,bg);txt(c,s,x,y+1,size,f,ltr)}

const HERO={skin:'#d99c6c',hair:'#2b1b2e',shirt:'#2fa8ff',sh2:'#1b7fd0',pants:'#3a2a6b',scarf:'#ffd23f'};
// o: look, d: facing (0 down,1 left,2 up,3 right), ph: walk phase, mv: moving
function person(c,x,y,o,d=0,ph=0,mv=false){
 const s=mv?Math.sin(ph):0,bob=mv?Math.abs(Math.cos(ph))*3:Math.sin(ph*.25)*1,side=d===1?-1:d===3?1:0;
 shade(c,x,y,19);
 box(c,x-10,y-15-Math.max(0,s)*6,9,15,4,o.pants);box(c,x+1,y-15-Math.max(0,-s)*6,9,15,4,o.pants);
 box(c,x-11+side*2,y-5-Math.max(0,s)*6,11,6,3,'#fff');box(c,x+side*2,y-5-Math.max(0,-s)*6,11,6,3,'#fff');
 const t=y-bob;
 if(o.bag&&d!==2)box(c,x-17,t-36,34,24,8,'#a5622a');
 box(c,x-18,t-36+s*4,8,19,4,o.sh2);box(c,x+10,t-36-s*4,8,19,4,o.sh2);dot(c,x-14,t-16+s*4,4.5,o.skin);dot(c,x+14,t-16-s*4,4.5,o.skin);
 box(c,x-13,t-39,26,28,9,o.shirt);box(c,x+4,t-39,9,28,[0,9,9,0],o.sh2);
 if(o.bag){if(d===2)box(c,x-12,t-37,24,25,8,'#a5622a');else{box(c,x-10,t-38,4,22,2,'#a5622a');box(c,x+6,t-38,4,22,2,'#a5622a')}}
 if(o.long&&d!==2){box(c,x-20,t-66,40,34,14,o.hair)}
 dot(c,x,t-54,19,o.skin,18);
 if(d===2)dot(c,x,t-56,20,o.hair,20);
 else{c.save();c.beginPath();c.rect(x-24,t-82,48,22);c.clip();dot(c,x-side*3,t-56,21,o.hair,20);c.restore();
  poly(c,o.hair,[x-20,t-61],[x-12,t-61],[x-19,t-48]);poly(c,o.hair,[x+20,t-61],[x+12,t-61],[x+19,t-48]);
  const e=side*6;for(const k of[-7,7]){dot(c,x+k+e,t-51,3.2,INK,4.4);dot(c,x+k+e+1,t-53,1.2,'#fff')}
  dot(c,x-11+e,t-45,3,'#ff8a8a66');dot(c,x+11+e,t-45,3,'#ff8a8a66');
  c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(x+e,t-46,4,.3,Math.PI-.3);c.stroke();
  if(o.glass){c.lineWidth=2.5;for(const k of[-7,7]){c.beginPath();c.arc(x+k+e,t-51,6.5,0,TAU);c.stroke()}}}
 if(o.long&&d===2)box(c,x-18,t-64,36,34,14,o.hair);
 if(o.hat){box(c,x-20,t-80,40,18,[14,14,3,3],o.hat);box(c,x-25,t-66,50,7,4,o.hat);box(c,x-25,t-62,50,3,2,'#0003')}
 if(o.scarf){box(c,x-14,t-40,28,8,4,o.scarf);const w=Math.sin(ph*.7)*3;poly(c,o.scarf,[x-side*8+4,t-36],[x-side*22+8+w,t-28+w],[x-side*18+2,t-20+w])}
}
function lantern(c,x,y,t,mood=0){ // floating friend
 const b=Math.sin(t*3)*5;y+=b;const g=c.createRadialGradient(x,y-20,4,x,y-20,60);g.addColorStop(0,'#ffe98a90');g.addColorStop(1,'#ffe98a00');c.fillStyle=g;c.fillRect(x-60,y-80,120,120);
 c.strokeStyle='#c98a12';c.lineWidth=3;c.beginPath();c.arc(x,y-38,7,Math.PI,0);c.stroke();
 box(c,x-13,y-40,26,7,3,'#e0a021');box(c,x-15,y-34,30,28,9,'#fff3b0');box(c,x-15,y-34,10,28,9,'#fff');box(c,x-12,y-7,24,6,3,'#e0a021');
 dot(c,x-5,y-22,2.6,INK,3.6);dot(c,x+6,y-22,2.6,INK,3.6);c.strokeStyle=INK;c.lineWidth=2;c.beginPath();mood?c.arc(x,y-11,3,Math.PI,0):c.arc(x,y-16,4,.2,Math.PI-.2);c.stroke()}
function shadowMan(c,x,y,t){
 shade(c,x,y,24);const w=k=>Math.sin(t*6+k)*4;
 c.fillStyle='#2b1a4d';c.beginPath();c.moveTo(x-24,y-6);c.bezierCurveTo(x-30,y-90,x+30,y-90,x+24,y-6);c.lineTo(x+14,y+w(0));c.lineTo(x+4,y-8);c.lineTo(x-6,y+w(2));c.lineTo(x-14,y-8);c.closePath();c.fill();
 c.fillStyle='#3e2870';c.beginPath();c.moveTo(x-18,y-20);c.bezierCurveTo(x-24,y-84,x+2,y-84,x-2,y-20);c.closePath();c.fill();
 poly(c,'#ff3d6e',[x-13,y-52],[x-3,y-47],[x-12,y-43]);poly(c,'#ff3d6e',[x+13,y-52],[x+3,y-47],[x+12,y-43]);
 c.strokeStyle='#ff3d6e';c.lineWidth=2.5;c.beginPath();c.moveTo(x-8,y-34);c.quadraticCurveTo(x,y-28,x+8,y-34);c.stroke()}
function bot(c,x,y,col='#7ee0ff',t=0,lit=true,a=null){
 shade(c,x,y,21);box(c,x-16,y-10,12,10,4,INK);box(c,x+4,y-10,12,10,4,INK);box(c,x-19,y-38,38,31,9,col);box(c,x+6,y-38,13,31,[0,9,9,0],'#0002');
 box(c,x-22,y-68,44,33,12,'#fff');box(c,x-17,y-63,34,22,8,INK);const e=a===1?-5:a===3?5:0;if(a!==2){dot(c,x-7+e,y-52,4,lit?'#7cffb2':'#7a6aa8');dot(c,x+7+e,y-52,4,lit?'#7cffb2':'#7a6aa8')}
 box(c,x-2,y-78,4,11,1,INK);dot(c,x,y-80,5,Math.sin(t*5)>0?'#ff5d8f':'#ffd23f')}
function house(c,x,y,roof,num,t){
 shade(c,x,y,62);box(c,x-48,y-74,96,74,6,'#fff1d6');box(c,x+22,y-74,26,74,[0,6,6,0],'#e8cfa4');
 poly(c,roof,[x-60,y-70],[x-34,y-116],[x+34,y-116],[x+60,y-70]);poly(c,'#0002',[x+20,y-116],[x+34,y-116],[x+60,y-70],[x+36,y-70]);
 box(c,x-15,y-46,30,46,[14,14,0,0],'#7a4a2a');dot(c,x+8,y-22,2.5,'#ffd23f');box(c,x-41,y-52,20,20,4,'#9be4ff');box(c,x+21,y-52,20,20,4,'#7ac8ea');tag(c,num,x,y-90,INK,'#ffd23f',18,true)}
function tree(c,x,y){shade(c,x,y,26);box(c,x-6,y-30,12,30,4,'#8a5a34');dot(c,x,y-52,30,'#23a06a',28);dot(c,x-8,y-62,20,'#3cc384',17);dot(c,x+12,y-44,5,'#ff7a5c');dot(c,x-10,y-44,4,'#ff7a5c')}
function kiosk(c,x,y,col,s,t){shade(c,x,y,44);box(c,x-38,y-62,76,62,8,col);box(c,x+14,y-62,24,62,[0,8,8,0],'#0002');for(let i=0;i<5;i++)box(c,x-46+i*18.5,y-88,18.5,28,[0,0,8,8],i%2?'#fff':'#ff5d8f');box(c,x-28,y-50,56,28,6,INK);txt(c,s,x,y-35,15,'#7cffb2')}
function rack(c,x,y,on,t,col='#6f5be0'){shade(c,x,y,34);box(c,x-28,y-94,56,94,8,col);box(c,x+14,y-94,14,94,[0,8,8,0],'#0003');for(let i=0;i<4;i++){box(c,x-21,y-86+i*20,42,14,4,INK);dot(c,x-13,y-79+i*20,3,on?(Math.sin(t*7+i*2)>0?'#7cffb2':'#35b877'):'#6a5a96');dot(c,x-4,y-79+i*20,3,on?'#ffd23f':'#6a5a96')}}
function blob(c,x,y,r,col,t,angry){shade(c,x,y,r);const q=Math.sin(t*8)*r*.08;dot(c,x,y-r*.85+q/2,r,col,r*.85+q);dot(c,x-r*.3,y-r*1.25,r*.25,'#fff7',r*.16);dot(c,x-r*.32,y-r*.9,r*.17,'#fff',r*.22);dot(c,x+r*.32,y-r*.9,r*.17,'#fff',r*.22);dot(c,x-r*.3,y-r*.88,r*.08,INK);dot(c,x+r*.34,y-r*.88,r*.08,INK);
 c.strokeStyle=INK;c.lineWidth=3;c.beginPath();if(angry){c.moveTo(x-r*.5,y-r*1.25);c.lineTo(x-r*.15,y-r*1.1);c.moveTo(x+r*.5,y-r*1.25);c.lineTo(x+r*.15,y-r*1.1)}else c.arc(x,y-r*.55,r*.2,.2,Math.PI-.2);c.stroke()}
function stand(c,x,y,col,s,sub){shade(c,x,y,40);box(c,x-7,y-28,14,28,3,'#5a4a94');box(c,x-46,y-70,92,48,12,INK);box(c,x-42,y-66,84,40,9,col);txt(c,s,x,sub?y-54:y-45,sub?15:18,INK);if(sub)txt(c,sub,x,y-36,17,INK)}
function parcel(c,x,y){box(c,x-15,y-26,30,26,4,'#d99042');box(c,x+5,y-26,10,26,[0,4,4,0],'#b87027');box(c,x-3,y-26,6,26,0,'#fff3b0')}
function cat(c,x,y){poly(c,'#ff9f45',[x-16,y-30],[x-14,y-46],[x-3,y-36]);poly(c,'#ff9f45',[x+16,y-30],[x+14,y-46],[x+3,y-36]);dot(c,x,y-22,18,'#ff9f45',16);dot(c,x-7,y-24,2.6,INK,3.6);dot(c,x+7,y-24,2.6,INK,3.6);dot(c,x,y-18,2.5,'#ff5d8f');c.strokeStyle=INK;c.lineWidth=1.5;c.beginPath();for(const s of[-1,1]){c.moveTo(x+s*9,y-17);c.lineTo(x+s*21,y-20);c.moveTo(x+s*9,y-14);c.lineTo(x+s*21,y-12)}c.stroke()}
function virus(c,x,y,t=0){c.strokeStyle='#4fbf3f';c.lineWidth=4;for(let i=0;i<8;i++){const a=i*TAU/8+t*.6;c.beginPath();c.moveTo(x+Math.cos(a)*12,y-23+Math.sin(a)*12);c.lineTo(x+Math.cos(a)*20,y-23+Math.sin(a)*20);c.stroke();dot(c,x+Math.cos(a)*20,y-23+Math.sin(a)*20,3.4,'#4fbf3f')}dot(c,x,y-23,14,'#7be05a');dot(c,x-5,y-25,2.6,INK);dot(c,x+5,y-25,2.6,INK);c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(x,y-15,4,Math.PI,0);c.stroke()}
