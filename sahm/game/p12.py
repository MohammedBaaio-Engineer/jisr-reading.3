import re
s=open('src/game.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:140]);s=s.replace(a,b)
# --- where the village lives, now that there are levels after it
r("NL=()=>LV.length-1,","HUBI=()=>LV.findIndex(L=>L.id==='hub'),NL=()=>HUBI(),")
r("nDone=()=>LV.filter(L=>L.id!=='hub'&&has(L.id)).length","nDone=()=>LV.filter(L=>L.id!=='hub'&&!L.sx&&has(L.id)).length")
r("isOpen=i=>i===0||","isOpen=i=>LV[i].sx?!!LV[i].req():i===0||")
r("const goHub=()=>{load(LV.length-1);","const goHub=()=>{load(HUBI());")
i=s.index("const goHub=()=>");s=s[:i]+open('src/dream.js',encoding='utf8').read()+s[i:]
r("[0,1,0,2,1,3,3,2,3,4][L.ch]","([0,1,0,2,1,3,3,2,3,4][L.ch]??3)")
r("const cp=(s,x=0,y=0)=>{","const cp=(s,x=0,y=0)=>{if(LV[G.lv]?.nocp)return;")
# --- stars and badges
r("nb={time:min(o.time||1e9,G.time),jars:max(o.jars||0,br)};save.lv[L0().id]=nb;","S0=STARS(),op0=LV.filter(q=>q.sx&&q.req()).length,nb={...o,time:min(o.time||1e9,G.time),jars:max(o.jars||0,br),p:max(o.p||0,TOTAL?+(br/TOTAL).toFixed(3):1)};if(!G.hit&&!G.deaths)nb.nh=1;if(G.gem)nb.gem=1;save.lv[L0().id]=nb;")
r("$('g2').className=br>=TOTAL?'on':'';","$('g2').className=br>=TOTAL*.7?'on':'';$('b1').className=nb.gem?'on':'';$('b2').className=nb.nh?'on':'';$('b3').className=nb.p>=1?'on':'';{const n=STARS()-S0,u=LV.filter(q=>q.sx&&q.req()).length>op0;$('bst').textContent=u?'انفتح حلم جديد في الخريطة!':L.sx?'':'مجموع نجومك '+STARS()+(n>0?' (+'+n+')':'')}")
r("$('wd').textContent=!L.boss?","$('wd').textContent=L.sx?'حلم اختياري':!L.boss?")
r("$('nx').textContent=LV[G.lv+1].ch===L.ch?'اليوم التالي':'عد إلى الواحة'","$('nx').textContent=L.sx?'الأحلام':LV[G.lv+1].ch===L.ch?'اليوم التالي':'عد إلى الواحة'")
r("$('nx').onclick=()=>{if(LV[G.lv+1].ch===L0().ch)","$('nx').onclick=()=>{if(L0().sx){show('map');drawMap(10)}else if(LV[G.lv+1].ch===L0().ch)")
r("save.mem[L0().id]?'':'همس شيء في هذه المرحلة ولم تجده...'","save.mem[L0().id]||L.sx?'':'همس شيء في هذه المرحلة ولم تجده...'")
r(":[['shade0',L.tease||TEASE[L.mi]]])",":L.sx?[]:[['shade0',L.tease||TEASE[L.mi]]])")
# --- map
r("<i>${i+1}</i><b>${L.name}</b>","<i>${L.sx?i-HUBI():i+1}</i><b>${L.name}</b>")
r("<em>${b?(b.time?fmt(b.time):b.jars+' جرة'):'&nbsp;'}<svg viewBox=\"0 0 12 16\" class=\"${save.mem[L.id]?'on':''}\"><path d=\"M6 0l5 8-5 8-5-8z\"/></svg></em>","<em class=\"tst\">${L.sx&&!o?L.rt:[1,2,3].map(k=>`<svg viewBox=\"0 0 24 24\" class=\"s${STN_(L.id)>=k?' on':''}\"><path d=\"M12 1.500l3.200 7 7.600.9-5.600 5.200 1.500 7.500L12 18.300 5.300 22.100l1.500-7.500L1.200 9.400l7.600-.9z\"/></svg>`).join('')+(b?' '+(b.time?fmt(b.time):b.jars+' جرة')+' ':'')+(b&&b.gem?'<svg viewBox=\"0 0 24 24\" class=\"gm_\"><path d=\"M7 3h10l5 6-10 13L2 9z\"/></svg>':'')+(L.sx?'':`<svg viewBox=\"0 0 24 24\" class=\"mm_${save.mem[L.id]?' on':''}\"><path d=\"M12 1l7 11-7 11-7-11z\"/></svg>`)}</em>")
r("$('ml').textContent=has('o19')?","$('ml').textContent=ch===10?'معك '+STARS()+' نجمة و'+CNT('gem')+' جوهرة':has('o19')?")
r("const ls=LV.map((L,i)=>i).filter(i=>LV[i].ch===ch&&LV[i].id!=='hub'),big=ls.length>5;","const ls=LV.map((L,i)=>i).filter(i=>LV[i].ch===ch&&LV[i].id!=='hub'),big=ls.length>5;$('way').dataset.d=ch===10?1:0;")
# --- things you earn, not buy
r("['night','وشاح الليل',120,'#26356e']]]","['night','وشاح الليل',120,'#26356e'],['rain','وشاح المطر',0,'#7fd6f0','s50'],['dream','وشاح الحلم',0,'#f7f2ff','d3']]]")
r("['drop','قطرات',220,'#6fe0f5']]]","['drop','قطرات',220,'#6fe0f5'],['gemt','بريق الجواهر',0,'#7fffe0','g20']]],\n fur:['المظهر',[['sand','رمل الواحة',0,'#f0ad5e'],['moon','ثعلب القمر',0,'#cfd8ea','s120'],['ember','ثعلب الجمر',0,'#b8472e','n15'],['dawn','ثعلب الفجر',0,'#f29ab8','g60']]]")
r("own=(c,k)=>c!=='perk'&&!SHOP[c][1].find(i=>i[0]===k)[2]||!!save.own[c+k]","EARN=e=>{const n=+e.slice(1),k=e[0];return k==='s'?[STARS(),n,'نجمة']:k==='g'?[CNT('gem'),n,'جوهرة']:k==='n'?[CNT('nh'),n,'مرحلة بلا إصابة']:[LV.filter(L=>L.sx&&has(L.id)).length,n,'أحلام']},own=(c,k)=>{const q=SHOP[c][1].find(i=>i[0]===k);if(q[4]){const[a,b]=EARN(q[4]);return a>=b}return c!=='perk'&&!q[2]||!!save.own[c+k]}")
r("eq:{scarf:'red',hat:'none',trail:'none'}","eq:{scarf:'red',hat:'none',trail:'none',fur:'sand'}")
r("save.set[k]??=SET0[k];","save.set[k]??=SET0[k];save.eq.fur??='sand';")
r("$('items').innerHTML=SHOP[sc][1].map(([k,n,p,c])=>{","$('items').innerHTML=SHOP[sc][1].map(([k,n,p,c,er])=>{const E=er&&EARN(er);")
r(":'البس'):p+' تمرة'}</em>",":'البس'):E?E[0]+' من '+E[1]+' '+E[2]:p+' تمرة'}</em>")
r("if(!own(sc,k)){if(save.wallet<p)","if(!own(sc,k)){const er=SHOP[sc][1].find(i=>i[0]===k)[4];if(er){const E=EARN(er);sfx.hurt();$('shm').textContent='تفتحه حين تجمع '+E[1]+' '+E[2];return}if(save.wallet<p)")
r("const dress=()=>{","""const FURT={sand:null,moon:[[.80,.84,.93],[.34,.38,.52]],ember:[[.66,.20,.12],[.16,.07,.07]],dawn:[[.95,.56,.68],[.45,.20,.33]]};let furNow='sand';
const furUp=()=>{const k=save.eq.fur||'sand';if(k===furNow)return;furNow=k;const T0=FURT[k],seen=new Set();N2.traverse(o=>{const a=o.geometry?.attributes?.color;if(!a||seen.has(a)||SCF?.a===a)return;seen.add(a);const b=a.b0||=a.array.slice();for(let i=0;i<a.count;i++){const r=b[i*a.itemSize],g=b[i*a.itemSize+1],l=b[i*a.itemSize+2],w=r>g&&g>l&&r-l>.16&&r<.99;if(!T0||!w){a.array[i*a.itemSize]=r;a.array[i*a.itemSize+1]=g;a.array[i*a.itemSize+2]=l;continue}const dk=r<.32,c=T0[dk?1:0],f=dk?1:clamp(r/.87,.6,1.12);c.forEach((v,j)=>a.array[i*a.itemSize+j]=v**2.2*f)}a.needsUpdate=true})};
const dress=()=>{furUp();""")
r("GZ,bx:()=>BX,","GZ,bx:()=>BX,win:()=>win(),STARS,")
open('src/game.js','w',encoding='utf8').write(s)
p='src/index.src.html';h=open(p,encoding='utf8').read()
a='الذكرى</div></div>'
assert h.count(a)==1
B=lambda i,c,d,t:f'<div id="{i}"><svg viewBox="0 0 24 24" fill="{c}"><path d="{d}"/></svg>{t}</div>'
h=h.replace(a,'الذكرى</div>'+B('b1','#7fe6ff','M7 3h10l5 6-10 13L2 9z','جوهرة سرية')+B('b2','#7fe3a0','M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z','بلا إصابة')+B('b3','#e8965a','M8 1h8l-1 4c4 2 5 6 5 9s-3 9-5 9H9c-2 0-5-6-5-9s1-7 5-9z','كل الجرار')+'</div><p id="bst"></p>')
h=h.replace('</svg>كل الجرار</div><div id="g3">','</svg>70٪ من الجرار</div><div id="g3">')
h=h.replace('</style>\n<div id="cbx"','#s-win .gm{gap:calc(20px*var(--u));font-size:calc(15px*var(--u));text-align:center}#s-win .gm svg{width:calc(32px*var(--u));height:calc(32px*var(--u))}#s-win .gm #g4{margin-inline-start:calc(16px*var(--u))}#s-win p:empty{display:none}#s-win p{margin:0}#s-win h2{font-size:calc(33px*var(--u))}#s-win{gap:calc(7px*var(--u))}#bst{margin:0;color:#bfe3df;font-size:calc(15px*var(--u))}.day em.tst{line-height:1}.day em.tst svg{fill:#0a3d45;stroke:#ffd05c;stroke-width:1.6;width:calc(13px*var(--u));height:calc(13px*var(--u));margin:0 1px}.day em.tst svg.on{fill:#ffd05c}.day em.tst svg.gm_{fill:#7fe6ff;stroke:#7fe6ff}.day em.tst svg.mm_{stroke:#b48cff}.day em.tst svg.mm_.on{fill:#b48cff}\n</style>\n<div id="cbx"',1)
assert '.day em.tst' in h
open(p,'w',encoding='utf8').write(h)
