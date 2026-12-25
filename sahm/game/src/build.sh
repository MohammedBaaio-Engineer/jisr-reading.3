cd "$(dirname "$0")/.." && npx esbuild src/lib.js --bundle --minify --format=iife --global-name=THREE_ --outfile=lib.min.js --log-level=warning
python3 - <<'P'
import base64
b=lambda p:base64.b64encode(open(p,'rb').read()).decode();F='node_modules/@fontsource/'
r=lambda p:open(p,encoding='utf8').read()
h=r('src/index.src.html')
for k,v in dict(LAL=b(F+'lalezar/files/lalezar-arabic-400-normal.woff2'),TAJ=b(F+'tajawal/files/tajawal-arabic-700-normal.woff2'),TAL=b(F+'tajawal/files/tajawal-latin-700-normal.woff2'),LIB=r('lib.min.js').replace('</script','<\\/script'),GAME=r('src/game.js')).items():h=h.replace('@@'+k+'@@',v)
open('index.html','w',encoding='utf8').write(h);print(len(h)//1024,'KB')
P
