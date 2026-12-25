s=open('src/game.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]);s=s.replace(a,b)
r("gfx:0,art:1,fps:0}","gfx:0,art:1,fps:0,ctl:0,gj:0,gs:0}")
s=s.replace("اضغط القفز مرة بعد مرة لتسبح","اقفز مرة بعد مرة لتسبح").replace("اضغط القفز مرة ثانية","اقفز مرة ثانية")
r("${o('btn'" if "${o('btn'" in s else "+o('btn','حجم الأزرار'","+o('ctl','التحكم',['إيماءات','أزرار'])+o('btn','حجم الأزرار'")
r("$('stage').style.setProperty('--b',","$('stage').classList.toggle('btns',S.ctl===1);$('stage').style.setProperty('--b',")
assert 'استمر بالضغط على القفز لتهبط ببطء' in s
s=s.replace('استمر بالضغط على القفز لتهبط ببطء','أبقِ إصبعك على الشاشة بعد القفز لتهبط ببطء')
r("stickId=null;$('knob').style.transform=''}}","stickId=null;$('knob').style.transform='';GP_.clear();In.rel=false}else gCue()}")
r("btn('bj',()=>","""/* right side of the screen: swipe up = jump, two quick taps = spin */
const gz=$('gest');let tapT=0,tapX=0,tapY=0;
const gUsed=k=>{if(save.set[k]<4){save.set[k]++;if(save.set[k]===4)persist();gCue()}};
gz.addEventListener('pointerdown',e=>{e.preventDefault();try{gz.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=loc(e),t=e.timeStamp;if(t-tapT<340&&hypot(x-tapX,y-tapY)<110){In.sp=true;gUsed('gs')}GP_.set(e.pointerId,{x,y,b:y,k:y,t,up:0,mv:0})});
gz.addEventListener('pointermove',e=>{const p=GP_.get(e.pointerId);if(!p)return;const[x,y]=loc(e);p.mv=max(p.mv,hypot(x-p.x,y-p.y));if(!p.up){p.b=max(p.b,y);if(p.b-y>20){p.up=1;p.k=y;p.j=1;In.rel=false;In.jump=true;In.jp=true;gUsed('gj')}}else{p.k=min(p.k,y);if(y-p.k>14){p.up=0;p.b=y;In.rel=true}}});
const gEnd=e=>{const p=GP_.get(e.pointerId);if(!p)return;GP_.delete(e.pointerId);const t=e.timeStamp;if(!p.j&&p.mv<20&&t-p.t<320){tapT=t;tapX=p.x;tapY=p.y}else tapT=0;if(p.up)In.rel=true};for(const n of['pointerup','pointercancel'])gz.addEventListener(n,gEnd);
btn('bj',()=>""")
r("const SPAWN={","const GP_=new Map(),gCue=()=>{const c=save.set.ctl===0;$('gc1').hidden=!c||save.set.gj>=4;$('gc2').hidden=!c||save.set.gs>=4};\nconst SPAWN={")
# a flick gives the whole jump, as a held button did
r(" if(In.jp&&!G.fly&&!P.gr&&inZ(swims,s))"," if(In.rel&&!In.jp&&P.jb<=0&&P.vy<=0){In.rel=false;In.jump=false}\n if(In.jp&&!G.fly&&!P.gr&&inZ(swims,s))")
open('src/game.js','w',encoding='utf8').write(s)
h=open('src/index.src.html',encoding='utf8').read()
def q(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:80]);h=h.replace(a,b)
q('<div id="zone"></div>','<div id="zone"></div><div id="gest"><div class="gc" id="gc1" hidden><i>↑</i>اسحب إصبعك للأعلى لتقفز</div><div class="gc" id="gc2" hidden><i>••</i>انقر مرتين لتضرب</div></div>')
q("#stick{position:absolute;","#gest{position:absolute;right:0;top:18%;width:52%;bottom:0;touch-action:none;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:calc(8px*var(--u));padding:calc(22px*var(--u))}.gc{pointer-events:none;background:#0f5c66d9;color:#fff6e0;border-radius:99px;padding:calc(6px*var(--u)) calc(16px*var(--u));font-size:calc(17px*var(--u));display:flex;gap:calc(9px*var(--u));align-items:center}.gc[hidden]{display:none}.gc i{font-style:normal;color:var(--gold);font-size:calc(22px*var(--u));line-height:1}#gc1 i{animation:gup 1.1s infinite}#gc2 i{animation:gtap 1.1s infinite}@keyframes gup{0%{transform:translateY(6px);opacity:.3}60%,100%{transform:translateY(-5px);opacity:1}}@keyframes gtap{0%,40%{opacity:1}20%,60%,100%{opacity:.35}}#stage:not(.btns) .act{display:none}#stage.btns #gest{display:none}#stick{position:absolute;")
open('src/index.src.html','w',encoding='utf8').write(h)
