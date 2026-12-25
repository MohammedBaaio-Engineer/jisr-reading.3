# Sahm becomes a boy, and the thread of the story becomes knowledge. Runs last, over the finished game.js
import base64,json,re
s=open('src/game.js',encoding='utf8').read();h=open('src/index.src.html',encoding='utf8').read()
rd=lambda f:open(f,encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:140]);s=s.replace(a,b)
def cut(a,b,new):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]);i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
# ---- the body
cut("const J={},N2=new T.Group();{const F=","/* --- faces --- */",rd('src/boy.js'))
r("const nw=!!save.set.art;N2.visible=nw;for(const f of J.fur)f.visible=HON&&Q>0;OLDR.forEach(o=>o.visible=!nw);if(!nw)return;","N2.visible=true;OLDR.forEach(o=>o.visible=false);capeTick(dt);")
cut("const furUp=()=>{","const dress=()=>",'const furUp=()=>{J.thM.color.set(THB[save.eq.fur]||THB.sand)};\n')

# ---- the first story chapter and its questions
a="for(const L of LV){const t=ST1[L.id];if(!t)continue;";assert s.count(a)==1;i=s.index(a);j=s.index('\n',i);s=s[:j+1]+rd('src/ilm.js')+s[j+1:]
r("Q=[...Array(n)].map((_,i)=>{const q=RDL[(k0+i)%RDL.length];return{q:q[0],a:q[1],o:shuf(A.r,q.slice(1))}})","QI=ILM[A.L.id]?.q,Q=QI?QI.map(q=>({q:q[0],a:q[1],o:shuf(A.r,q.slice(1,4)),w:q[4]})):[...Array(n)].map((_,i)=>{const q=RDL[(k0+i)%RDL.length];return{q:q[0],a:q[1],o:shuf(A.r,q.slice(1))}})")
r("z_rid(A){const s=A.s,n=A.d>.55?2:1,","z_rid(A){const s=A.s,n=ILM[A.L.id]?.q?.length||(A.d>.55?2:1),")
r("const g={q:'',i:0,hides:pd,go(k){this.i=k;this.q=Q[k].q;","const g={q:'',i:0,n,ilm:!!QI,hides:pd,go(k){this.i=k;this.q=Q[k].q;this.o=Q[k].o;")
r("pd.forEach((p,j)=>p.set(Q[k].o[j]))},live(){return n>1","pd.forEach((p,j)=>p.set(QI?String(3-j):Q[k].o[j]))},live(){return n>1")
r("g.said=1;tell(g.q,6);","g.said=1;tell(g.ilm?'قف على حجر الجواب الصحيح ودُر':g.q,6);")
r("if(this.i===n-1)this.win();else{this.hl=0;this.go(this.i+1)}}else this.oops('ضحكت الريح: ليس هذا الجواب')}","const w=Q[this.i].w;if(this.i===n-1){this.win();if(w)tell('أحسنت! '+w,7)}else{this.hl=0;this.go(this.i+1);if(w)tell('أحسنت! '+w,6)}}else this.oops(Q[this.i].w?'فكّر: '+Q[this.i].w:'ليس هذا الجواب',Q[this.i].w?99:2)}")
r("$('pzq').hidden=true;e.hidden=false;","$('pzq').hidden=!g.ilm;if(g.ilm&&G.pzt!==g.q){G.pzt=g.q;$('pzq').className=g.ilm?'ilm':'';$('pzq').innerHTML='<s>سؤال '+(g.i+1)+' من '+g.n+'</s><b>'+g.q+'</b>'+[2,1,0].map(j=>'<span><u style=\"background:'+['#a8432a','#2f7f98','#c9952a'][j]+'\">'+(3-j)+'</u>'+g.o[j]+'</span>').join('')}e.hidden=false;")
r("L.clue?[['clue',L.clue]]","L.clue?[['clue',L.clue],...(L.fa?[['ilm',L.fa]]:[])]")
r("<span>${L.clue}</span></li>`","<span>${L.clue}${L.fa?`<em style=\"display:block;font-style:normal;color:#ffe3a0\">${L.fa}</em>`:''}</span></li>`")
r("'أعد ندى وغيث وسيل إلى النبع قبل اليوم المئة.'","'أعد ندى وغيث وسيل إلى النبع: الحفظ والفهم والعمل.'")
# ---- the opening
r("كان في الوادي نبع يسقي الجميع، بلا ثمن.","كان في الوادي نبع يسقي الجميع، وحوله حلقة علم.")
r("x:'وفي ليلة واحدة، جفّت الآبار كلها.'","x:'ثم هجر الناس حلقة العلم. وفي ليلة واحدة، جفّت الآبار.'")
# ---- the seal is a scale that leans, and its owner has a name
r("q(box,0,.2,.1,0,0,.52,.05,.05,'#ffd05c')","q(box,0,.2,.1,0,.3,.54,.05,.05,'#ffd05c')")
r("q(sph,i*.25,-.04,.1,0,0,.12,.055,.05,'#ffd05c'),q(box,i*.25,.09,.1,","q(sph,i*.25,-.04+i*.075,.1,0,0,.12,.055,.05,'#ffd05c'),q(box,i*.25,.09+i*.075,.1,")
r("M40 18v40M20 28h40M30 60h20","M40 18v40M20 35L60 21M30 60h20")
for a,b in(("لصاحب الميزان","للمطفّف"),("صاحب الميزان","المطفّف"),("رجال الميزان","رجال المطفّف")):s=s.replace(a,b)
assert 'صاحب الميزان' not in s
s=s.replace("ختم الميزان","ختم الميزان المائل").replace("ختم الميزان المائل المائل","ختم الميزان المائل")
# ---- words that belonged to a fox, or that do not suit the new story
for a,b,n in(("التميمة تحميك","الدرع تحميك",1),("خذ هذه التميمة","خذ هذه الدرع",1),("تميمة البداية","درع البداية",1),("ثعلبان يركضان","ولد وابن آوى يركضان",1),("ذكاء ثعلب الصحراء!","ما شاء الله! ذكاء وصبر",1),
 ("حين أكبر ستكون أذناي مثل أذنيك!","حين أكبر سأحمل كتبًا مثل كتبك!",1),("عندك شيء في أذنك... أذنك كبيرة جدًا","عندك رمل على شماغك... وعلى أنفك أيضًا",1),
 ("اسمع اللحن واحفظه","اسمع الأصوات واحفظ ترتيبها",1),("اسمع اللحن، ثم دُر على الألوان بالترتيب","اسمع الأصوات، ثم دُر على الألوان بالترتيب",1)):r(a,b,n)
