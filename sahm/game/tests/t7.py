from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':300,'height':140});pg.on('pageerror',lambda e:print('ERR',e.message,e.stack[:500]))
    pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(1500)
    print(pg.evaluate("()=>{SAHM.G.manual=true;const o=[];for(let i=0;i<SAHM.LV.length;i++){try{SAHM.load(i);SAHM.show('play');for(let k=0;k<30;k++)SAHM.step(1/60);SAHM.draw(.016);o.push(i+' '+SAHM.LV[i].id+' '+SAHM.LV[i].name+':'+SAHM.total()+' tri '+SAHM.R.info.render.triangles)}catch(e){o.push(i+' '+e.message+(e.stack||'').slice(0,200))}}return o.join('\\n')}"));b.close()
