# pictures of each puzzle: pzs.py out level types...
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
o=sys.argv[1];lv=int(sys.argv[2]);T=sys.argv[3:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={"width":915,"height":412});pg.on('pageerror',lambda e:print('ERR',str(e)[:300]));pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(1500)
    pg.evaluate("([i,T])=>{window.requestAnimationFrame=()=>0;const S=SAHM,L=S.LV[i];S.G.manual=true;S.G.nofilm=true;L.rm=null;L.op=null;L.x=0;L.mp=null;const a=L.acts||L.rx;a.length=0;T.forEach((t,k)=>a.push([['oasis','cliffs','ruins','grove'][k%4],t]));S.load(i);S.show('play')}",[lv,T])
    F=[]
    for k,t in enumerate(T):
        pg.evaluate("k=>{const S=SAHM,g=S.GZ.filter(g=>g.k==='pz')[k];S.In.x=S.In.y=0;S.place(g.a+1.8,0,0);document.querySelectorAll('.gc').forEach(e=>e.hidden=true);S.G.manual=true;for(let i=0;i<80;i++)S.step(1/60);S.P.inv=0;for(let i=0;i<25;i++)S.draw(1/30)}",k)
        f=f'/tmp/pz{k}.png';pg.screenshot(path=f,timeout=90000);F.append(Image.open(f).convert('RGB'))
    w,h=F[0].size;n=len(F);S=Image.new('RGB',(w*2,h*((n+1)//2)))
    for i,f in enumerate(F):S.paste(f,((i%2)*w,(i//2)*h))
    S.save(o,quality=85);b.close()
