import re,base64
s=open('src/game.js',encoding='utf8').read();h=open('src/index.src.html',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:140]);s=s.replace(a,b)
def rh(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:140]);h=h.replace(a,b)
# ---- Sahm after the picture: slim body, long ears, amber eyes, belt, wraps, cap
r("const F='#f0ad5e',F2='#e0954a',C='#fff3de',D='#6b4029',PK='#f5a898';","const F='#e5a75c',F2='#cf8a42',C='#fff1dc',D='#85573a',PK='#ea9c88',LB='#6b3f25',GD='#d6a748',WR='#a08a66';const band=(c,x,y,z,a,b,d,rx=0,rz=0)=>part(new T.TorusGeometry(1,.16,8,26),c,x,y,z,PI/2+rx,rz,0,a,b,d);")
r("hips.add(M([part(S,F,0,.1,.01,0,0,0,.235,.235,.215),part(S,C,0,.1,-.05,0,0,0,.185,.2,.178)]));",
"""hips.add(M([part(S,F,0,.1,.01,0,0,0,.205,.225,.19),part(S,C,0,.12,-.042,0,0,0,.15,.2,.156),
  band(LB,0,.075,.004,.206,.194,.17),part(box,GD,.0,.075,-.212,0,0,0,.092,.082,.022),part(box,LB,0,.075,-.222,0,0,0,.054,.046,.014),part(box,GD,-.012,.075,-.232,0,0,0,.05,.012,.01),
  part(S,'#7c4a2b',.185,.045,-.115,0,-.95,0,.085,.1,.055),part(S,'#5a3320',.193,.085,-.122,0,-.95,.06,.09,.062,.058),part(S,GD,.232,.052,-.152,0,0,0,.013),
  part(S,'#7c4a2b',-.2,.06,-.06,0,1.2,0,.05,.062,.04),part(S,'#5a3320',-.204,.085,-.062,0,1.2,0,.052,.038,.042)]));""")
r("part(S,F,0,0,.01,0,0,0,.205,.18,.185),part(S,C,0,-.03,-.05,0,0,0,.155,.165,.152)","part(S,F,0,0,.01,0,0,0,.182,.19,.165),part(S,C,0,-.05,-.046,0,0,0,.132,.18,.136)")
r("sc([part(tr2,'#fff',0,.125,0,PI/2-.08,0,0,.165,.165,.17),part(S,'#fff',.09,.12,.17,0,0,0,.065,.06,.05)],ch);",
"""{const bib=new T.SphereGeometry(1,22,16),p=bib.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),u=clamp((y+1)/1.5,0,1);p.setXYZ(i,x*.205*u**.85,y*.17+(y<0?-.05*(1-u):0),p.getZ(i)*.052+x*x*.075*u-Math.sin((y*5+Math.abs(x)*4))*.006*u)}bib.computeVertexNormals();
  sc([part(tr2,'#fff',0,.128,.004,PI/2-.1,0,0,.158,.158,.2),part(tr2,'#fff',0,.092,-.012,PI/2-.3,0,.05,.172,.168,.13),part(bib,'#fff',0,-.0,-.176,.2,0,0),part(S,'#fff',.1,.118,.14,0,0,0,.055,.05,.045)],ch)}""")
