s=open('src/game.js',encoding='utf8').read();h=open('src/index.src.html',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:140]);s=s.replace(a,b)
def rh(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:140]);h=h.replace(a,b)
i=s.index("const face=(k,t='')=>")
s=s[:i]+open('src/story1.js',encoding='utf8').read()+s[i:]
r("for(const q of[3,9])put(s+q,part(lathe,'#cf6f3a',-k*(A.w-.5),0,-s-q,0,0,0,.7));return s+12}","for(const q of L.ob&&i<3?[3]:[3,9])put(s+q,part(lathe,'#cf6f3a',-k*(A.w-.5),0,-s-q,0,0,0,.7));clueObj(A,i,k);return s+12}")
r("part(cyl,'#ffd05c',0,1.9,1.35,0,0,0,.75,.25,.75)]));W.add(this.g)","part(cyl,'#ffd05c',0,1.9,1.35,0,0,0,.75,.25,.75),part(tor,'#4a4d55',0,1.25,.9,.25,0,0,1.25,1.05,1.5),...sealP(0,.75,2.35,1.5)]));W.add(this.g)")
r("[['shade0',L.tease||TEASE[L.mi]]]","L.clue?[['clue',L.clue]]:[['shade0',L.tease||TEASE[L.mi]]]")
r("talk(EO2,()=>show('win'))","talk(EO2,()=>L.id==='o3'&&save.set.art?film(FILMS.miz(),()=>show('win')):show('win'))")
r("function talk(l,end){","function talk(l,end,why){$('tw').hidden=!why;$('tw').innerHTML=why||'';")
r("function play(i){load(i);talk(LV[i].intro,()=>{G.clear=0;const go=()=>{show('play');say('مهمتك: '+LV[i].goal);hintT=5};if(i===0&&save.set.art)film(FILMS.open(),go);else go()})}",
  "function play(i){load(i);const L=LV[i],go=()=>{G.clear=0;show('play');say('مهمتك: '+L.goal);hintT=5},tk=()=>talk(L.intro,go,L.why?`<b>اليوم ${i+1}</b>${L.why}`:'');if(i===0&&save.set.art)film(FILMS.open(),tk);else tk()}")
r("const sh=t[0]==='shade0';","const sh=t[0]==='shade0';$('box').classList.toggle('clue',t[0]==='clue');if(t[0]==='clue')sfx.cp();")
r("if(m==='mem')drawMem();","if(m==='mem')drawMem();if(m==='log')drawLog();if(m==='pause'){const L=L0();$('pw').textContent=L.why?L.why+'. '+L.goal+'.':L.goal||''}")
r("'shop','mem','set','cut'])$('s-'+i)","'shop','mem','log','set','cut'])$('s-'+i)")
r("$('omem').onclick=","for(const i of['olog','plog'])$(i).onclick=()=>{memRet=G.mode;show('log')};$('xlog').onclick=()=>{const m=memRet;memRet='play';show(m)};$('omem').onclick=")
r("G.mem?(L.mi!=null?'القبلي: '+MEM[L.mi]","G.mem?(L.mi!=null?(has('o11')?'القبلي: ':'صوت في الريح: ')+MEM[L.mi]")
r("snap('gran',gr,1.34,2.3);","snap('gran',gr,1.34,2.3);const mz=new T.Group();mz.add(M(MIZP()));snap('mizan',mz,2.2,3.4);")
r("if(['shop','mem','set'].includes(G.mode))","if(G.mode==='log'){$('xlog').onclick();return true}if(['shop','mem','set'].includes(G.mode))")
r('window.SAHM={G,P,','window.SAHM={film,G,P,')
open('src/game.js','w',encoding='utf8').write(s)
rh('<h2>ذكريات القبلي</h2>','<h2>أصوات في الريح</h2>')
rh('id="omem">الذكريات</button>','id="olog">الحكاية</button><button class="b2" id="omem">الذكريات</button>')
rh('<h2>استراحة</h2><div class="row"><button id="res">تابع</button>','<h2>استراحة</h2><p id="pw"></p><div class="row"><button id="res">تابع</button><button class="b2" id="plog">الحكاية</button>')
rh('<button id="skip">تخطَّ</button>','<button id="skip">تخطَّ</button><p id="tw" hidden></p>')
rh('<section class="sc card" id="s-set"','''<section class="sc" id="s-log" hidden><style>
#tw{position:absolute;top:calc(14px*var(--u));right:calc(20px*var(--u));margin:0;max-width:68%;background:#083b43e6;color:#fff6e0;border-radius:calc(14px*var(--u));padding:calc(8px*var(--u)) calc(16px*var(--u));font-size:calc(18px*var(--u));line-height:1.5}#tw b{color:var(--gold);margin-inline-end:calc(10px*var(--u))}#tw[hidden]{display:none}
#box.clue{background:#3a2519f5;box-shadow:inset 0 0 0 2px #c98a3a}#pw{margin:0;max-width:86%;color:#fff6e0}
#s-log{align-items:stretch;justify-content:flex-start;background:#2a1b14f5;padding:calc(12px*var(--u)) calc(30px*var(--u));gap:calc(8px*var(--u))}#s-log .hd{display:flex;justify-content:space-between;align-items:center}#s-log h2{font-size:calc(30px*var(--u));color:#ffd05c;margin:0}
#lgr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(10px*var(--u))}#lgr div{background:#3f2a1e;border-radius:calc(12px*var(--u));padding:calc(8px*var(--u)) calc(12px*var(--u))}#lgr b{display:block;color:#ffb65c;font-size:calc(15px*var(--u))}#lgr p{margin:0;font-size:calc(15.500px*var(--u));line-height:1.5;color:#fff1d6}
#lgl{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;margin:0;padding:0;list-style:none}#lgl li{display:flex;gap:calc(12px*var(--u));align-items:baseline;padding-block:calc(5px*var(--u));border-bottom:1px solid #c98a3a44;font-size:calc(16.500px*var(--u));line-height:1.5;color:#f7e6c8}#lgl li b{flex:none;min-width:calc(26px*var(--u));color:#ffd05c}
</style><div class="hd"><h2>دفتر الحكاية</h2><button class="b2" id="xlog">رجوع</button></div><div id="lgr"><div><b>هدفك الكبير</b><p id="lg1"></p></div><div><b>خطوتك القادمة</b><p id="lg2"></p></div><div><b>من وراء هذا؟</b><p id="lg3"></p></div></div><ol id="lgl"></ol></section>
<section class="sc card" id="s-set"''')
open('src/index.src.html','w',encoding='utf8').write(h)
