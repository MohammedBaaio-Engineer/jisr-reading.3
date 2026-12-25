# packs what boyart.js drew. usage: python3 boyart.py dir
import sys
import numpy as np
from PIL import Image,ImageFilter
d=sys.argv[1]
def cutout(k,i,sz):
    a=np.asarray(Image.open(f'{d}/{k}_{i}_0.png').convert('RGB')).astype(np.float32);w=np.asarray(Image.open(f'{d}/{k}_{i}_1.png').convert('RGB')).astype(np.float32)
    A=1-np.clip((w-a).mean(2)/255,0,1);C=np.where(A[...,None]>.01,a/np.maximum(A[...,None],.01),0)
    return Image.fromarray(np.dstack([np.clip(C,0,255),A*255]).astype(np.uint8),'RGBA').resize(sz,Image.LANCZOS)
o=Image.new('RGBA',(184*11,184))
for i in range(11):o.paste(cutout('map',i,(184,184)),(i*184,0))
o.save('map/boyrun.webp',quality=86,method=6)
FW,FH=420,500;o=Image.new('RGBA',(FW*7,FH*5))
for i in range(12):o.paste(cutout('title',i,(FW,FH)),((i%7)*FW,i//7*FH))
for i in range(16):o.paste(cutout('title',12+i,(FW,FH)),((i%7)*FW,(2+i//7)*FH))
o.save('src/boytitle.webp',quality=84,method=6);o.save(d+'/title_sheet.png')
# the old second line goes away: the ground under it is grown back from its edges
bg=np.asarray(Image.open('../title/bg.png').convert('RGB')).astype(np.float32);H,W,_=bg.shape
dil=lambda q,k:np.asarray(Image.fromarray((q*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k)))>0
Y_,X_=np.mgrid[:H,:W];t1=(bg[...,2]>bg[...,0]+28)&(X_>966)&(X_<1478)&(Y_>250)&(Y_<376);t1&=~((X_<1075)&(Y_>343));t2=(bg.min(2)>150)&(X_>1100)&(X_<1480)&(Y_>388)&(Y_<432);m=dil(t1,23)|dil(t2,13);m[236:296,1004:1062]=True
g=(bg[...,0]>150)&(bg[...,0]>bg[...,2]*1.5)&(np.arange(H)[:,None]<272)
g=np.asarray(Image.fromarray((g*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13)))>0;m&=~g
f=bg.copy();f[m]=bg[250:440][~m[250:440]&(X_[250:440]>1000)&(X_[250:440]<1470)&(bg[250:440].max(2)<150)].mean(0)
for k in(64,32,16,8,4,2,1):
    for _ in range(60):
        p=np.pad(f,((k,k),(k,k),(0,0)),'edge');q=(p[2*k:,k:-k]+p[:-2*k,k:-k]+p[k:-k,2*k:]+p[k:-k,:-2*k])/4;f[m]=q[m]
rng=np.random.default_rng(3);f[m]+=rng.normal(0,2.2,(m.sum(),1))
b=Image.fromarray(np.clip(f,0,255).astype(np.uint8)).convert('RGBA');b.alpha_composite(Image.open(d+'/words.png').convert('RGBA'));b.convert('RGB').save('src/boytitle_bg.webp',quality=84,method=6);b.convert('RGB').save(d+'/bg.png')