r("g.position.set(i?0:.07+k*.06,i?-.095:.11,i?0:.185);p.add(g);sc([part(box,'#fff',0,-.05,0,0,0,0,.088+i*.008,.112,.022)],g)","g.position.set(i?0:.1+k*.05,i?-.082:.11,i?0:.165);p.add(g);sc([part(box,'#fff',0,-.043,0,0,0,0,[.05,.082,.105,.1,.05][i],.098,.018)],g)")
r("part(S,F,0,.27,.015,0,0,0,.365,.315,.325),part(S,C,-.155,.165,-.125,0,0,0,.215,.175,.205),part(S,C,.155,.165,-.125,0,0,0,.215,.175,.205),part(S,C,0,.16,-.235,0,0,0,.135,.1,.15),part(S,F,0,.27,-.25,-.25,0,0,.06,.085,.1),",
"part(S,F,0,.27,.02,0,0,0,.33,.29,.305),part(S,C,-.15,.165,-.1,0,.25,0,.2,.15,.2),part(S,C,.15,.165,-.1,0,-.25,0,.2,.15,.2),part(S,C,0,.155,-.27,0,0,0,.118,.085,.165),part(S,F,0,.245,-.27,-.32,0,0,.058,.062,.13),...[-1,1].flatMap(k=>[part(cone,C,k*.3,.1,-.02,.2,0,k*-2.2,.1,.13,.09),part(cone,F,k*.31,.18,.05,.2,0,k*-1.85,.1,.12,.09),...[-.09,.04,.17].map((a,i)=>part(cyl,'#6a5140',k*.2,.142-i*.018,-.33,0,k*.35,PI/2-k*a*1.4,.0032,.2,.0032))]),")
r("part(S,'#2a1812',0,.215,-.385,0,0,0,.05,.037,.036),part(S,'#a08a84',-.014,.232,-.413,0,0,0,.014,.008,.007),","part(S,'#2a1812',0,.197,-.44,0,0,0,.047,.034,.034),part(S,'#a08a84',-.014,.213,-.466,0,0,0,.013,.007,.006),")
r("part(S,'#ffb7a6',-.235,.15,-.27,0,.6,0,.05,.032,.02),part(S,'#ffb7a6',.235,.15,-.27,0,-.6,0,.05,.032,.02)","part(S,C,0,.1,-.24,0,0,0,.09,.05,.1)")
r("e.position.set(k*.145,.315,-.235);e.rotation.set(-.08,-k*.32,0);e.scale.set(.098,.128,.075);hd.add(e);e.add(M([part(S,'#ffffff',0,0,0,0,0,0,1)]));","e.position.set(k*.138,.29,-.235);e.rotation.set(-.06,-k*.34,k*.1);e.scale.set(.09,.1,.07);hd.add(e);e.add(M([part(S,'#ffffff',0,0,0,0,0,0,1),part(S,'#4a2c1c',0,0,.1,0,0,0,1.07,1.08,.95)]));")
r("part(S,'#3d9a5f',-k*.08,-.02,-.47,0,0,0,.68,.7,.58)","part(S,'#5a2f0c',-k*.08,-.02,-.45,0,0,0,.72,.74,.58),part(S,'#dd8f1f',-k*.08,-.03,-.5,0,0,0,.66,.68,.56)")
r("part(S,'#1a100c',-k*.08,-.02,-.72,0,0,0,.46,.5,.37)","part(S,'#1a100c',-k*.08,-.02,-.78,0,0,0,.36,.39,.32)")
r("b.add(M([cap('#a8622f',0,0,0,.019,.12,0,PI/2)]));","b.add(M([part(S,'#7d4a28',k*-.02,0,0,0,0,0,.07,.022,.022),part(S,'#7d4a28',k*.035,.004,.006,0,k*-.3,k*-.2,.055,.015,.018)]));")
r("b.position.set(k*.15,.47,-.27)","b.position.set(k*.135,.4,-.28)")
r("mo.position.set(0,.112,-.362)","mo.position.set(0,.106,-.405)")
r("h.position.set(k*.2,.43,.04);","h.position.set(k*.235,.38,.03);")
r("const o=leaf(.185,.74,F,0,.045,eq)","const o=leaf(.2,.86,F,0,.045,eq)")
r("dk=new T.Color(D);for(let i=0;i<co.count;i++){const u=smooth(clamp((py.getY(i)-.6)/.07,0,1))","dk=new T.Color('#b5793f');for(let i=0;i<co.count;i++){const u=smooth(clamp((py.getY(i)-.62)/.24,0,1))")
r("leaf(.135,.61,PK,-.034,.024,eq),part(cone,C,-k*.05,.12,-.075,-.2,0,k*.2,.04,.22,.02),part(cone,C,k*.03,.1,-.08,-.2,0,-k*.1,.04,.18,.02)","leaf(.146,.72,PK,-.034,.024,eq),...[0,1,2,3].map(i=>part(cone,'#f3d3bb',-k*(.1-i*.012),.16+i*.1,-.066,-.12,0,k*(-.38+i*.09),.03,.24-i*.02,.01))")
r("limb(ch,n,k*.185,.045,0,.12,.1,.066,.06,b=>[part(S,D,0,-b-.02,0,0,0,0,.079,.08,.075),part(S,D,-k*.055,-b-.005,-.04,0,0,0,.032,.04,.032)])",
"limb(ch,n,k*.17,.05,0,.135,.12,.055,.05,b=>[part(S,D,0,-b-.045,-.005,0,0,0,.074,.075,.076),part(S,D,-k*.05,-b-.025,-.045,0,0,0,.03,.038,.032),...[0,1,2].map(i=>part(S,'#74492f',(i-1)*.036,-b-.085,-.045,0,0,0,.022,.028,.026)),band(WR,0,-b+.05,0,.053,.053,.075,.12),band('#8a7452',0,-b+.026,0,.056,.056,.075,-.1),band(WR,0,-b+.004,0,.054,.054,.07,.08),part(cyl,WR,k*.07,-b+.0,.01,.2,0,k*.7,.007,.09,.007),part(cyl,WR,k*.062,-b-.02,.03,-.3,0,k*.3,.007,.1,.007)])")
r("limb(hips,n,k*.125,-.02,.01,.15,.13,.098,.078,b=>[part(S,D,0,-b-.045,-.05,0,0,0,.098,.06,.145),part(S,C,0,-b-.005,-.0,0,0,0,.082,.05,.085)])",
"limb(hips,n,k*.108,-.02,.01,.18,.165,.084,.068,b=>[part(S,D,0,-b-.045,-.045,0,0,0,.086,.056,.135),...[-1,0,1].map(i=>part(S,'#74492f',i*.045,-b-.052,-.155,0,0,0,.03,.036,.036))])")
r("part(cone,F2,0,.62,-.06,-.5,0,0,.05,.2,.05),part(cone,F2,-.05,.6,-.04,-.45,0,.35,.04,.15,.04),part(cone,F2,.05,.6,-.04,-.45,0,-.35,.04,.15,.04),","")
r("J.eye=[];for(const k of[-1,1]){","J.tuft=M([part(cone,F2,0,.6,-.06,-.5,0,0,.05,.2,.05),part(cone,F2,-.05,.58,-.04,-.45,0,.35,.04,.15,.04),part(cone,F2,.05,.58,-.04,-.45,0,-.35,.04,.15,.04)]);hd.add(J.tuft);J.eye=[];for(const k of[-1,1]){")
r("const dress=()=>{furUp();","const dress=()=>{furUp();J.tuft.visible=save.eq.hat==='none';")
r("b.position.y=.475+fc[2]","b.position.y=.402+fc[2]*.7")
r("J.hips.position.y+=(hy-J.hips.position.y)*k","J.hips.position.y+=(hy+.065-J.hips.position.y)*k")
r("cc=new T.Color(C);for(let i=0;i<co.count;i++){const a=Math.atan2(pz.getY(i),pz.getX(i)),u=smooth(clamp((pz.getZ(i)-.53-sin(a*5)*.022)/.04,0,1))","cc=new T.Color('#5d4030');for(let i=0;i<co.count;i++){const a=Math.atan2(pz.getY(i),pz.getX(i)),u=smooth(clamp((pz.getZ(i)-.47-sin(a*7)*.03)/.2,0,1))")
r("const FX={calm:[.1,0,0,0,1,.7,0,0]","const FX={calm:[.13,.04,-.004,.3,1,.8,0,0]")
r("snap('sahm_'+f,N2,1.3,3.75)","snap('sahm_'+f,N2,1.42,3.95)")
# ---- the cap
r("const HATS={shash:","const HATS={cap:(()=>{const d=new T.SphereGeometry(1,26,12,0,2*PI,0,PI/2),v=new T.SphereGeometry(1,24,10),p=v.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setXYZ(i,x*.265,p.getY(i)*.02-x*x*.055,z*(z<0?.27:.1))}v.computeVertexNormals();const c='#84204a',c2='#651536',st='#d9b25a';return M([part(d,c,0,.385,-.035,-.06,0,0,.312,.27,.318),part(new T.TorusGeometry(1,.05,8,28),c2,0,.39,-.035,PI/2-.06,0,0,.306,.312,.4),part(v,c2,0,.375,-.27,.1,0,0),part(sph,c2,0,.655,-.05,0,0,0,.03,.018,.03),...Array.from({length:13},(_,i)=>{const a=-PI*.92+i*PI*.84/12;return part(box,st,cos(a)*.318,.412,-.035+sin(a)*.324,0,PI/2-a,0,.034,.007,.006)}),...Array.from({length:7},(_,i)=>{const a=.22+i*.19;return part(box,st,0,.385+sin(a)*.273,-.035-cos(a)*.321,a-PI/2,0,0,.007,.007,.03)}),...[-1,1].flatMap(k=>Array.from({length:6},(_,i)=>{const a=.3+i*.2,b=k*.95;return part(box,st,sin(b)*cos(a)*.317,.385+sin(a)*.273,-.035-cos(b)*cos(a)*.321,a-PI/2,-b,0,.006,.006,.028)}))])})(),shash:")
r("const HAT2={};for(const k in HATS){const c=HATS[k].clone();c.position.set(0,.045,.03);c.scale.set(1.02,1,1.02);","const HAT2={};for(const k in HATS){const c=HATS[k].clone();if(k==='cap'){c.position.set(0,.085,.04);c.scale.set(.955,.94,.955)}else{c.position.set(0,-.005,.03);c.scale.set(.94,1,.94)}")
r("hat:['القبعات',[['none','بلا قبعة',0,''],","hat:['القبعات',[['cap','قبعة سهم',0,'#84204a'],['none','بلا قبعة',0,''],")
r("['red','وشاح الجدة',0,'#d23b34']","['red','وشاح الجدة',0,'#7a2874']")
r("['violet','وشاح السوق',90,'#8a4fc8']","['violet','وشاح السوق',90,'#d23b34']")
r("eq:{scarf:'red',hat:'none',","eq:{scarf:'red',hat:'cap',")
r("save.eq.fur??='sand';","save.eq.fur??='sand';if(!save.r7){save.r7=1;if(!save.eq.hat||save.eq.hat==='none')save.eq.hat='cap'}")
for a in("'#d22f2f'",):
    assert s.count(a)>3;s=s.replace(a,"'#7a2874'")
