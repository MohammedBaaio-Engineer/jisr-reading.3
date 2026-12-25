import cv2,numpy as np,json
exec(open('cut.py').read().split('# let the picture')[0])
S=cv2.imread('sil.png',0).astype(np.float32)/255
P['torso']=L([(640,165),(760,190),(930,215),(1060,190),(1100,178),(1125,250),(1122,330),(1075,430),(1075,515),(1115,560),(1130,610),(1110,655),(1085,662),(1092,700),(1000,750),(900,783),(840,765),(790,735),(730,750),(640,735),(580,690),(590,570),(618,530),(640,480),(640,400),(625,300),(640,235)])
P['armA']=L([(668,275),(640,258),(610,256),(530,290),(470,345),(440,400),(395,420),(345,385),(322,400),(330,420),(315,470),(330,485),(385,470),(375,490),(345,530),(355,585),(395,618),(450,618),(495,590),(503,510),(545,480),(530,455),(600,425),(650,400),(690,395),(728,362),(712,325)])
F=['armA','head','torso','scT','legA','legB','armB','tail','earL','earR'] # front to back
sm=lambda p,s=1.0:poly(p,s).astype(np.float32)/255
front=np.zeros((H,W),np.float32);out={};info={}
for k in F:
    E=sm(P[k],1.2);solid=(E>.02)
    # what the picture really shows of this part
    V=(E>.6)&(S>.55)&(front<.12)
    V=cv2.erode(V.astype(np.uint8),np.ones((3,3),np.uint8))>0
    need=(solid&~V).astype(np.uint8)*255
    ys,xs=np.where(solid);y0,y1,x0,x1=max(0,ys.min()-6),min(H,ys.max()+7),max(0,xs.min()-6),min(W,xs.max()+7)
    c=cv2.inpaint(im[y0:y1,x0:x1],cv2.dilate(need,np.ones((3,3),np.uint8))[y0:y1,x0:x1],5,cv2.INPAINT_TELEA)
    keep=cv2.GaussianBlur(V.astype(np.float32),(0,0),1.)[y0:y1,x0:x1,None];keep=np.clip(keep*1.6-.3,0,1)
    c=c*(1-keep)+im[y0:y1,x0:x1]*keep
    # its own edge: the silhouette where it meets the sky and sand, the drawn line where something lies over it
    hid=np.clip(front*1.3,0,1);a=E*np.maximum(S,hid);a=a[y0:y1,x0:x1]
    r=np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8);cv2.imwrite(f'l_{k}.png',r);info[k]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
    front=np.maximum(front,sm(P[k],.8)*S)
json.dump(info,open('info.json','w'))
# the empty place he leaves behind
sh=poly([(535,565),(600,560),(650,572),(700,580),(790,598),(870,625),(900,688),(560,688),(552,650),(540,600)],7).astype(np.float32)/255
M=np.maximum(cv2.dilate(S,np.ones((13,13),np.uint8)),0);bg=im.astype(np.float32).copy();Mb=M>.03
hor=lambda x:325
f=im.astype(np.float32)
# rows: carry both sides across, following the slope of the dunes
def px(y,x0,x1):
    y=np.clip(y,1,H-3);k=int(y);t=y-k;return np.mean(f[k-1:k+2,x0:x1],(0,1))*(1-t)+np.mean(f[k:k+3,x0:x1],(0,1))*t
def cross(y,x0,x1,sl):
    n=x1-x0;o=np.zeros((n,3));kn=np.linspace(0,1,9);A=np.array([px(y-sl*t,x0-10,x0-2)*(1-t)+px(y+sl*(1-t),x1+2,x1+10)*t for t in kn]);
    for c in range(3):o[:,c]=np.interp(np.linspace(0,1,n),kn,A[:,c])
    return o
for y in range(80,600):
    xs=np.where(Mb[y])[0]
    if not len(xs):continue
    x0,x1=max(12,xs.min()-2),min(W-12,xs.max()+3)
    sl=17 if 200<y<262 else max(0,17*(1-(y-262)/40)) if y<302 else 0
    row=cross(y,x0,x1,sl);seg=slice(x0,x1);
    if y>=326:
        # fine grain of the sand, borrowed from beside him
        yo=y;y=y+62 if y<388 else y
        q0=728 if y<545 else 96;src=f[y,q0:q0+x1-x0]
        if len(src)==x1-x0:
            lo=cv2.GaussianBlur(f[y:y+1],(0,0),14)[0];ls=lo[q0:q0+x1-x0];row=row+(src-ls)*(.8 if yo<480 else .5)
        y=yo
    m=np.clip(cv2.GaussianBlur(M,(0,0),2)[y,seg]*1.6,0,1)[:,None];m[Mb[y,seg]]=1;bg[y,seg]=f[y,seg]*(1-m)+row*m
bg=np.clip(bg,0,255).astype(np.uint8)
hs=cv2.cvtColor(bg,cv2.COLOR_BGR2HSV);gm=((hs[...,0]>23)&(hs[...,0]<62)&(hs[...,1]>70)).astype(np.uint8);gm[:, :385]=0;gm[:,470:]=0;gm[:255]=0;gm[300:]=0;gm[:, :398]=0;gm=cv2.dilate(gm,np.ones((7,7),np.uint8));bg=cv2.inpaint(bg,gm*255,6,cv2.INPAINT_TELEA)
# the shadow: sand from the left of it, lit the same
sy,sx=np.where(sh>.02);y0,y1,x0,x1=sy.min(),sy.max()+1,sx.min(),sx.max()+1;dx=-(x1-x0)-10 if x0-(x1-x0)-10>90 else 90-x0
pat=bg[y0:y1,x0+dx:x1+dx].astype(np.float32);loP=cv2.GaussianBlur(pat,(0,0),22);tgt=np.zeros_like(pat)
for y in range(y0,y1):
    a=np.mean(bg[y,x0-26:x0-6],0);b=np.mean(bg[y,min(W-30,x1+6):min(W-4,x1+30)],0);t=np.linspace(0,1,x1-x0)[:,None];tgt[y-y0]=a*(1-t)+b*t
fill=tgt+(pat-loP)*.55;m=sh[y0:y1,x0:x1,None];b2=bg.astype(np.float32);b2[y0:y1,x0:x1]=b2[y0:y1,x0:x1]*(1-m)+fill*m;bg=np.clip(b2,0,255).astype(np.uint8)
s=cv2.GaussianBlur(bg,(0,0),1.2);e=cv2.GaussianBlur(cv2.dilate((M>.03).astype(np.float32)-cv2.erode((M>.03).astype(np.float32),np.ones((5,5))),np.ones((5,5))),(0,0),2)[...,None];bg=(bg*(1-e*.8)+s*e*.8).astype(np.uint8)
cv2.imwrite('bg.png',bg)
# sheet
T=np.full((560,1500,3),(90,200,60),np.uint8);x=0;y=0;rw=0
for k in F:
    l=cv2.imread(f'l_{k}.png',-1);h,w=l.shape[:2]
    if x+w>1500:x=0;y+=rw+6;rw=0
    if y+h>560:break
    a=l[...,3:]/255.;T[y:y+h,x:x+w]=T[y:y+h,x:x+w]*(1-a)+l[...,:3]*a;x+=w+8;rw=max(rw,h)
cv2.imwrite('sheet.png',np.vstack([cv2.resize(bg,(1500,672)),T]))
