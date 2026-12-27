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
if len(sys.argv)>2 and sys.argv[2]=='spy':
    # the same place at midnight: only the golden name and the button keep their colours
    lit=((bg[...,0]>150)&(bg[...,0]>bg[...,2]*1.5)&(Y_>120)&(Y_<268)&(X_>1108)&(X_<1465))|((X_>1098)&(X_<1387)&(Y_>458)&(Y_<566))
    k=np.asarray(Image.fromarray((lit*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)[...,None]/255
    l=(f@np.array([.3,.59,.11],np.float32))[...,None];q_=(f*.35+l*.65)/255;n=(q_**1.55)*np.array([92,120,196],np.float32)+np.array([7,10,30],np.float32)
    sky=np.clip((250-Y_)/150,0,1)[...,None]*np.clip((X_+500)/900,0,1)[...,None];n=n*(1-.62*sky)+np.array([14,22,62],np.float32)*.5*sky
    r2=np.hypot(X_-560,Y_-92)[...,None];n+=np.exp(-(r2/150)**2)*np.array([70,80,110],np.float32);mo=np.clip(46-r2,0,1.5)/1.5;cut=np.clip(np.hypot(X_-580,Y_-82)[...,None]-42,0,1.5)/1.5;n=n*(1-mo*cut)+np.array([255,246,214],np.float32)*mo*cut
    st=rng.random((H,W));hill=Y_<190;s_=((st>.9993)&hill&(X_>180)&(X_<1100)&(r2[...,0]>75))[...,None];n=np.where(s_,np.array([225,232,255],np.float32),n)
    for x0,y0,x1,y1 in((120,256,132,270),(195,240,206,254),(292,238,300,248)):n[y0:y1,x0:x1]=[255,190,90]
    f=n*(1-k)+f*k
b=Image.fromarray(np.clip(f,0,255).astype(np.uint8)).convert('RGBA');b.alpha_composite(Image.open(d+'/words.png').convert('RGBA'));b.convert('RGB').save('src/spytitle_bg.webp' if len(sys.argv)>2 else 'src/boytitle_bg.webp',quality=84,method=6);b.convert('RGB').save(d+'/bg.png')
