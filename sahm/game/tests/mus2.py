import re,base64,subprocess,os
from playwright.sync_api import sync_playwright
src=open('src/game.js').read().split('\n')
g=lambda p:next(l for l in src if l.startswith(p))
i=src.index(g('const MUS='));j=src.index(g('const songKey'))
eng='\n'.join([g('const _=-1'),*src[i:j],g('function pluck'),g('function dum')])
hiss=g('function hiss').replace("AC.state!=='running'","false").replace('voice(s);','')
i=src.index(g('function music'));m=src[i:i+3]
body='\n'.join(m);body=body[body.index("const b=stepN%8"):body.index("stepN++;nextT+=sp")]
js="async([key,fast,loops])=>{const fl=Math.floor,max=Math.max,rnd=Math.random;let nb,stepN=0,voices=0,nextT=.05;const G={mode:'play'};"+eng.replace('const MUS','const MUS')+"""
const m=MUS[key],calm=key==='hub',sp=60/(m.b*(fast?1.22:1))/2,N=128*loops,D=.05+N*sp+1.2,SR=44100;
const AC=new OfflineAudioContext(2,Math.ceil(D*SR),SR),master=AC.createGain(),musicG=AC.createGain(),cmp=AC.createDynamicsCompressor();master.gain.value=.8;musicG.gain.value=.34;musicG.connect(master);master.connect(cmp);cmp.connect(AC.destination);
nb=AC.createBuffer(1,SR,SR);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;
"""+hiss+"\n"+"while(stepN<N){"+body+"""stepN++;nextT+=sp}
const r=await AC.startRendering(),a=r.getChannelData(0),o=new Int16Array(a.length);let pk=0;for(const x of a)pk=max(pk,Math.abs(x));for(let i=0;i<a.length;i++)o[i]=a[i]/pk*29000;
let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return[btoa(s),D,pk]}"""
T=[('hub',0,3,'لحن القرية والخريطة'),('0',0,4,'لحن الواحة'),('1',0,4,'لحن السوق'),('2',0,3,'لحن الكهوف'),('3',0,3,'لحن السفر'),('4',0,4,'لحن العاصفة'),('0',1,4,'لحن الواحة وقت المطاردة'),('boss',0,5,'لحن الزعماء')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');pg=b.new_page()
    for n,(k,f,l,name) in enumerate(T,1):
        s,D,pk=pg.evaluate(js,[k,bool(f),l]);open('/tmp/m.raw','wb').write(base64.b64decode(s))
        out=f'out/music-small/{n:02d} {name}.mp3'
        subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar','44100','-ac','1','-i','/tmp/m.raw','-af',f'afade=t=out:st={D-5:.2f}:d=4.8,loudnorm=I=-16:TP=-1.5:LRA=11','-ar','44100','-b:a','64k','-metadata',f'title={name}','-metadata','album=سهم وسارق الماء','-metadata',f'track={n}',out],check=True)
        e=subprocess.run(['ffmpeg','-hide_banner','-i',out,'-af','volumedetect,silencedetect=n=-45dB:d=1','-f','null','-'],capture_output=True,text=True).stderr
        print(name,round(D),'s',re.findall(r'(?:mean|max)_volume: \S+',e),re.findall(r'silence_start: \S+',e),os.path.getsize(out)//1024,'KB')
    b.close()
