# draws the journey: strips for the ten chapters and the dreams, and Sahm's little figure
import sys,base64,io,json,subprocess
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops,ImageFilter
import numpy as np
h=open('index.html',encoding='utf8').read();a='window.SAHM={';assert h.count(a)==1
h=h.replace(a,open('src/mapgen.js',encoding='utf8').read()+'\nwindow.MAPG=MAPG;window.SAHM={');open('mapgen.html','w',encoding='utf8').write(h)
CH=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(11)
im=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')
def grade(i):
    b=np.asarray(i).astype(np.float32)/255;g=np.asarray(i.resize((i.width//4,i.height//4)).filter(ImageFilter.GaussianBlur(7)).resize(i.size)).astype(np.float32)/255
    c=b+np.clip(g-.72,0,1)*.45;l=c@np.array([.3,.59,.11],np.float32);c=l[...,None]+(c-l[...,None])*1.13;c=c*np.array([1.02,1.,.97],np.float32);c=np.clip(c,0,1);c=c*.72+(c*c*(3-2*c))*.28;return Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':873,'height':393});pg.on('pageerror',lambda e:print('ERR',str(e)[:600]));pg.goto('file://'+__import__("os").getcwd()+'/mapgen.html');pg.wait_for_timeout(2500);pg.evaluate("()=>{window.requestAnimationFrame=()=>0;SAHM.TITLE.stop()}")
    PU,VH=pg.evaluate("[MAPG.PXU,MAPG.VH]")
    raw={}
    for c in CH:
        o=None;E=1.2 if c<10 else 0;cuts=[c*40-E]+[c*40+k*5 for k in range(1,8)]+[c*40+40+E]
        for a0,b0 in zip(cuts,cuts[1:]):
            s=im(pg.evaluate("([c,a,b])=>MAPG.slice(c,a,b)",[c,a0,b0]));w=round((b0-a0)*PU);s=s.resize((w,round(VH*PU)),Image.LANCZOS)
            if o is None:W=round((40+2*E)*PU);o=Image.new('RGB',(W,s.height));x=W
            x-=w;o.paste(s,(x,0))
        raw[c]=np.asarray(o).astype(np.float32);print('drawn',c,flush=True)
    np.savez('map/raw.npz',**{str(k):v.astype(np.uint8) for k,v in raw.items()})
    m=round(1.2*PU);t=(np.arange(2*m)+.5)/(2*m);t=(t*t*(3-2*t))[None,:,None]
    for c in CH:
        if c==10:o=raw[c]
        else:
            o=raw[c].copy();n=o.shape[1]
            # story runs right to left: this land's left end meets the next land's right end
            if c+1 in raw and c<9:q=raw[c+1];o[:,:2*m]=o[:,:2*m]*t+q[:,-2*m:]*(1-t)
            if c-1 in raw:q=raw[c-1];o[:,-2*m:]=o[:,-2*m:]*(1-t)+q[:,:2*m]*t
            o=o[:,m:n-m]
        o=grade(Image.fromarray(np.clip(o,0,255).astype(np.uint8)));o.save(f'map/m{c}.png');o.save(f'map/m{c}.webp',quality=74,method=6);print(c,o.size,len(open(f'map/m{c}.webp','rb').read())//1024,'KB',flush=True)
    if len(sys.argv)<2 or 'r' in sys.argv[1:]:
        fr=pg.evaluate("MAPG.runner(10,400)");l=[]
        for k,w in fr:
            K=np.asarray(im(k)).astype(np.float32);Wt=np.asarray(im(w)).astype(np.float32);A=1-np.clip((Wt-K).mean(2)/255,0,1);C=np.where(A[...,None]>.01,K/np.maximum(A[...,None],.01),0);l.append(Image.fromarray(np.dstack([np.clip(C,0,255),A*255]).astype(np.uint8),'RGBA').resize((184,184),Image.LANCZOS))
        o=Image.new('RGBA',(184*len(l),184))
        for i,f in enumerate(l):o.paste(f,(i*184,0))
        o.save('map/run.png');o.save('map/run.webp',quality=86,method=6);print('run',len(open('map/run.webp','rb').read())//1024,'KB')
    json.dump(pg.evaluate("()=>[...Array(11)].map((_,c)=>({s:MAPG.stops(c).map(s=>MAPG.at(s.u,s.z,c).map(v=>+v.toFixed(4)))}))"),open('map/pos.json','w'));b.close()
