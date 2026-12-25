import sys
from playwright.sync_api import sync_playwright
from PIL import Image
T=[float(x) for x in sys.argv[2:]]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={"width":873,"height":393});pg.on('pageerror',lambda e:print('ERR',str(e)[:300]));pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(2500)
    pg.evaluate("()=>{SAHM.TITLE.hold(1);SAHM.TITLE.reset()}");F=[]
    for t in T:
        pg.evaluate("t=>{while(SAHM.TITLE.t<t)SAHM.TITLE.step(1/60)}",t);pg.screenshot(path='/tmp/t.png');F.append(Image.open('/tmp/t.png').convert('RGB'))
    b.close()
w,h=F[0].size;o=Image.new('RGB',(w*2,h*((len(F)+1)//2)))
for i,f in enumerate(F):o.paste(f,(i%2*w,i//2*h))
o.save(sys.argv[1],quality=88)
