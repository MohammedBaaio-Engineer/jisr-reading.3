from playwright.sync_api import sync_playwright
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A);U='file://'+__import__("os").getcwd()+'/index.html'
    c=b.new_context(viewport={'width':873,'height':393},has_touch=True,is_mobile=True);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e.message,e.stack[:300]))
    pg.goto(U);pg.wait_for_timeout(1200)
    def tap(sel,i=0):
        r=pg.evaluate("([s,i])=>{const r=document.querySelectorAll(s)[i].getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}",[sel,i]);pg.touchscreen.tap(*r);pg.wait_for_timeout(450)
    def sv(k,v):pg.evaluate("([k,v])=>{localStorage.clear();if(k)localStorage.setItem(k,JSON.stringify(v))}",[k,v]);pg.reload();pg.wait_for_timeout(1000)
    st=lambda:pg.evaluate("[Object.keys(SAHM.save.lv).join(),Object.keys(SAHM.save.mem).join(),SAHM.save.wallet,SAHM.save.eq.scarf,SAHM.save.set.df,SAHM.LV.map((l,i)=>SAHM.isOpen(i)?1:0).join('')]")
    R={'time':90,'jars':9}
    pg.screenshot(path='m0.jpg',type='jpeg');sv(None,None);print('new',st());tap('#go');pg.screenshot(path='m1.jpg',type='jpeg')
    sv('sahm.v3',{'lv':{str(i):R for i in range(8)},'mem':{'0':1,'5':1},'own':{'gold':1},'eq':{'scarf':'gold','hat':'none','trail':'none'},'set':{'df':2},'wallet':77,'r4':1,'r5':1,'done':8});print('v3',st());tap('#go');pg.screenshot(path='m2.jpg',type='jpeg');tap('.tab',0);pg.screenshot(path='m3.jpg',type='jpeg')
    pg.reload();pg.wait_for_timeout(900);print('v3 again',st())
    sv('sahm.v2',{'done':5,'lv':{str(i):R for i in range(5)}});print('v2',st())
    sv('sahm.v3',{'lv':{str(i):R for i in range(20)},'mem':{str(i):1 for i in range(20)},'wallet':10,'r4':1,'r5':1});print('all',st());tap('#go');tap('.tab',0);pg.screenshot(path='m4.jpg',type='jpeg');print(pg.evaluate("[...document.querySelectorAll('.day')].map(d=>d.disabled?0:1).join('')"))
    tap('.day',3);tap('#mgo');print('open n1',pg.evaluate("[SAHM.G.mode,SAHM.G.lv]"));tap('#skip');pg.wait_for_timeout(600);print(pg.evaluate("[SAHM.G.mode,SAHM.G.lv]"))
    pg.evaluate("()=>{const G=SAHM.G;G.manual=true;SAHM.place(280,0,0);G.bot=()=>{SAHM.In.y=1};for(let i=0;i<200;i++)SAHM.step(1/60);G.manual=false}");pg.wait_for_timeout(2500);print('win',pg.evaluate("[SAHM.G.mode,!!SAHM.save.lv.n1]"));tap('#skip');pg.wait_for_timeout(600);pg.screenshot(path='m5.jpg',type='jpeg')
    # memory pickup for each new level + king
    print('mem',pg.evaluate("()=>{const S=SAHM,o=[];S.G.manual=true;S.G.nofilm=true;for(let i=0;i<100;i++){S.load(i);S.reset();S.show('play');const L=S.LV[i],m=L.mp||S.MP[L.mi];if(!m){o.push('none '+L.id);continue}S.G.bot=()=>{};S.place(m[0],m[1],m[2]+.4);for(let k=0;k<20;k++)S.step(1/60);if(!S.G.mem)o.push(L.id+' '+m)}S.G.manual=false;return o.join()}"));b.close()
