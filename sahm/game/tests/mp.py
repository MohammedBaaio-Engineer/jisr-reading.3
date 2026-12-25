import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport={'width':873,'height':393},has_touch=True,is_mobile=True,device_scale_factor=2);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',str(e)[:500]));pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(2500)
    st=lambda:pg.evaluate("[SAHM.G.mode,SAHM.G.lv,JSON.stringify(SAHM.WAY.st()),SAHM.save.at]")
    s=lambda n:pg.screenshot(path=f'mp_{n}.jpg',type='jpeg',quality=85)
    pg.tap('#go');pg.wait_for_timeout(1500);s('new');print(st())
    pg.evaluate("()=>{const L=SAHM.LV;for(let i=0;i<23;i++)SAHM.save.lv[L[i].id]={jars:20,gem:i%3==0?1:0,time:80,p:1,nh:1};SAHM.save.at=L[22].id;SAHM.G.adv=22;SAHM.drawMap()}")
    pg.wait_for_timeout(400);s('a');pg.wait_for_timeout(1700);s('b');pg.wait_for_timeout(2500);s('c');print(st())
    pg.tap('#jx');pg.wait_for_timeout(700);s('d')
    pg.tap('.tab[data-c="0"]');pg.wait_for_timeout(700);s('e')
    pg.tap('.day[data-i="3"]');pg.wait_for_timeout(4500);s('f');print(st())
    pg.evaluate("()=>{const L=SAHM.LV;for(let i=0;i<30;i++)SAHM.save.lv[L[i].id]={jars:20,time:80};SAHM.save.at=L[29].id;SAHM.G.adv=29;SAHM.drawMap()}");pg.wait_for_timeout(1900);s('g');pg.wait_for_timeout(3000);s('h');print(st())
    pg.tap('#jx');pg.tap('.tab[data-c="10"]');pg.wait_for_timeout(700);s('i');print(st())
    b.close()
