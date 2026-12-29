"""dirt, water streaks, broken plaster and repair patches for every wall, one sheet for all walls"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G,gaussian_filter1d as G1
def make(FACS,HI,out,ppm=36,W=4096):
    r=np.random.default_rng(21);R={};x=y=rowh=0;L=sorted(FACS,key=lambda f:-(f.H+1.9))
    for f in L:
        w,h=int((f.W+.8)*ppm),int((f.H+1.9)*ppm)
        if x+w+8>W:x=0;y+=rowh+8;rowh=0
        R[f.name]=(x,y,w,h);x+=w+8;rowh=max(rowh,h)
    Hh=int(np.ceil((y+rowh)/256)*256);S=np.zeros((Hh,W,4),np.float32);S[...,2]=.5
    def fb(h,w,s0,o=6,g=.6):
        a=np.zeros((h,w))
        for k in range(o):s=max(.6,s0/2**k);a+=G(r.normal(size=(h,w)),s)*s*g**k*2
        return(a-a.mean())/a.std()
    for f in L:
        x,y,w,h=R[f.name];t=(h-1-np.arange(h))[:,None]/ppm-.05;s=np.arange(w)[None]/ppm-.4;T=np.broadcast_to(t,(h,w));S_=np.broadcast_to(s,(h,w));n=fb(h,w,2.2*ppm);n2=fb(h,w,.6*ppm,5,.7);n3=fb(h,w,.18*ppm,4,.75);gb=getattr(f,'base',0)
        # broken plaster: near the ground, under the roof edge, at the corners, and a few free patches
        edge=np.minimum(S_,f.W-S_);b=.62*np.exp(-np.maximum(T,0)/.55)*(gb<.1)+.42*np.exp(-np.abs(f.H-T)/.35)+.38*np.exp(-np.maximum(edge,0)/.28);dm=.10+.135*n+.09*n2+.05*n3+b*(.45+.42*fb(h,w,1.1*ppm,4))
        for a,b_,c,d in f.holes:dq=np.maximum(np.maximum(a-S_,S_-b_),np.maximum(c-T,T-d));dm+=.13*np.exp(-np.maximum(dq,0)/.16)*(n2>.2)
        # dirt
        g=.16+.07*n+.05*n2+.62*np.exp(-np.maximum(T,0)/np.clip(.34+.12*n,.08,.9))*(gb<.1)
        def streak(s0,s1,t0,k,ln,fine=1.6):
            nonlocal g
            m=(s[0]>=s0)&(s[0]<=s1);c=G1(r.normal(size=w),fine)+.8*G1(r.normal(size=w),fine*4);c/=c.std();a=np.clip(c-.1,0,2.2)*m;a=G1(a,.8);le=ln*np.clip(.55+.6*G1(r.normal(size=w),fine*3)/.2*.3,.2,1.8);dt=t0-T;g=g+np.where(dt>0,k*a[None]*np.exp(-np.maximum(dt,0)/le[None])*np.clip(dt/.06,0,1),0)
        for m in f.marks:
            if m[0]=='sill':streak(m[1],m[2],m[3],.33,.95)
            elif m[0]=='ledge':streak(m[1],m[2],m[3],.20,.75,2.2)
            elif m[0]=='ac':streak(m[1]+.05,m[2]-.05,m[3]+.25,.5,1.5,1.2)
            elif m[0]=='sign':streak(m[1],m[2],m[3],.2,.6)
            elif m[0]=='pipe':streak(m[1],m[2],f.H,.25,3.0)
        tint=.5+.085*n+.05*fb(h,w,4*ppm,3);pt=np.zeros((h,w))
        for _ in range(int(f.W*f.H/26)+1):
            a,b_=r.uniform(0,f.W),r.uniform(.4,f.H);p,q=r.uniform(.35,1.3),r.uniform(.25,.9);e=np.maximum(np.abs(S_-a)/p,np.abs(T-b_)/q)+.10*n2;pt=np.maximum(pt,np.clip((1-e)*5,0,1)*r.uniform(.45,1))
        S[y:y+h,x:x+w]=np.clip(np.stack([dm,g,tint+.3*pt,pt*0],-1),0,1)
    Image.fromarray((S[...,:3]*255+.5).astype(np.uint8),'RGB').save(out)
    # uv1 of the film mesh: facade metres -> sheet
    A=[R[f.name] for f in FACS]
    for k,e in HI.items():
        for i,u in enumerate(e[3]):
            j=np.round(u[:,0]/1000).astype(int)
            if not j.any():continue
            fi=j[0]-1;x,y,w,h=A[fi];s=u[:,0]-1000*(fi+1);t=u[:,1];e[3][i]=np.stack([(x+(s+.4)*ppm)/W,1-(y+h-(t+.05)*ppm)/Hh],1)
    return R,(W,Hh)
