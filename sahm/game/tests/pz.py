# pz.py level types... : replaces the acts of a plain level with puzzles and lets the bot solve them
import sys,json
from playwright.sync_api import sync_playwright
B=open('bot.js').read();lv=int(sys.argv[1]);T=sys.argv[2:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={"width":200,"height":100});pg.on('pageerror',lambda e:print('ERR',str(e)[:300]));pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(1200)
    pg.evaluate("([i,T])=>{const L=SAHM.LV[i];L.rm=null;L.op=null;L.x=0;L.mp=null;const a=L.acts||L.rx;a.length=0;T.forEach((t,k)=>a.push([['oasis','cliffs','ruins','grove'][k%4],t]))}",[lv,T])
    r=pg.evaluate(B,lv)
    try:
        j=json.loads(r);print(lv,j['mode'],'t',round(j['time']),'deaths',j['deaths'],'s',round(j['s']),json.dumps(j['log'],ensure_ascii=False)[:900],j['bl'])
    except Exception:print(r[:600])
    b.close()
