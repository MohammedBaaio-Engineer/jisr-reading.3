# env.py out L:s ...   pictures of places in the new look
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
o=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={"width":873,"height":393});pg.on('pageerror',lambda e:print('ERR',str(e)[:300]));pg.on('console',lambda m:m.type=='error' and print('CON',m.text[:400]));pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(1500)
    pg.evaluate("()=>{window.requestAnimationFrame=()=>0;SAHM.G.manual=true;SAHM.G.nofilm=true;SAHM.save.set.gfx=3;SAHM.setQ(2)}")
    F=[];cur=None
    for a in sys.argv[2:]:
        L,s=a.split(':')
        if L!=cur:pg.evaluate("i=>{SAHM.load(i);SAHM.show('play')}",int(L));cur=L
        print(a,pg.evaluate("s=>{const S=SAHM;S.In.x=0;S.In.y=0;let y=0,k=0;for(;k<24;k++){const t=S.solids.filter(b=>!b.wall&&!b.door&&!b.crush&&Math.abs(-b.z-s)<b.hz-.4&&b.hx>1&&b.y+b.hy<9&&b.y>-9).sort((a,b)=>b.y+b.hy-a.y-a.hy)[0];if(t){y=t.y+t.hy;S.place(s,t.x,y);break}s+=2}for(let i=0;i<20;i++)S.step(1/60);S.P.inv=0;for(let i=0;i<22;i++)S.draw(1/20);S.draw(.001);document.querySelectorAll('.gc').forEach(e=>e.hidden=true);return S.secAt(-S.P.z).n+' '+(S.secAt(-S.P.z).env||S.LV[S.G.lv].env)}",float(s)))
        pg.screenshot(path='/tmp/e.png',timeout=90000);F.append(Image.open('/tmp/e.png').convert('RGB'))
    w,h=F[0].size;S=Image.new('RGB',(w*2,h*((len(F)+1)//2)))
    for i,f in enumerate(F):S.paste(f,((i%2)*w,(i//2)*h))
    S.save(o,quality=85);b.close()
