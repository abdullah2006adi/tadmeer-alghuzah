"""props atlas (albedo + normal/rough) and ground detail textures. all painted here or resized from CC0 scans"""
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter,map_coordinates,uniform_filter1d
rng=np.random.default_rng(3);U='/mnt/user-data/uploads/UnrealProjects/'
def fn(h,w,b=2.0,lo=1,hi=1e9,seed=None,ax=1,ay=1):
    """tileable noise with a power-law spectrum, 0 mean, unit deviation. ax/ay stretch"""
    r=np.random.default_rng(seed if seed is not None else rng.integers(1<<30));f=np.fft.rfft2(r.normal(0,1,(h,w)));fy=np.fft.fftfreq(h)[:,None]*h/ay;fx=np.fft.rfftfreq(w)[None]*w/ax;k=np.hypot(fy,fx);k[0,0]=1;a=k**(-b/2.0*1.0)*(k>=lo)*(k<=hi);a[0,0]=0;x=np.fft.irfft2(f*a,(h,w));return x/x.std()
def lin(c):c=np.asarray(c,float)/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(l):l=np.clip(l,0,1);return np.where(l<=.0031308,l*12.92,1.055*l**(1/2.4)-.055)
hexc=lambda s:lin([int(s[i:i+2],16) for i in(1,3,5)])
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def nrm(h,s,wrap=True):
    """height (px units*s) → normal xy (GL, y up)"""
    p=(lambda a,d,ax:np.roll(a,d,ax)) if wrap else (lambda a,d,ax:np.concatenate([np.take(a,range(d,a.shape[ax]),ax),np.repeat(np.take(a,[-1],ax),d,ax)],ax) if d>0 else np.concatenate([np.repeat(np.take(a,[0],ax),-d,ax),np.take(a,range(0,a.shape[ax]+d),ax)],ax))
    dx=(p(h,-1,1)-p(h,1,1))*.5*s;dy=(p(h,-1,0)-p(h,1,0))*.5*s;l=np.sqrt(dx*dx+dy*dy+1);return -dx/l,dy/l
S=4096;ALB=np.zeros((S,S,3),np.float32);NX=np.zeros((S,S),np.float32);NY=np.zeros((S,S),np.float32);RO=np.full((S,S),.85,np.float32)
REG={}
def put(name,x,y,c,h=None,ns=1.0,ro=.85,n=None,wrap=False):
    H,W=c.shape[:2];ALB[y:y+H,x:x+W]=c
    if n is not None:NX[y:y+H,x:x+W],NY[y:y+H,x:x+W]=n
    elif h is not None:NX[y:y+H,x:x+W],NY[y:y+H,x:x+W]=nrm(h,ns,wrap)
    RO[y:y+H,x:x+W]=ro;REG[name]=[x/S,1-(y+H)/S,(x+W)/S,1-y/S]
def img(p,s,crop=None):
    i=Image.open(U+p);i.draft('RGB',(s*2,s*2));i=i.convert('RGB')
    if crop:w=i.width;i=i.crop([int(c*w) for c in crop])
    return np.asarray(i.resize((s,s),Image.LANCZOS))
