import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    B=open('bot.js').read()
    def new():
        pg=b.new_page(viewport={"width":200,"height":100});pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(1000);return pg
    pg=new()
    for L in ([int(x) for x in sys.argv[1:]] or range(26)):
        try:print(L,pg.evaluate(B,L),flush=True)
        except Exception as e:print(L,'ERR',str(e)[:500].replace('\n',' | '),flush=True);pg.close();pg=new()
    b.close()
