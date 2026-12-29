import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G,distance_transform_edt as edt
r=np.random.default_rng(9);N=2048;X0,X1,Z0,Z1=-44,28,-66,18;x=X0+(np.arange(N)+.5)/N*(X1-X0);z=Z0+(np.arange(N)+.5)/N*(Z1-Z0);X,Z=np.meshgrid(x,z);px=N/78.
def fb(s0,o=6,g=.62):
    a=np.zeros((N,N))
    for k in range(o):s=max(.6,s0/2**k);b=G(r.normal(size=(N,N)),s);a+=b/b.std()*g**k
    return(a-a.mean())/a.std()
B=np.zeros((N,N),bool)
for a,b,c,d in((-17,-4,-17,-5),(-38,-17,-17,-5),(-38,-9,3,24),(-9,6,13,26),(6,26,13,26),(13,28,-6,13),(9,24,-28,-6),(-15,-4,-38,-17),(-15,-5,-60,-38),(9,22,-58,-28),(-17,-3.2,-5,-2.6),(4.2,9,-12.5,-4.2)):B|=(X>a)&(X<b)&(Z>c)&(Z<d)
D=edt(~B,sampling=((Z1-Z0)/N,(X1-X0)/N));n1,n2,n3=fb(90),fb(34),fb(12,4)
pv=.56+.17*n1+.10*n2;sq=np.exp(-(np.maximum(np.abs(X-1)-8,0)**2+np.maximum(np.abs(Z-4)-7,0)**2)/8);pv+=.10*sq;pv-=.10*((X<-10)&(np.abs(Z+1)<4.2));pv-=.16*np.exp(-D/.5)
sd=.27+.13*fb(70)+.08*n3+.62*np.exp(-np.maximum(D-.05,0)/(.38+.16*np.clip(n2,-1,2)))
tr=sum(np.exp(-((X-c-.35*np.sin(Z*.11)-.05*n2)/.17)**2) for c in(.6,2.2,4.3,5.9))*(Z<-12.2);sd-=.22*tr*(.6+.4*n1);pv+=.05*tr
st=np.clip(.10*fb(26)-.06,0,1)
def blot(cx,cz,rad,k):
    global st
    d=np.hypot(X-cx,Z-cz)/rad+.28*n3+.2*n2;st=np.maximum(st,k*np.clip(1.25-d,0,1))
for c in((-22.6,-1.7,1.1,.85),(-22.0,.7,.7,.7),(4.9,-3.2,.8,.5),(-1.3,11.6,.9,.6),(9.6,11.9,.8,.45),(3.2,-24,1.3,.7),(1.2,-33,1.0,.6),(-7.6,9.8,.8,.4),(11.9,8,1.0,.45),(5.2,1.5,.7,.35),(-12.8,1.2,.9,.4)):blot(*c)
for cx,cz in((-13.2,-3),(-3.8,-13.1),(-13.8,2.7),(-8.8,9.2),(-1.5,12.7),(10,12.7),(12.8,4.6)):blot(cx,cz,.45,.6)
M=np.clip(np.stack([pv,sd,st],-1),0,1);Image.fromarray((M*255).astype(np.uint8)).save('/mnt/user-data/outputs/studio/gmask.png')