G=lambda n:f'FruitBasket_Tools/downloads/{n}';C=lambda n:f'StreetCrossing/SourceAssets/Textures/{n}/T_{n}'
dust=hexc('#c9ab7f')
# ------------------------------------------------ burlap sandbag
n=1024;yy,xx=np.mgrid[0:n,0:n];wv=(np.sin(xx*2*np.pi/8)*.5+.5)*((yy//8)%2)+(np.sin(yy*2*np.pi/8)*.5+.5)*(1-(yy//8)%2);b=fn(n,n,2.2,2);c=hexc('#b49a70')[None,None]*(1+.10*b+.05*fn(n,n,1.2,16))[...,None]*(.80+.24*wv)[...,None]
fold=fn(n,n,2.4,3,40,ay=.45);dirt=sm(fn(n,n,2.0,2)+.6*fold,.2,1.8);c=c*(1-.33*dirt[...,None])+dirt[...,None]*.33*hexc('#7a603f');h=wv*1.0+fold*5+b*2
seam=np.exp(-((xx-70)/9.)**2)+np.exp(-((xx-954)/9.)**2);h+=seam*7+seam*2*np.sin(yy/5.);c*=(1-.22*seam)[...,None];put('bag',0,0,c,h,.55,.95,wrap=True)
# ------------------------------------------------ hesco: felt between wire mesh
m=1024;cell=m/14;fx=np.abs(((xx/cell+.5)%1)-.5)*cell;fy=np.abs(((yy/cell+.5)%1)-.5)*cell;wire=np.maximum(np.exp(-(fx/3.2)**2),np.exp(-(fy/3.2)**2));bul=(np.cos((xx/cell%1-.5)*np.pi)*np.cos((yy/cell%1-.5)*np.pi));f=fn(m,m,1.6,4);st=fn(m,m,1.8,2,ay=.18);c=hexc('#a8936c')[None,None]*(1+.07*f+.10*st)[...,None]*(.80+.22*bul)[...,None];d=sm(yy/m+.12*st,.62,1.1);c=c*(1-.45*d[...,None])+.45*d[...,None]*hexc('#8a6c47')
wc=hexc('#77736a')[None,None]*(1+.2*fn(m,m,1.5,3))[...,None];rst=sm(fn(m,m,1.6,3),.6,1.6)[...,None];wc=wc*(1-rst)+rst*hexc('#7b4a2a');sh=np.maximum(np.exp(-((fx)/6.5)**2),np.exp(-((fy)/6.5)**2));c=c*(1-.42*sh[...,None]);w=sm(wire,.45,.75)[...,None];c=c*(1-w)+wc*w;put('hesco',1024,0,c,bul*9+wire*7+f*1.2,.6,np.where(w[...,0]>.5,.55,.96))
g=lin(img(G('ph_brown_mud_dry_4k/brown_mud_dry_diff_4k.jpg'),1024,(0,0,.6,.6)))*np.array([1.35,1.28,1.15]);gb=np.asarray(Image.open(U+G('ph_brown_mud_dry_4k/brown_mud_dry_bump_4k.jpg')).convert('L').crop((0,0,2457,2457)).resize((1024,1024),Image.LANCZOS)).astype(float)/255;put('dirt',2048,0,g,gb*60,.6,.95)
# ------------------------------------------------ crate planks
def planks(w,h,k,base,seed):
    r=np.random.default_rng(seed);yy,xx=np.mgrid[0:h,0:w];o=np.zeros((h,w,3));H=np.zeros((h,w));ph=h/k
    for i in range(k):
        y0,y1=int(i*ph),int((i+1)*ph);q=fn(y1-y0,w,1.9,1,seed=seed*31+i,ax=.06);gr=fn(y1-y0,w,1.2,6,seed=seed*17+i,ax=.03);t=1+.12*r.normal();cc=base*t*np.array([1,1+.03*r.normal(),1+.05*r.normal()]);yy_=np.arange(y1-y0)[:,None]/(y1-y0);e=np.minimum(yy_,1-yy_)*(y1-y0);a=np.clip(1-np.exp(-e/3.),0,1);o[y0:y1]=cc[None,None]*(1+.13*q+.12*gr)[...,None]*(.25+.75*a)[...,None];H[y0:y1]=a*9+gr*1.0+q*1.2
    return o,H
c,h=planks(1024,1024,7,hexc('#a07b4d'),5)
for a in(0,1):
    p,q=planks(1024,124,1,hexc('#8f6b40'),9+a);y=0 if a==0 else 900;c[y:y+124]=p;h[y:y+124]=q+9;p,q=planks(1024,124,1,hexc('#96724a'),12+a);p=p.transpose(1,0,2);q=q.T;x=0 if a==0 else 900;c[:,x:x+124]=p;h[:,x:x+124]=q+11
yy,xx=np.mgrid[0:1024,0:1024]
for X in(62,962):
    for Y in(60,512,964):
        d=np.hypot(xx-X,yy-Y);k=np.exp(-(d/9)**4)[...,None];c=c*(1-k)+k*hexc('#4a4640');h-=6*np.exp(-(d/14)**2)
im=Image.new('L',(1024,1024),0);dr=ImageDraw.Draw(im);ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',96);dr.text((512,430),'7.62 x 39',font=ft,fill=255,anchor='mm');dr.text((512,560),'1200',font=ft,fill=255,anchor='mm');dr.rectangle((210,340,814,640),outline=255,width=10);st=np.asarray(im)/255.*sm(fn(1024,1024,1.3,6),-1.4,-.3);c=c*(1-.78*st[...,None])+.78*st[...,None]*hexc('#23221d');dd=sm(fn(1024,1024,2,2)+(yy/1024-.5)*1.4,.5,1.9)[...,None]*.4;c=c*(1-dd)+dd*dust*.75;put('crate',3072,0,c,h,.55,.86)
# ------------------------------------------------ containers: paint, rust runs, dust
def cont(w,h,base,seed,name,x,y,door=False,txt=''):
    yy,xx=np.mgrid[0:h,0:w];a=fn(h,w,2,2,seed=seed);b=fn(h,w,1.4,8,seed=seed+1);run=fn(h,w,1.7,3,seed=seed+2,ay=.05);c=base[None,None]*(1+.07*a+.04*b)[...,None];fade=sm(1-yy/h+.15*a,.55,1.15)[...,None];c=c*(1-.30*fade)+.30*fade*(base*.4+.35)
    im=Image.new('L',(w,h),0)
    if txt:
        d=ImageDraw.Draw(im);d.text((w*.5,h*.42),txt,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(h*.30)),fill=255,anchor='mm')
        t=np.asarray(im)/255.*sm(b,-1.5,-.4);c=c*(1-.8*t[...,None])+.8*t[...,None]*hexc('#d9d5c8')
    if door:
        for u in(.13,.36,.64,.87):k=np.exp(-((xx/w-u)/.010)**2);c=c*(1-.55*k[...,None])+.55*k[...,None]*hexc('#8a857a')
        k=np.exp(-((xx/w-.5)/.006)**2);c*=(1-.8*k)[...,None]
    r=sm(b*.8+run*.9+1.1*np.exp(-(yy/h)/.05)+1.3*np.exp(-(1-yy/h)/.06),1.55,2.5)[...,None];ru=hexc('#6e3d20')[None,None]*(1+.25*b)[...,None];c=c*(1-r)+ru*r;s=sm(run,.7,2.4)[...,None]*.35;c=c*(1-s)+s*hexc('#7c5232');d=sm(yy/h+.10*a,.72,1.12)[...,None]*.6;c=c*(1-d)+d*dust*.8;put(name,x,y,c,b*1.2-r[...,0]*2,.5,np.clip(.55+.3*r[...,0]+.25*d[...,0],0,1))
cont(2048,512,hexc('#2f5f7d'),21,'cBlue',0,1024,txt='QASR 4471');cont(2048,512,hexc('#5d6440'),24,'cOlive',0,1536,txt='');cont(2048,512,hexc('#8c3f27'),27,'cRed',2048,1024,txt='')
cont(512,512,hexc('#2f5f7d'),31,'dBlue',2048,1536,True);cont(512,512,hexc('#5d6440'),34,'dOlive',2560,1536,True);cont(512,512,hexc('#8c3f27'),37,'dRed',3072,1536,True);cont(512,512,hexc('#5a5750'),40,'steel',3584,1536)
# ------------------------------------------------ concrete and plaster (scans)
k=lin(img(C('asphalt_04')+'_D.jpg',2048))[:1024]*np.array([1.32,1.24,1.08]);i=Image.open(U+C('asphalt_04')+'_N.jpg').convert('RGB').resize((2048,2048),Image.LANCZOS);nn=np.asarray(i).astype(float)[:1024]/127.5-1;yy,xx=np.mgrid[0:1024,0:2048];a=fn(1024,2048,2,2);run=fn(1024,2048,1.7,4,ay=.06);k=k*(1+.09*a)[...,None]*(1-.22*sm(run,.6,2.2))[...,None];d=sm(yy/1024+.10*a,.70,1.1)[...,None]*.55;k=k*(1-d)+d*dust*.75
holes=np.zeros((1024,2048))
for _ in range(70):
    x,y,r=rng.uniform(0,2048),rng.uniform(0,1024),rng.uniform(4,15);holes=np.maximum(holes,np.exp(-(np.hypot(xx-x,yy-y)/r)**4))
k=k*(1-.45*holes)[...,None]+.0;hx,hy=nrm(-holes*9+a*2,.6);put('conc',0,2048,k,n=(np.clip(nn[...,0]*1.1+hx,-.9,.9),np.clip(-nn[...,1]*1.1+hy,-.9,.9)),ro=.9)
p=lin(img(C('painted_plaster_wall')+'_D.jpg',1024))*np.array([1.30,1.14,.86])*1.15;a=fn(1024,1024,2,2);run=fn(1024,1024,1.7,4,ay=.06);yy,xx=np.mgrid[0:1024,0:1024];p=p*(1+.07*a)[...,None]*(1-.25*sm(run,.7,2.3))[...,None];d=sm(yy/1024+.1*a,.72,1.1)[...,None]*.6;p=p*(1-d)+d*dust*.7;put('plaster',2048,2048,p,a*2,.4,.92)
# façade of the low barracks: door, windows with shutters, air-conditioners, pipe
f=p[::1].copy();h=a*2.;im=Image.new('RGB',(1024,1024));d=ImageDraw.Draw(im);M=Image.new('L',(1024,1024),0);dm=ImageDraw.Draw(M)
def rect(x0,y0,x1,y1,col):d.rectangle((x0,y0,x1,y1),fill=tuple(int(v) for v in srgb(hexc(col))*255));dm.rectangle((x0,y0,x1,y1),fill=255)
for x in(70,330,770):rect(x,330,x+170,590,'#6b6558');rect(x+10,340,x+160,580,'#1d252b');rect(x+82,340,x+88,580,'#6b6558');rect(x-10,592,x+180,612,'#8c8676')
rect(565,300,715,1000,'#5b5f4a');rect(577,312,703,990,'#4b5040');rect(600,360,680,480,'#1c2328')
for x in(110,820):rect(x,650,x+110,740,'#b9b5a8');rect(x+8,658,x+70,732,'#3c3c3a')
rect(0,0,1023,44,'#77705f');o=np.asarray(im)/255.;mk=np.asarray(M)[...,None]/255.;f=f*(1-mk)+lin(o*255)*mk*(1+.12*fn(1024,1024,1.6,3))[...,None];drip=np.zeros((1024,1024));
for x in(70,330,770):drip[612:,x:x+170]=np.maximum(drip[612:,x:x+170],(np.exp(-np.arange(412)/130.)[:,None]*(.5+.5*fn(412,170,1.4,3,ay=.08))))
f=f*(1-.35*np.clip(drip,0,1))[...,None];put('facade',3072,2048,f,h+mk[...,0]*6,.4,np.where(mk[...,0]>.5,.45,.92))
# ------------------------------------------------ barrels
def barrel(base,seed,name,y):
    w,h=1024,512;yy,xx=np.mgrid[0:h,0:w];a=fn(h,w,2,2,seed=seed);b=fn(h,w,1.4,8,seed=seed+1);run=fn(h,w,1.7,4,seed=seed+2,ay=.06);c=base[None,None]*(1+.09*a+.05*b)[...,None];r=sm(b*.8+run*.8+.9*a,1.0,2.2)[...,None];c=c*(1-r)+r*hexc('#6d3c1f')*(1+.3*b)[...,None];rib=np.exp(-((yy/h-.345)/.012)**2)+np.exp(-((yy/h-.655)/.012)**2)+np.exp(-((yy/h-.012)/.014)**2)+np.exp(-((yy/h-.988)/.014)**2);c*=(1+.18*rib)[...,None];d=sm(yy/h+.1*a,.78,1.15)[...,None]*.6;c=c*(1-d)+d*dust*.75;put(name,0,y,c,rib*8+b*.8-r[...,0]*1.5,.5,np.clip(.42+.4*r[...,0]+.2*d[...,0],0,1))
barrel(hexc('#8e2f1c'),51,'bRed',3072);barrel(hexc('#2d4b63'),55,'bBlue',3584)
# ------------------------------------------------ hangar sheet and doors
w=1024;yy,xx=np.mgrid[0:w,0:w];cor=np.sin(xx*2*np.pi/32);a=fn(w,w,2,2);b=fn(w,w,1.4,8);run=fn(w,w,1.7,4,ay=.05);c=hexc('#a7a394')[None,None]*(1+.06*a+.09*cor+.04*b)[...,None];ln=np.exp(-((yy%256)/3.)**2);c*=(1-.35*ln)[...,None];r=sm(run+.5*b+1.2*ln,1.3,2.6)[...,None];c=c*(1-r)+r*hexc('#7d4a2a');put('sheet',1024,3072,c,cor*5+b,.5,.62)
c=c*np.array([.82,.86,.80]);
for x in range(0,1024,170):k=np.exp(-((xx-x)/5.)**2);c*=(1-.55*k)[...,None]
k=((yy>380)&(yy<470));c=np.where(k[...,None],hexc('#b98f2e')[None,None]*(1+.1*a)[...,None]*np.where(((xx+yy)//60)%2,1,.12)[...,None],c);put('hdoor',2048,3072,c,cor*5+b,.5,.62)
# ------------------------------------------------ flat swatches 4×4 of 256
sw=[('dark','#26241f',.8),('black','#0d0d0d',.6),('white','#d8d4c8',.7),('red','#9c2a1c',.6),('glass','#1b2b36',.08),('canvas','#8b8560',.95),('tent','#7c7650',.95),('wood','#7a5a37',.9),('steelL','#8d8a80',.5),('yellow','#c69a2c',.7),('rubber','#1a1917',.9),('rope','#a5916a',.95),('sandy','#c3a478',.95),('orange','#c4581d',.6),('greenD','#3c4630',.8),('grey','#6d6a62',.8)]
for i,(nme,col,ro) in enumerate(sw):
    a=fn(256,256,2,2,seed=90+i);b=fn(256,256,1.2,6,seed=120+i);put(nme,3072+(i%4)*256,3072+(i//4)*256,hexc(col)[None,None]*(1+.09*a+.05*b)[...,None],a*1.5+b,.4,ro)
import json;json.dump(REG,open('reg.json','w'))
Image.fromarray((srgb(ALB)*255+.5).astype(np.uint8)).save('atlas_c.png');Image.fromarray(np.stack([(NX*.5+.5),(NY*.5+.5),RO],-1).clip(0,1).__mul__(255).__add__(.5).astype(np.uint8)).save('atlas_n.png')
# ------------------------------------------------ ground details, tileable
def det(c,n,hgt,out,q=82):
    c=c/c.reshape(-1,3).mean(0)*.5;Image.fromarray((np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save(out+'_c.webp',quality=q,method=6);Image.fromarray(np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,hgt],-1).clip(0,1).__mul__(255).__add__(.5).astype(np.uint8)).save(out+'_n.webp',quality=86,method=6)
def flat(c,s=90):l=np.stack([gaussian_filter(c[...,i],s,mode='wrap') for i in range(3)],-1);return c/l*l.reshape(-1,3).mean(0)
c=flat(lin(img(G('ph_dirt_floor_2k/dirt_floor_diff_2k.jpg'),1024)));n=np.asarray(Image.open(U+G('ph_dirt_floor_2k/dirt_floor_nor_gl_2k.jpg')).convert('RGB').resize((1024,1024),Image.LANCZOS))/127.5-1;c=c.mean(-1,keepdims=True)*.55+c*.45;det(c,n*1.25,c.mean(-1)/c.mean()*.4,'g_sand')
c=flat(lin(img(G('ph_brown_mud_dry_4k/brown_mud_dry_diff_4k.jpg'),1024)));n=np.asarray(Image.open(U+G('ph_brown_mud_dry_4k/brown_mud_dry_nor_gl_4k.jpg')).convert('RGB').resize((1024,1024),Image.LANCZOS))/127.5-1;hg=np.asarray(Image.open(U+G('ph_brown_mud_dry_4k/brown_mud_dry_bump_4k.jpg')).convert('L').resize((1024,1024),Image.LANCZOS))/255.;det(c.mean(-1,keepdims=True)*.4+c*.6,n,hg,'g_grav')
c=flat(lin(img(C('asphalt_02')+'_D.jpg',1024)),60);n=np.asarray(Image.open(U+C('asphalt_02')+'_N.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS))/127.5-1;n=n*np.array([1,-1,1]);det(c,n,np.full((1024,1024),.5),'g_asph')
import os;print({f:os.path.getsize(f)//1024 for f in os.listdir('.') if f.endswith(('.webp','.png'))})
Image.open('atlas_c.png').resize((1400,1400),Image.LANCZOS).save('/tmp/atlas.jpg',quality=85)
