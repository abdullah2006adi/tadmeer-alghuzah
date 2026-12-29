"""muzzle flash atlas: jets and core filmed in Unreal, arranged round the barrel axis; stored as sqrt(linear/6), black = nothing"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
rng=np.random.default_rng(11);C=512
def jet(p,k):
    a=np.asarray(Image.open(f'flash/{p}_FinalImage_{k:04d}.png').convert('RGBA')).astype(np.float32)/255
    l=(a[...,:3].mean(-1)/.6)**1.5*a[...,3]
    ys,xs=np.where(a[...,3]>.05);cx=np.median(xs[ys>ys.max()-6]);y1=ys.max();h=y1-ys.min();return l,cx,y1,h
J={(p,k):jet(p,k) for p in('M0','M1','M2') for k in(6,7,8,9,10,11,12)}
core=np.asarray(Image.open('flash/B2_FinalImage_0004.png').convert('RGBA')).astype(np.float32)/255;core=core[...,:3].mean(-1)*core[...,3];ys,xs=np.where(core>.05);ccx,ccy,cs=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2,(xs.max()-xs.min())/2
yy,xx=np.mgrid[0:C,0:C];X=(xx+.5)/C*2-1;Y=1-(yy+.5)/C*2;R=np.hypot(X,Y);TH=np.arctan2(Y,X)
def ramp(t):
    t=np.clip(t,0,None)[...,None];return np.array([1.0,.27,.045])*t**1.15*1.5+np.array([.0,.62,.16])*np.clip(t-.42,0,None)**1.15+np.array([0,.1,.8])*np.clip(t-1.05,0,None)
cells=[]
for v in range(8):
    n=[4,5,3,5,4,6,3,5][v];a0=rng.uniform(0,6.28);E=np.zeros((C,C),np.float32)
    for i in range(n):
        p,k=list(J)[rng.integers(len(J))];l,cx,y1,h=J[(p,k)];ang=a0+6.283*i/n+rng.uniform(-.28,.28);L=rng.uniform(.55,.98)*(1.0 if i%2 else .8);w=rng.uniform(.30,.44)
        u=X*np.cos(ang)+Y*np.sin(ang);s=-X*np.sin(ang)+Y*np.cos(ang)
        sy=y1-u/L*h;tp=np.clip(1.12-u/L,.06,1.2)**.8;sx=cx+s/(L*w*tp)*h*(.25+.75*np.clip(u/L,0,1))*(1 if rng.random()<.5 else -1);m=map_coordinates(l,[sy,sx],order=1,mode='constant')
        m=gaussian_filter(m,2.2)*.75+gaussian_filter(m,8)*.7;E+=m*np.clip(1.1-(u/L)*.98,0,1)**1.3*1.5*np.clip(u/.06+.5,0,1)
    cr=.185*rng.uniform(.85,1.2);c=map_coordinates(core,[ccy-Y/cr*cs,ccx+X/cr*cs],order=1,mode='constant');c=gaussian_filter(c,5)
    E=E+c*.75+1.5*np.exp(-(R/.085)**2)+.42*np.exp(-(R/.20)**2)+.075*np.exp(-(R/.45)**2)
    E*=np.clip((1-R)/.16,0,1);cells.append(np.clip(ramp(E*1.05),0,6))
A=np.zeros((C*2,C*4,3),np.float32)
for i,c in enumerate(cells):A[(i//4)*C:(i//4+1)*C,(i%4)*C:(i%4+1)*C]=c
u=(np.sqrt(np.clip(A/6,0,1))*255+.5).astype(np.uint8);im=Image.fromarray(u);im.save('out/flash.webp',quality=84,method=6);im.resize((1024,512),Image.LANCZOS).save('out/flash_s.webp',quality=82,method=6)
t=A*1.1;t=t/(1+t*.5);Image.fromarray((np.clip(t,0,1)**(1/2.2)*255).astype(np.uint8)).resize((1600,800)).save('/tmp/flash.jpg',quality=88)
import os;print(os.path.getsize('out/flash.webp')//1024)
