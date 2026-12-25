from playwright.sync_api import sync_playwright
def run(vp,name):
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport=vp,has_touch=True,is_mobile=True,device_scale_factor=1);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',str(e)[:500]));pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(2500)
    J=lambda:pg.evaluate("[SAHM.G.mode,SAHM.G.lv,SAHM.save.at,SAHM.WAY.st()]");tap=lambda s,w=500:(pg.evaluate("s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;const t=document.elementFromPoint(x,y);if(!e.contains(t))console.log('covered',s);window.__p=[x,y]}",s),pg.touchscreen.tap(*pg.evaluate("window.__p")),pg.wait_for_timeout(w))
    pg.on('console',lambda m:print('CON',m.text[:200]) if m.type!='warning' else 0)
    print(name);tap('#go',900);print('map',J())
    tap('.day[data-i="0"]',500);print('card',J());tap('#mgo',900);print('start',J())
    pg.evaluate("()=>{SAHM.G.nofilm=1;SAHM.win()}" if pg.evaluate("!!SAHM.win") else "()=>0");pg.wait_for_timeout(3500)
    for _ in range(12):
        m=pg.evaluate("SAHM.G.mode")
        if m=='talk':pg.evaluate("document.getElementById('skip').click()");pg.wait_for_timeout(300)
        elif m=='cut':pg.evaluate("document.getElementById('s-cut').click()");pg.wait_for_timeout(500)
        elif pg.evaluate("!document.getElementById('s-win').hidden"):break
        else:pg.wait_for_timeout(500)
    print('win',J(),pg.evaluate("document.getElementById('nx').textContent"))
    if pg.evaluate("SAHM.G.mode")=='win':
        tap('#nx',4200);print('walked',J());pg.screenshot(path=f'fl_{name}.jpg',type='jpeg');print('back',pg.evaluate("SAHM_BACK()"),J(),pg.evaluate("SAHM_BACK()"));
    # drag by touch
    cd=c.new_cdp_session(pg);w,h=vp['width'],vp['height'];A,B=((.3*w,.5*h),(.8*w,.5*h)) if w>h else ((.5*w,.3*h),(.5*w,.8*h))
    cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':A[0],'y':A[1]}]})
    for i in range(1,11):cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':A[0]+(B[0]-A[0])*i/10,'y':A[1]+(B[1]-A[1])*i/10}]});pg.wait_for_timeout(16)
    cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});pg.wait_for_timeout(900);print('drag',J());pg.screenshot(path=f'fl_{name}2.jpg',type='jpeg')
    pg.reload();pg.wait_for_timeout(2200);tap('#go',900);print('again',J());tap('#ohub',1200);print('hub',J())
    b.close()
run({'width':873,'height':393},'wide');run({'width':393,'height':873},'tall')
