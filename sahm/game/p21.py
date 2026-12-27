# the spy mission: a trial of its own, laid over the finished game.js. Run by spy.sh, not by all.sh
import base64
s=open('src/game.js',encoding='utf8').read();h=open('src/index.src.html',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]);s=s.replace(a,b)
def rh(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:120]);h=h.replace(a,b)
r('window.SAHM={',open('src/spy.js',encoding='utf8').read()+'window.SAHM={SPY,SPYI,spyGo,')
r("snap('jackal',g,1.05,3);","snap('jackal',g,1.05,3);const aq=new T.Group();aq.add(M(SPYG.aqr()));snap('aqr',aq,1.82,2.9);const da=new T.Group();da.add(M(SPYG.dad()));snap('dad',da,1.55,2.5);")
r("const d=abs(m.userData.z-P.z);m.visible=","const d=abs(m.userData.z-(L0().spy&&CUT?cam.position.z:P.z));m.visible=",2)
r("function tick(dt){","function tick(dt){if(G.slo>0){G.slo-=dt;dt*=.32}")
r("54+G.rd*9+back*5","54+(L0().spy?G.fx||0:0)+G.rd*9+back*5")
r("let SP=8.4;","let SP=G.snk?4.1:8.4;")
r("const bark=k=>{if(","const bark=k=>{if(L0().spy||")
r("if(!arn&&pc>70)","if(L0().spy){}else if(!arn&&pc>70)")
r("say('ندى: خذ هذه الدرع، ستحميك')","L0().spy||say('ندى: خذ هذه الدرع، ستحميك')")
r("$('go').onclick=e=>{e.stopPropagation();initAudio();full();show('map')}","$('go').onclick=e=>{e.stopPropagation();spyGo()}")
r("L.sx?'حلم اختياري':","L.spy?'':L.sx?'حلم اختياري':")
r("$('g3').className=G.time<=L.par?'on':'';","$('g3').className=G.time<=L.par?'on':'';spyWin();")
r("$('hud').hidden=$('pad').hidden=m!=='play';","$('hud').hidden=$('pad').hidden=m!=='play';$('stage').classList.toggle('spy',!!L0().spy);$('spy').hidden=$('spb').hidden=m!=='play'||!L0().spy;$('spb').classList.toggle('off',MD?.ph>1);if(m!=='play'){$('rad').hidden=true;$('act').className='';$('spd').style.opacity=0}if(m!=='cut')$('spn').className='';")
r("const songKey=()=>{const L=LV[G.lv];","const songKey=()=>{const L=LV[G.lv];if(L.spy&&G.mode!=='title')return MD?.ph>1?'boss':'spy';")
r("const MUS={","const MUS={spy:{b:92,r:146.8,s:'nahawand',t:[0,_,_,_,_,_,2,_,0,_,_,_,_,_,_,_,0,_,_,_,3,_,2,_,_,_,_,_,_,_,_,_,4,_,_,_,_,_,3,_,2,_,_,_,_,_,_,_,1,_,_,2,_,_,1,_,0,_,_,_,_,_,_,_]},")
i=s.index('"bg": [0, 0, 1536, 688, "')+len('"bg": [0, 0, 1536, 688, "');j=s.index('"',i);s=s[:i]+'data:image/webp;base64,'+base64.b64encode(open('src/spytitle_bg.webp','rb').read()).decode()+s[j:]
r("glow_(252,196,300+20*sin(t*.9),`rgba(255,180,100,${.07+.03*sin(t*.7)})`)","glow_(560,92,210+12*sin(t*.9),`rgba(170,190,255,${.12+.03*sin(t*.7)})`)")
r("sx.fillStyle='#4a220a'","sx.fillStyle='#060816'");r("x.strokeStyle='#fff0cf';for(const p of dr)","x.strokeStyle='#8fa4dc';for(const p of dr)");r("rgba(60,26,8,","rgba(4,6,20,",3)
i=h.index('<title>');j=h.index('<meta name="viewport"');h=h[:i]+'<title>العميل سهم</title><meta name="claude:search" content="لعبة جاسوسية ومغامرات ثلاثية الأبعاد بالعربية. فتى بشماغ يتسلل ليلًا إلى قصر، ويتجنب نظر الحراس، ويفك رمز خزنة، ثم يهرب على الأسطح. A 3D Arabic stealth and spy adventure game with guards, vision cones, a safe to crack and a rooftop chase.">\n'+h[j:]
rh('سهم ونبع العلم. مئة يوم من العلم والعمل','سهم، العميل السري. المهمة الأولى: قصر الميزان')
rh('<p>الواحة ما زالت تنتظرك. حاول مرة أخرى.</p>','<p>كُشفت المهمة. حاول مرة أخرى.</p>')
rh('<div id="pz" hidden>','''<style>
#spy{position:absolute;top:calc(20px*var(--u));left:calc(84px*var(--u));max-width:48%;pointer-events:none;z-index:2;display:flex;flex-direction:column;gap:calc(5px*var(--u));align-items:flex-start}#spy[hidden],#spb[hidden]{display:none}
#spo{background:#0b1230d9;border-radius:calc(10px*var(--u));padding:calc(4px*var(--u)) calc(12px*var(--u));font-size:calc(15px*var(--u))}#spo s,#spc u{text-decoration:none;color:var(--gold);margin-inline-end:calc(5px*var(--u))}#spo.new{animation:spn .7s}@keyframes spn{0%{background:var(--gold);color:#0b1230}}
#spc{position:absolute;top:calc(44px*var(--u));left:calc(-64px*var(--u));width:max-content;display:flex;flex-direction:column;gap:calc(3px*var(--u));align-items:flex-start}#spc span{background:#f6e6b8;color:#3a2413;border-radius:calc(6px*var(--u));padding:calc(1px*var(--u)) calc(9px*var(--u));font-size:calc(14px*var(--u))}#spc u{color:#a8332a}
#spv{position:absolute;top:calc(26px*var(--u));right:calc(140px*var(--u));opacity:0;font-size:calc(15px*var(--u));color:var(--gold)}#spv.on{animation:spv 2.2s}@keyframes spv{20%,70%{opacity:1}}
.spy #hint{max-width:44%}.spy #mt{top:auto;bottom:calc(14px*var(--u));left:50%;transform:translateX(-50%);z-index:2}.spy #mt div{width:calc(190px*var(--u))}.spy #hl>span:not(:first-child),.spy #bar{display:none}
#spb{position:absolute;right:calc(20px*var(--u));top:calc(84px*var(--u));display:flex;gap:calc(10px*var(--u));z-index:4}#spb.off{display:none}#spb button{padding:0;width:calc(76px*var(--u));height:calc(60px*var(--u));min-height:44px;border-radius:calc(16px*var(--u));background:#0b1230d9;box-shadow:none;border:calc(2px*var(--u)) solid #7f92d8;color:#fff6e0;font:700 calc(16px*var(--u))/1.25 Tajawal,sans-serif;touch-action:none}#spb .on{background:var(--gold);color:#0b1230;border-color:#fff6e0}#spb button.off{opacity:.4}
.spy #g2,.spy #g4,.spy #b1,.spy #b3,.spy #s-win dl div:first-child,.spy #s-win dl div:last-child,.spy #nx,.spy #tomap,.spy #tomap2,.spy #plog{display:none}.spy #wm{max-width:80%}
#rad{position:absolute;bottom:calc(42px*var(--u));left:43.5%;transform:translateX(-50%);width:max-content;max-width:46%;display:flex;gap:calc(10px*var(--u));align-items:center;background:#0b1230e6;border:calc(2px*var(--u)) solid #7f92d8;border-radius:calc(16px*var(--u));padding:calc(5px*var(--u)) calc(14px*var(--u)) calc(5px*var(--u)) calc(16px*var(--u));z-index:3;pointer-events:none;animation:rad .25s}#rad[hidden]{display:none}@keyframes rad{0%{opacity:0;transform:translate(-50%,14px)}}#rad img,#rad svg{width:calc(52px*var(--u));flex:none;border-radius:50%}#rad p{margin:0;font-size:calc(16px*var(--u));line-height:1.4}#rad b{display:block;color:var(--gold);font-size:calc(14px*var(--u))}#rad.aqr{background:#4a0f14ee;border-color:#ff6a55}#rad.aqr b{color:#ff9a86}
#act{position:absolute;top:34%;left:0;right:0;text-align:center;font:400 calc(50px*var(--u))/1.15 Lalezar,sans-serif;color:#fff6e0;text-shadow:0 3px 14px #000c;opacity:0;pointer-events:none;z-index:3}#act s{display:block;text-decoration:none;font-size:calc(22px*var(--u));color:var(--gold)}#act.on{animation:act 2.6s}@keyframes act{0%{opacity:0;transform:scale(1.5)}12%,75%{opacity:1;transform:none}100%{opacity:0}}
#spn{position:absolute;right:9%;top:36%;font-size:calc(20px*var(--u));max-width:40%;opacity:0;pointer-events:none;z-index:6;text-shadow:0 2px 8px #000}#spn b{display:block;font:400 calc(58px*var(--u))/1.1 Lalezar,sans-serif;color:var(--gold)}#spn.on{opacity:1;animation:spk .35s}@keyframes spk{0%{opacity:0;transform:translateX(40px)}}
#spd{position:absolute;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 calc(110px*var(--u)) calc(18px*var(--u)) #e0141499}</style><div id="spd"></div><div id="rad" hidden></div><div id="act"></div><div id="spn"></div><div id="spy" hidden><div id="spo"></div><div id="spc"></div></div><div id="spv">حُفظ تقدمك</div><div id="spb" hidden><button id="sps">تسلل</button><button id="spm">دخان<br><b id="spk">2</b></button></div><div id="pz" hidden>''')
rh('أعد اليوم','أعد المهمة',2);rh('بلا إصابة','لم يرك أحد')
open('src/game.js','w',encoding='utf8').write(s);open('src/index.src.html','w',encoding='utf8').write(h)
