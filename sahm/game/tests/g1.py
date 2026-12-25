from playwright.sync_api import sync_playwright
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for (W,H) in((873,393),(393,873)):
        c=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e.message))
        pg.goto('file://'+__import__("os").getcwd()+'/index.html');pg.wait_for_timeout(1500);cd=c.new_cdp_session(pg)
        port=H>W
        def P(x,y): return (W-y,x) if port else (x,y)   # stage coords -> screen
        tm=[__import__('time').time()]
        def T(k,pts,dt=.05):
            tm[0]=max(tm[0]+dt,0) if dt<1 else __import__('time').time()
            cd.send('Input.dispatchTouchEvent',{'timestamp':tm[0],'type':k,'touchPoints':[{'x':P(x,y)[0],'y':P(x,y)[1],'id':i} for i,x,y in pts]})
        pg.evaluate("()=>{const S=SAHM;S.G.nofilm=true;S.load(0);S.reset();S.show('play');window.L=[];const o=S.step;}")
        pg.evaluate("()=>{const S=SAHM;window.mx=0;window.sp=0;window.jn=0;let g=true;setInterval(()=>{mx=Math.max(mx,S.P.y);if(S.P.spin>0)sp=1;},4)}")
        st=lambda:pg.evaluate("(()=>{const r=[+mx.toFixed(2),sp,SAHM.In.jump,+(-SAHM.P.z).toFixed(1),+SAHM.P.y.toFixed(2)];mx=0;sp=0;return r})()")
        R=(700,250)
        pg.screenshot(path=f'g{int(port)}.jpg',type='jpeg');st()
        # quick flick
        T('touchStart',[(1,*R)]);T('touchMove',[(1,700,225)]);T('touchMove',[(1,702,190)]);T('touchEnd',[]);pg.wait_for_timeout(1500);print(W,'flick',st())
        T('touchStart',[(1,*R)]);T('touchEnd',[]);pg.wait_for_timeout(700);print('one tap',st())
        T('touchStart',[(1,*R)]);T('touchEnd',[]);pg.wait_for_timeout(60);T('touchStart',[(1,712,240)]);T('touchEnd',[]);pg.wait_for_timeout(700);print('two taps',st(),pg.evaluate('window.ts||0'),pg.evaluate('SAHM.save.set.gs'))
        T('touchStart',[(1,*R)],.6);T('touchEnd',[]);T('touchStart',[(1,*R)],.6);T('touchEnd',[]);pg.wait_for_timeout(700);print('slow taps',st(),pg.evaluate('SAHM.save.set.gs'))
        # stick held + flick with the other thumb
        T('touchStart',[(0,150,280)]);T('touchMove',[(0,150,230)]);pg.wait_for_timeout(300);T('touchStart',[(0,150,230),(1,*R)]);T('touchMove',[(0,150,230),(1,700,200)]);T('touchEnd',[(1,*R)]);pg.wait_for_timeout(700);print('run+flick',st())
        T('touchStart',[(0,150,230),(1,*R)]);T('touchEnd',[(1,*R)]);T('touchStart',[(0,150,230),(1,*R)]);T('touchEnd',[(1,*R)]);pg.wait_for_timeout(400);print('run+taps',st(),pg.evaluate('SAHM.In.ay'));T('touchEnd',[]);
        # air jump on a later level, buttons mode
        pg.evaluate("()=>{const S=SAHM;S.load(12);S.reset();S.show('play')}");pg.wait_for_timeout(700);st()
        T('touchStart',[(1,*R)]);T('touchMove',[(1,700,200)]);pg.wait_for_timeout(420);T('touchMove',[(1,700,225)]);T('touchMove',[(1,700,180)]);T('touchEnd',[]);pg.wait_for_timeout(1500);print('double jump',st())
        pg.evaluate("()=>{const S=SAHM;S.show('pause');S.show('set')}");pg.wait_for_timeout(200);pg.screenshot(path=f'gs{int(port)}.jpg',type='jpeg')
        pg.evaluate("[...document.querySelectorAll('#ops .tab')].find(b=>b.dataset.k==='ctl'&&b.dataset.v==='1').click()");pg.evaluate("SAHM.show('play')");pg.wait_for_timeout(300);print('buttons shown',pg.evaluate("getComputedStyle(document.getElementById('bj')).display+getComputedStyle(document.getElementById('gest')).display"));c.close()
    b.close()