for a,b in(("أذنا سهم","عباءة سهم"),("وأذناك تحملانك أبعد","وعباءتك تحملك أبعد")):s=s.replace(a,b)
# ---- the wardrobe
r("['cap','قبعة سهم',0,'#84204a'],['none','بلا قبعة',0,'']","['cap','شماغ سهم',0,'#b8383a'],['none','بلا غطاء',0,'']")
r("hat:['القبعات'","hat:['غطاء الرأس'")
r("fur:['المظهر',[['sand','رمل الواحة',0,'#f0ad5e'],['moon','ثعلب القمر',0,'#cfd8ea','s120'],['ember','ثعلب الجمر',0,'#b8472e','n15'],['dawn','ثعلب الفجر',0,'#f29ab8','g60']]]","fur:['الثوب',[['sand','الثوب الأبيض',0,'#f6f0e2'],['moon','ثوب القمر',0,'#8fa6c9','s120'],['ember','ثوب القهوة',0,'#a8795a','n15'],['dawn','ثوب النخيل',0,'#a9c7a4','g60']]]")
V=re.search(r"snap\('sahm_'\+f,N2[^)]*\)",s).group(0);r(V,"snap('sahm_'+f,N2,1.24,2.95)")
# ---- the page
def rh(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:100]);h=h.replace(a,b)
rh("<title>سهم وسارق الماء</title>",'<title>سهم ونبع العلم</title><meta name="claude:search" content="لعبة مغامرات ثلاثية الأبعاد بالعربية. فتى بثوب وشماغ يركض ويقفز في واحة صحراوية، ويجيب عن أسئلة في الآداب، ويتعلم فائدة في نهاية كل مرحلة. A 3D Arabic platformer game for children with quiz gates about Islamic manners.">')
rh("سهم وسارق الماء. مئة يوم قبل أن يجف آخر ماء","سهم ونبع العلم. مئة يوم من العلم والعمل")
i=h.index('<span aria-label="الأرواح"><svg');j=h.index('</svg>',i);h=h[:i]+'<span aria-label="الأرواح"><svg viewBox="0 0 32 32"><path d="M3 29C2 14 6 3 16 3s14 11 13 26l-6-2V15H9v12z" fill="#fbf6ea"/><path d="M3 29l6-2v-3l-6 2zM29 29l-6-2v-3l6 2z" fill="#b8383a"/><path d="M8 14q8-4 16 0v6q0 8-8 8t-8-8z" fill="#c68a5e"/><path d="M5 11q11-5 22 0" stroke="#17110f" stroke-width="3" fill="none"/><circle cx="12.500" cy="19" r="1.700" fill="#17110f"/><circle cx="19.500" cy="19" r="1.700" fill="#17110f"/><path d="M13 23.500q3 2.500 6 0" stroke="#7a3626" stroke-width="1.500" fill="none"/>'+h[j:]
rh('#pz[hidden]{display:none}','#pz[hidden]{display:none}#pzq.ilm{background:#0b3c44ee;border:calc(2px*var(--u)) solid #ffd05c;border-radius:calc(14px*var(--u));padding:calc(8px*var(--u)) calc(12px*var(--u));gap:calc(5px*var(--u))}#pzq.ilm span{display:flex;align-items:center;gap:calc(7px*var(--u));font-weight:700}#pzq.ilm u{flex:none;text-decoration:none;width:calc(22px*var(--u));height:calc(22px*var(--u));border-radius:50%;display:grid;place-items:center;color:#fff;font-size:calc(14px*var(--u));line-height:1}')
# ---- the first screen and the little runner on the map (pictures made by boyart.py)
import os
b64=lambda f:'data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode()
if os.path.exists('map/boyrun.webp'):
    i=s.index('MRUN="')+6;j=s.index('"',i);s=s[:i]+b64('map/boyrun.webp')+s[j:]
    i=s.index('"bg": [0, 0, 1536, 688, "')+len('"bg": [0, 0, 1536, 688, "');j=s.index('"',i);s=s[:i]+b64('src/boytitle_bg.webp')+s[j:]
    i=s.index('const TLAYERS={')+len('const TLAYERS={');j=s.index('"bg": [',i);s=s[:i]+'"boy": [0, 0, 1, 1, "'+b64('src/boytitle.webp')+'"], '+s[j:]
    cut(" const spr=(k,pv,r,dx=0"," const glow_=(a,b,r,c)=>{",rd('src/boytitle.js'))
open('src/game.js','w',encoding='utf8').write(s);open('src/index.src.html','w',encoding='utf8').write(h)