r("رجل بوشاح أحمر","رجل بوشاح بنفسجي",2);r("وشاح أحمر... مثل وشاحي.","وشاح بنفسجي... مثل وشاحي.");r("خيط أحمر من وشاح سهم","خيط بنفسجي من وشاح سهم")
open('src/game.js','w',encoding='utf8').write(s)
r('window.SAHM={talk,','window.SAHM={reviewHero,setFace,talk,')
open('src/game.js','w',encoding='utf8').write(s)
# ---- the picture as the first screen
T='data:image/webp;base64,'+base64.b64encode(open('src/title.webp','rb').read()).decode()
rh('<section class="sc" id="s-title"><h1>سهم<br>وسارق الماء</h1><p>مئة يوم قبل أن يجف آخر ماء</p><button id="go">ابدأ</button></section>',
'<section class="sc" id="s-title"><style>#s-title{padding:0!important;background:#2a2119;overflow:hidden;container-type:size}#ta{position:absolute;right:0;top:50%;width:max(100cqw,223.26cqh);aspect-ratio:1536/688;transform:translateY(-50%);background:url('+T+') center/100% 100%}#go{position:absolute;left:71.5%;top:66.6%;width:18.7%;height:15.7%;padding:0;margin:0;font-size:0;border-radius:3cqw;background:radial-gradient(closest-side,#fff6,#fff0);box-shadow:none;animation:gop 1.8s ease-in-out infinite}#go:active{background:#0005;transform:scale(.97)}@keyframes gop{0%,100%{opacity:0}50%{opacity:.75}}@media(prefers-reduced-motion:reduce){#go{animation:none;opacity:0}}</style><div id="ta" role="img" aria-label="سهم وسارق الماء. مئة يوم قبل أن يجف آخر ماء"><button id="go" aria-label="ابدأ">ابدأ</button></div></section>')
open('src/index.src.html','w',encoding='utf8').write(h)
