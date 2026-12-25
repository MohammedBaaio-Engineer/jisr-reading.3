s=open('src/game.js',encoding='utf8').read();h=open('src/index.src.html',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:140]);s=s.replace(a,b)
i=s.index("const face=(k,t='')=>")
s=s[:i]+open('src/story2.js',encoding='utf8').read()+s[i:]
r("['ندى','غيث','سيل','القبلي'].includes(nm)","['ندى','غيث','سيل','القبلي','صاحب الميزان'].includes(nm)",2)
r("g.add(...OBJ[L.ob[0]]());","g.add(...OBJ[L.ob[0]](L));")
r("L.ob[0]==='price'?-k*(A.w-(L.ob","BIGO[L.ob[0]]?-k*(A.w-(L.ob");r("L.ob[0]==='price'?k*.35","BIGO[L.ob[0]]?k*.35");r("L.ob[0]==='price'?1.6:.6","BIGO[L.ob[0]]?1.6:.6");r("L.ob[0]==='price'?4.4","BIGO[L.ob[0]]?4.4")
r("function clueObj(","const BIGO={price:1,board:1,masks:1,dad:1,miz:1};function clueObj(")
r("const sh=t[0]==='shade0';$('box')","if(t[0]==='?'){askTalk(t[1]);return}const sh=t[0]==='shade0';$('box')")
r("talkQ=l.slice();","talkQ=resL(l);")
r("p.visible=k<(L.pals||0)","p.visible=k<(L.pals||0)&&!(k===1&&L.noG)")
r("function win(){G.fly=false;","function win(){if(!G.nofilm&&L0().id==='o18'){toMz();return}G.jz=null;if(L0().id==='mz'&&!G.nofilm)mzWon();G.fly=false;")
r("const L=LV[G.lv],br=jars.filter(j=>!j.on&&!j.tmp&&!NC[j.k]).length,o=save.lv","const L=LV[G.lv],br=G.jz??jars.filter(j=>!j.on&&!j.tmp&&!NC[j.k]).length,o=save.lv")
r("talk(EO2,()=>L.id==='o3'&&save.set.art?film(FILMS.miz(),()=>show('win')):show('win'))","{const F=k=>k&&save.set.art,run=(k,d)=>{const f=FILMS[k]();film(f,()=>{f.end?.();d()})},a=L.id==='o18'?'fall':L.fin0,b=L.id==='o3'?'miz':L.fin,tk=()=>{G.mode='win';talk(EO2,()=>F(b)?run(b,()=>show('win')):show('win'))};F(a)?run(a,tk):tk()}")
r("const L=LV[i],go=()=>{","if(LV[i].id==='o18'&&save.pz){talk(PREM,mzStart);return}const L=LV[i],go=()=>{")
r("$('s-talk').onclick=()=>nextTalk();$('skip').onclick=e=>{e.stopPropagation();talkQ=[];nextTalk()}","$('s-talk').onclick=()=>{if(!CHO)nextTalk()};$('cha').onclick=e=>{e.stopPropagation();pickTalk(0)};$('chb').onclick=e=>{e.stopPropagation();pickTalk(1)};$('skip').onclick=e=>{e.stopPropagation();if(CHO)return;const i=talkQ.findIndex(t=>t[0]==='?');talkQ=i<0?[]:talkQ.slice(i);nextTalk()}")
r("if(G.mode==='talk'||G.mode==='win'","CHO=null;$('cho').hidden=true;$('nxi').style.visibility='';if(G.mode==='talk'||G.mode==='win'")
j=s.index("const END_NO=");k=s.index("\n",s.index("const END_TRUE="))
s=s[:j]+"""const END_NO=n=>[['',n===1?'بقي صوت واحد ضائع في الريح.':n===2?'بقي صوتان ضائعان في الريح.':'بقي '+n+' من أصوات القبلي ضائعة في الريح. من يجمعها كلها يسمع خاتمة أخرى.']];
const END_TRUE=[['','جمع سهم كل أصوات القبلي الضائعة، وأعادها إليه واحدًا واحدًا.'],['','ولأول مرة منذ ستين سنة، ضحكت السحابة بصوت عالٍ.'],['','وفي آخر المطر سقطت قطرة واحدة على أنف سهم. كانت تضحك.'],['nada','ظننت أنك ستتخلص مني بهذه السهولة؟']];"""+s[k:]
r('window.SAHM={film,','window.SAHM={talk,FILMS,film,')
open('src/game.js','w',encoding='utf8').write(s)
def rh(a,b,n=1):
    global h
    assert h.count(a)==n,(h.count(a),a[:140]);h=h.replace(a,b)
rh('<p id="tx"></p></div>','<p id="tx"></p><div id="cho" hidden><button id="cha"></button><button id="chb"></button></div></div>')
rh('#box.clue{','#cho{display:flex;gap:calc(12px*var(--u));margin-top:calc(8px*var(--u))}#cho[hidden]{display:none}#cho button{flex:1;font-size:calc(18px*var(--u));padding:calc(9px*var(--u)) calc(12px*var(--u)) calc(11px*var(--u));line-height:1.35}#box.clue{')
open('src/index.src.html','w',encoding='utf8').write(h)
