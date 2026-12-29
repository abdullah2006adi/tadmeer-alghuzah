"""frames → flipbook atlas (premultiplied colour, own crop per frame) + json"""
import sys,json,numpy as np
from PIL import Image
def load(pat,i): return np.asarray(Image.open(pat%i).convert('RGBA')).astype(np.float32)/255
def build(pat,frames,cols,rows,cell,out,mode='square',q=82,world=1.0,keep=None,grow=1.06,fmt='webp',fixed=False,fadeout=0):
    N=len(frames);ims=[load(pat,i) for i in frames];H,W=ims[0].shape[:2]
    bx=[]
    for im in ims:
        a=im[...,3]>0.02
        if a.sum()<20: bx.append(None);continue
        ys,xs=np.where(a);bx.append((xs.min(),xs.max()+1,ys.min(),ys.max()+1))
    good=[b for b in bx if b];first=good[0];bx=[b or first for b in bx]
    B=np.array(bx,float);cx=(B[:,0]+B[:,1])/2;cy=(B[:,2]+B[:,3])/2;s=np.maximum(B[:,1]-B[:,0],B[:,3]-B[:,2])*grow
    if fixed: s[:]=s.max();cx[:]=(B[:,0].min()+B[:,1].max())/2;cy[:]=(B[:,2].min()+B[:,3].max())/2
    else:
        k=np.array([1,2,3,2,1.]);k/=k.sum()
        for v in (cx,cy): v[:]=np.convolve(np.pad(v,2,'edge'),k,'valid')
        m=np.pad(s,2,'edge');s=np.array([max(np.convolve(m,k,'valid')[i],s[i]) for i in range(N)])
    A=np.zeros((rows*cell,cols*cell,4),np.uint8);meta=[]
    for n,im in enumerate(ims):
        S=s[n];x0,y0=cx[n]-S/2,cy[n]-S/2;u8=(im*255+.5).astype(np.uint8)
        pads=[Image.fromarray(u8[...,c]).transform((cell,cell),Image.AFFINE,(S/cell,0,x0,0,S/cell,y0),Image.BICUBIC if S<cell*1.5 else Image.BILINEAR) for c in range(4)] if S<=cell*1.5 else None
        if pads is None:
            P=Image.new('RGBA',(int(np.ceil(S))+2,)*2,(0,0,0,0)); src=Image.fromarray(u8,'RGBA');
            chans=[]
            for c in range(4):
                q0=Image.new('L',(int(np.ceil(S)),)*2,0);q0.paste(src.getchannel(c),(-int(round(x0)),-int(round(y0))));chans.append(q0.resize((cell,cell),Image.LANCZOS))
            pads=chans
        t=np.stack([np.asarray(p) for p in pads],-1).copy();e=2;t[:e]=0;t[-e:]=0;t[:,:e]=0;t[:,-e:]=0
        if fadeout and n>=N-fadeout: t=(t*((N-n)/(fadeout+1))).astype(np.uint8)
        r,c=divmod(n,cols);A[r*cell:(r+1)*cell,c*cell:(c+1)*cell]=t
        meta.append([round((cx[n]-W/2)/W,4),round((H/2-cy[n])/H,4),round(S/W,4)])
    im=Image.fromarray(A,'RGBA')
    # keep colour under transparent texels: premultiplied so black is right
    im.save(out+'.webp',quality=q,alpha_quality=90,method=5,exact=True)
    json.dump({'cols':cols,'rows':rows,'n':N,'f':meta},open(out+'.json','w'),separators=(',',':'))
    import os;print(out,A.shape,os.path.getsize(out+'.webp')//1024,'KB',meta[0],meta[-1]);return meta
