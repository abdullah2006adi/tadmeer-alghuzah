import numpy as np,json,os
from PIL import Image,ImageFilter
from atlas import build,load
B='boom/';F='flash/'
build(B+'A_FinalImage_%04d.png',list(range(1,64))+[63],8,8,512,'out/boomA',q=78,fadeout=10)
build(F+'B2_FinalImage_%04d.png',list(range(1,64))+[63],8,8,512,'out/boomB',q=78,fadeout=8)
def loop(pat,frames,x,crop,cell,cols,rows,out,q=78,top=0.25,bottom=0.0,side=0.0):
    """fixed window, cross-faded loop. frames has rows*cols+x entries"""
    n=cols*rows;assert len(frames)==n+x,(len(frames),n,x)
    ims=[load(pat,i) for i in frames];h,w=ims[0].shape[:2];x0,y0,x1,y1=[int(v*w) for v in crop];ims=[i[y0:y1,x0:x1] for i in ims];H,W=ims[0].shape[:2]
    out_=[]
    for k in range(n):
        im=ims[k+x] if k<n-x else None
        if k>=n-x:
            u=(k-(n-x)+1)/(x+1);im=ims[k+x]*(1-u)+ims[k-(n-x)]*u
        out_.append(im)
    g=np.ones((H,W),np.float32);yy=np.linspace(0,1,H)[:,None];xx=np.linspace(0,1,W)[None]
    if top:g*=np.clip(yy/top,0,1)**1.3
    if bottom:g*=np.clip((1-yy)/bottom,0,1)
    if side:g*=np.clip(xx/side,0,1)*np.clip((1-xx)/side,0,1)
    A=np.zeros((rows*cell[1],cols*cell[0],4),np.uint8)
    for k,im in enumerate(out_):
        u8=(np.clip(im*g[...,None],0,1)*255+.5).astype(np.uint8);t=np.stack([np.asarray(Image.fromarray(u8[...,c]).resize(cell,Image.LANCZOS)) for c in range(4)],-1).copy();t[:1]=0;t[-1:]=0;t[:,:1]=0;t[:,-1:]=0
        r,c=divmod(k,cols);A[r*cell[1]:(r+1)*cell[1],c*cell[0]:(c+1)*cell[0]]=t
    Image.fromarray(A,'RGBA').save(out+'.webp',quality=q,alpha_quality=88,method=5,exact=True);json.dump({'cols':cols,'rows':rows,'n':n},open(out+'.json','w'));print(out,A.shape,os.path.getsize(out+'.webp')//1024,'KB')
loop(F+'S_FinalImage_%04d.png',list(range(116,260,2)),8,(0.28,0.0,0.78,0.76),(256,384),8,8,'out/column',top=0.45,side=0.06)
loop(B+'G_FinalImage_%04d.png',list(range(40,120,2)),8,(0.0,0.30,1.0,0.72),(512,216),4,8,'out/flames',top=0.5,side=0.12)
build(B+'F_FinalImage_%04d.png',[1,2,3,4,5,6,7,8,10,12,14,17,20,24,28,33,38,43,47],5,4,384,'out/dust',q=76,fixed=True)
build(B+'A2_FinalImage_%04d.png',list(range(18,63,3))+[63],4,4,256,'out/puff',q=76,fadeout=0)
