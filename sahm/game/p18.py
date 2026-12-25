# the first screen comes alive
import re
s=open('src/game.js',encoding='utf8').read();h=open('src/index.src.html',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:140]);s=s.replace(a,b)
R=lambda f:open('src/'+f,encoding='utf8').read()
r("function music(){if(!AC||AC.state!=='running'||!save.set.mus)return;","function music(){if(!AC||AC.state!=='running'||!save.set.mus||G.mode==='title')return;")
i=s.index("function show(m){");s=s[:i]+R('amb.js')+R('tlayers.js')+R('title.js')+s[i:]
r("function show(m){G.mode=m;","function show(m){const was=G.mode;G.mode=m;if(m==='title'){TITLE.start()}else if(was==='title'){TITLE.stop();AMB.off(.9)}")
r("$('go').onclick=()=>{initAudio();full();show('map')};","$('go').onclick=e=>{e.stopPropagation();initAudio();full();show('map')};$('s-title').onclick=()=>{const q=AMB.has();initAudio();full();if(!q)setTimeout(()=>{if(G.mode==='title'){AMB.on(1);TITLE.again()}},120)};")
r(" if(G.manual)return;const real="," if(G.manual)return;if(G.mode==='title'){last=t;return}const real=")
r("load(0);show('title');","load(0);show('title');initAudio();")
r("window.SAHM={","window.SAHM={TITLE,AMB,ac:()=>AC,")
a=h.index('<section class="sc" id="s-title">');b=h.index('</section>',a)
h=h[:a]+'<section class="sc" id="s-title"><style>#s-title{padding:0!important;background:#2a2119;overflow:hidden;container-type:size}#ta{position:absolute;right:0;top:50%;width:max(100cqw,223.26cqh);aspect-ratio:1536/688;transform:translateY(-50%)}#tcv{position:absolute;inset:0;width:100%;height:100%;display:block}#go{position:absolute;left:71.5%;top:66.6%;width:18.7%;height:15.7%;padding:0;margin:0;font-size:0;border-radius:3cqw;background:radial-gradient(closest-side,#fff6,#fff0);box-shadow:none;opacity:0}#go.on{animation:gop 1.8s ease-in-out infinite}#go:active{background:#0005;opacity:1;transform:scale(.97)}@keyframes gop{0%,100%{opacity:0}50%{opacity:.75}}@media(prefers-reduced-motion:reduce){#go.on{animation:none}}</style><div id="ta"><canvas id="tcv" role="img" aria-label="سهم وسارق الماء. مئة يوم قبل أن يجف آخر ماء"></canvas><button id="go" aria-label="ابدأ">ابدأ</button></div>'+h[b:]
open('src/game.js','w',encoding='utf8').write(s);open('src/index.src.html','w',encoding='utf8').write(h)
