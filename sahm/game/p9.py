# smoothness: spread the work, never stall a frame, keep the sound ahead of the picture
s=open('src/game.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]);s=s.replace(a,b)
# --- picture: at most 60 frames a second, start at medium, step down within about a second, remember it
i=s.index("function loop(t){");j=s.index("\n\n",i) if "\n\n" in s[i:i+1600] else s.index("window.SAHM={",i)
s=s[:i]+"""const STEPS=[[2,1],[1,1],[0,1],[0,.82],[0,.66]];let aq=1,winT=0,winN=0,nextF=0,skipT=0;
const setStep=n=>{aq=clamp(n,0,4);Q=STEPS[aq][0];scale=STEPS[aq][1];applyQ();skipT=performance.now()+900};
function loop(t){requestAnimationFrame(loop);if(t<nextF-3)return;nextF=t-nextF>40?t+16.67:nextF+16.67;
 fpN++;if(t-fpT>500){if(save.set.fps)$('fps').textContent=Math.round(fpN*1000/(t-fpT))+' إطار · '+['منخفض','متوسط','عالٍ'][Q];$('fps').hidden=!save.set.fps;fpT=t;fpN=0}
 if(G.manual)return;const real=t-last,dt=min(.05,real/1000||.016);last=t;if(G.mode!=='pause'&&G.mode!=='over')tick(dt);draw(G.mode==='pause'?0:dt);
 if(G.mode!=='play'||save.set.gfx||t<skipT||real>400){winT=winN=0;return}winT+=real;winN++;if(winT>1200){const a=winT/winN;if(a>21&&aq<4){setStep(aq+(a>34?2:1));save.aq=aq;persist()}winT=winN=0}}
"""+s[j:]
r("Q=save.set.gfx?save.set.gfx-1:2;drawSet();dress();portraits();applyQ();load(0);","aq=save.set.gfx?0:clamp(save.aq??1,1,4);Q=save.set.gfx?save.set.gfx-1:STEPS[aq][0];scale=save.set.gfx?1:STEPS[aq][1];drawSet();dress();portraits();applyQ();load(0);")
r("Q=save.set.gfx?save.set.gfx-1:2;q=0;scale=1;applyQ()}","if(save.set.gfx){Q=save.set.gfx-1;scale=1;applyQ()}else{save.aq=1;setStep(1);persist()}}")
# --- one big mesh for the whole road becomes short pieces, drawn only when close
r("if(glow.length){const m=new T.Mesh(merge(glow),glowMat);m.frustumCulled=false;W.add(m)}","pieces(glow,glowMat,false);")
r("if(cloths.length){const m=new T.Mesh(merge(cloths),clothMat);m.castShadow=true;m.frustumCulled=false;W.add(m)}","pieces(cloths,clothMat,true);")
r("let chunkMeshes=[];","""let chunkMeshes=[],pieceMeshes=[];
const pieces=(l,mat,sh)=>{const b=new Map();for(const g of l){const p=g.attributes.position,z=(p.getZ(0)+p.getZ(p.count>>1))/2,k=fl(-z/24);b.has(k)?b.get(k).push(g):b.set(k,[g])}for(const[k,q]of b){const m=new T.Mesh(merge(q),mat);m.castShadow=sh;m.frustumCulled=false;m.userData.z=-(k+.5)*24;m.userData.sh=sh;W.add(m);pieceMeshes.push(m)}};""")
r("G.lv=i;const L=LV[i];scene.remove(W);","G.lv=i;const L=LV[i];pieceMeshes.length=0;scene.remove(W);")
r(" chunkMeshes.forEach(m=>{if(m)m.visible=abs(m.userData.z-P.z)<(back>.5||title?95:125)&&(back>.5||title||town>.5||m.userData.z<cam.position.z+CH)});\n R.render(scene,cam);",""" {const free=back>.5||title||town>.5,far=min(back>.5||title?95:125,EC.f+14);for(const m of chunkMeshes)if(m){const d=abs(m.userData.z-P.z);m.visible=d<far+CH/2-8&&(free||m.userData.z<cam.position.z+CH);m.castShadow=d<CH/2+22}
 for(const m of pieceMeshes){const d=abs(m.userData.z-P.z);m.visible=d<far&&(free||m.userData.z<cam.position.z+16);m.castShadow=m.userData.sh&&d<34}}
 sendLess();if(Q===1){R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=(shN++&1)===0||G.mode!=='play'}else R.shadowMap.autoUpdate=true;
 R.render(scene,cam);""")
# --- send the graphics chip only the copies that are really shown
r("m.count=0;scene.add(m);return m}","m.count=0;scene.add(m);INST.push(m);return m}")
r("function inst(geo,n,mat=charMat,sh=true){","""const INST=[];let shN=0;
const sendLess=()=>{for(const m of INST)for(const a of[m.instanceMatrix,m.instanceColor]){if(!a||a.version===a.sv)continue;a.sv=a.version;a.clearUpdateRanges();a.addUpdateRange(0,max(1,m.count)*a.itemSize)}};
/* first drawing of everything in the level happens behind the loading screen, not while running */
const warm=()=>{const h=[];scene.traverse(o=>{if(!o.visible){h.push(o);o.visible=true}});const c=chunkMeshes.filter(Boolean).concat(pieceMeshes).map(m=>[m,m.castShadow]);c.forEach(q=>q[0].castShadow=q[0].userData.sh!==false);R.setViewport(0,0,8,8);R.shadowMap.autoUpdate=true;R.render(scene,cam);R.setViewport(0,0,SW,SH);c.forEach(q=>q[0].castShadow=q[1]);h.forEach(o=>o.visible=false)};
function inst(geo,n,mat=charMat,sh=true){""")
r("$('tk').hidden=!tasks.length;reset()}","$('tk').hidden=!tasks.length;reset();draw(0);warm();skipT=performance.now()+1500}")
# --- plants: look only at the near stretch; distant palms throw no shadow anyone can see
r("vegTick(true)}\n/* --- every frame","for(const k in VL)if(k!=='palm'){VL[k].forEach((o,i)=>o.h9=hash(i+1,9));VL[k].sort((a,b)=>b.z-a.z)}vegTick(true)}\n/* --- every frame")
r("let i=0;for(const o of VL[k]||[]){i++;const d=abs(o.z-P.z);if(d>R0)continue;if(k==='grass'&&hash(i,9)>D0*(d>28?.7:1))continue;","const l=VL[k]||[];let a=0,b=l.length;while(a<b){const c=(a+b)>>1;if(l[c].z>P.z+R0)a=c+1;else b=c}for(let i=a;i<l.length;i++){const o=l[i];if(o.z<P.z-R0)break;const d=abs(o.z-P.z);if(k==='grass'&&o.h9>D0*(d>28?.7:1))continue;")
r(" for(const o of VL.palm||[]){const d=abs(o.z-P.z);if(d>105)continue;"," for(const k of['trunk','top','hi','lo'])VG[k].near=0;const pf=min(105,EC.f+6||105);for(const pass of[0,1])for(const o of VL.palm||[]){const d=abs(o.z-P.z);if(d>pf||(d<32?0:1)!==pass)continue;")
r("put2(d<(Q>1?26:Q?14:0)?VG.hi:VG.lo,t,o.s*1.3,o.s*1.25)}","put2(d<(Q>1?26:Q?14:0)?VG.hi:VG.lo,t,o.s*1.3,o.s*1.25);if(!pass)for(const k of['trunk','top','hi','lo'])VG[k].near=VG[k].count}")
r("let VL={},vz=1e9;","for(const k of['trunk','top','hi','lo']){const m=VG[k];m.near=0;m.onBeforeShadow=()=>{m.all=m.count;m.count=m.near};m.onAfterShadow=()=>{m.count=m.all}}\nlet VL={},vz=1e9;")
# --- sound: music is written well ahead, on its own clock, with a roomier buffer
r("AC=new(window.AudioContext||webkitAudioContext)();","AC=new(window.AudioContext||webkitAudioContext)({latencyHint:'balanced'});setInterval(music,120);")
r("while(nextT<AC.currentTime+.15){","while(nextT<AC.currentTime+.75){")
r("function tone(f0,f1,d,type='sine',v=.3,t=0,out=master){if(!AC)return;","let voices=0;const voice=o=>{voices++;o.onended=()=>{voices--}};\nfunction tone(f0,f1,d,type='sine',v=.3,t=0,out=master){if(!AC||AC.state!=='running'||voices>20)return;")
r("o.connect(g);g.connect(out);o.start(n);o.stop(n+d+.02)}","o.connect(g);g.connect(out);voice(o);o.start(n);o.stop(n+d+.02)}")
r("out=master,abst){if(!AC)return;","out=master,abst){if(!AC||AC.state!=='running'||(!abst&&voices>20))return;")
r("s.start(n,rnd()*.5);","voice(s);s.start(n,rnd()*.5);")
open('src/game.js','w',encoding='utf8').write(s)
