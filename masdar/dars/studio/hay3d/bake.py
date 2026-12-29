"""photos -> picture sheets. every texel knows its place in the town; it takes its colour from the photos that see it best"""
import numpy as np,json,pickle,time,sys,cv2,os,glob
from numba import njit
from scipy.ndimage import distance_transform_edt
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
from exr import read
D=pickle.load(open('/home/claude/town/town.pkl','rb'));V=json.load(open('/home/claude/town/views.json'))+json.load(open('/home/claude/town/views3.json'));PK=np.load('/home/claude/town/pack.npy');K=np.load('/home/claude/town/packk.npy');S=4096;LO,CH=D['LO'],D['CH'];t0=time.time();say=lambda *a:print(round(time.time()-t0,1),*a,flush=True)
GR=sorted({c['group'] for c in CH});gi={g:i for i,g in enumerate(GR)}
n=len(LO);c=np.array([l[0] for l in LO]);P=np.array([l[1] for l in LO]);N=np.array([l[2] for l in LO]);CC=np.array([l[3] for l in LO]);W=np.array([(k['w'],k['h']) for k in CH]);cg=np.array([gi[k['group']] for k in CH])
q=PK[c];XY=np.empty((n,3,2));XY[...,0]=q[:,1,None]+.5+CC[...,0]/W[c][:,0,None]*(q[:,3,None]-1);XY[...,1]=q[:,2,None]+.5+(1-CC[...,1]/W[c][:,1,None])*(q[:,4,None]-1);XY[...,0]=np.clip(XY[...,0],q[:,1,None]+.5,q[:,1,None]+q[:,3,None]-.5);XY[...,1]=np.clip(XY[...,1],q[:,2,None]+.5,q[:,2,None]+q[:,4,None]-.5);SH=q[:,0].astype(int)
np.savez('/home/claude/town/lo_uv.npz',XY=XY,SH=SH)
@njit(cache=True)
def rast(XY,SH,P,N,g,s,PO,NO,GO):
    S=PO.shape[0];ZO=np.full((S,S),np.float32(-1e9))
    for i in range(len(XY)):
        if SH[i]!=s:continue
        x0,y0,x1,y1,x2,y2=XY[i,0,0],XY[i,0,1],XY[i,1,0],XY[i,1,1],XY[i,2,0],XY[i,2,1];d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9:continue
        e=.62*max(np.hypot(x1-x0,y1-y0),np.hypot(x2-x1,y2-y1),np.hypot(x0-x2,y0-y2))/abs(d);a0=int(max(0,np.floor(min(x0,x1,x2)-.7)));a1=int(min(S-1,np.ceil(max(x0,x1,x2)+.7)));b0=int(max(0,np.floor(min(y0,y1,y2)-.7)));b1=int(min(S-1,np.ceil(max(y0,y1,y2)+.7)))
        for y in range(b0,b1+1):
            for x in range(a0,a1+1):
                X,Y=x+.5,y+.5;w1=((X-x0)*(y2-y0)-(x2-x0)*(Y-y0))/d;w2=((x1-x0)*(Y-y0)-(X-x0)*(y1-y0))/d;w0=1-w1-w2;m=min(w0,w1,w2)
                if m<-e:continue
                if m<-.02 and GO[y,x]>=0:continue
                if m<0:w0=max(w0,0);w1=max(w1,0);w2=max(w2,0);s_=w0+w1+w2;w0/=s_;w1/=s_;w2/=s_
                # pieces that stand in front of the wall share its picture: the front one wins
                z=0.0
                for k in range(3):z+=(w0*P[i,0,k]+w1*P[i,1,k]+w2*P[i,2,k])*N[i,0,k]
                if GO[y,x]>=0 and z<ZO[y,x]+1e-4:continue
                for k in range(3):PO[y,x,k]=w0*P[i,0,k]+w1*P[i,1,k]+w2*P[i,2,k];NO[y,x,k]=w0*N[i,0,k]+w1*N[i,1,k]+w2*N[i,2,k]
                GO[y,x]=g[i];ZO[y,x]=z
SC={}
def scene(show):
    k=tuple(sorted(show))
    if k not in SC:
        m=np.isin(cg[c],[gi[g] for g in k if g in gi]);p=P[m].reshape(-1,3);SC[k]=RayMeshIntersector(trimesh.Trimesh(p,np.arange(len(p)).reshape(-1,3),process=False)) if m.any() else None
    return SC[k]
def cam(v):
    d=np.array(v['dir']);r=np.cross(d,[0,1,0]);r/=np.linalg.norm(r);return np.array(v['pos']),d,r,np.cross(r,d)
MEAN={};ONLY=[int(x) for x in sys.argv[2:] if x.isdigit()] or[0,1,2]
def main(src,out,POW=14):
    F={}
    for f in glob.glob(src+'/*.exr'):F[os.path.basename(f)[:-4]]=f
    idx={};cnt={}
    for v in V:i=cnt.get(v['cls'],0);cnt[v['cls']]=i+1;v['file']=F.get(f"{v['cls']}_PathTracer_{i:04d}")
    dens={};[dens.setdefault(k['group'],[]).append(k['dens']*K[i]) for i,k in enumerate(CH) if K[i]>0]
    for s in ONLY:
        PO=np.zeros((S,S,3),np.float32);NO=np.zeros((S,S,3),np.float32);GO=np.full((S,S),-1,np.int16);rast(XY,SH,P,N,cg[c],s,PO,NO,GO);NO/=np.linalg.norm(NO,axis=2)[...,None]+1e-9;ys,xs=np.nonzero(GO>=0);p=PO[ys,xs];nn=NO[ys,xs];g=GO[ys,xs];say('sheet',s,'texels',len(ys))
        C=np.zeros((len(ys),3),np.float32);Wt=np.zeros(len(ys),np.float32);C2=np.zeros_like(C);W2=np.zeros(len(ys),np.float32)
        for v in V:
            if not v['file']:continue
            sel=np.isin(g,[gi[k] for k in v['show'] if k in gi]);o,d,r,u=cam(v);f=-(nn@d);sel&=f>.12;ix=np.nonzero(sel)[0]
            if not len(ix):continue
            im=read(v['file']);H_,W_=im.shape[:2];ppm=W_/v['width'];q=p[ix]-o;px=q@r*ppm+W_/2;py=H_/2-q@u*ppm;ok=(px>1)&(px<W_-2)&(py>1)&(py<H_-2);ix,px,py=ix[ok],px[ok],py[ok]
            if not len(ix):continue
            tgt=max(np.median(dens[k]) for k in v['show'] if k in dens);sg=max(0,ppm/tgt/2.6)
            if sg>.45:im=cv2.GaussianBlur(im,(0,0),sg)
            mx,my=(px-.5).astype(np.float32),(py-.5).astype(np.float32);k=int(np.ceil(np.sqrt(len(ix))));pad=k*k-len(ix);col=cv2.remap(im,np.pad(mx,(0,pad)).reshape(k,k),np.pad(my,(0,pad)).reshape(k,k),cv2.INTER_LINEAR).reshape(-1,4)[:len(ix)]
            a=col[:,3];sc=scene(v['show']);o_=p[ix]+nn[ix]*.004-d*.002;hit=sc.intersects_any(o_,np.repeat(-d[None],len(ix),0)) if sc is not None else np.zeros(len(ix),bool)
            w=(f[ix]**POW)*min(1,(ppm/tgt))**4;good=(a>.97)&~hit;w1=np.where(good,w,0);rgb=col[:,:3]/np.maximum(a,.05)[:,None];C[ix]+=rgb*w1[:,None];Wt[ix]+=w1;w2=np.where(a>.6,w*.01,0);C2[ix]+=rgb*w2[:,None];W2[ix]+=w2
        say('photos done; seen',(Wt>1e-9).mean().round(3));ok=Wt>1e-9;T=np.zeros((S,S,3),np.float32);M=np.zeros((S,S),bool);T[ys[ok],xs[ok]]=C[ok]/Wt[ok][:,None];M[ys[ok],xs[ok]]=True
        # holes: nearest seen texel of the same chart, else any photo, else grey
        ch=np.full((S,S),-1,np.int32)
        for i,(b,x,y,w,h) in enumerate(PK):
            if b!=s:continue
            x,y,w,h=map(int,(x,y,w,h));sl=(slice(max(0,y-2),y+h+2),slice(max(0,x-2),x+w+2));m=M[sl];t=T[sl]
            if m.all():continue
            if m.any():j=distance_transform_edt(~m,return_distances=False,return_indices=True);T[sl]=t[j[0],j[1]]
            else:ch[sl]=i
        bad=np.unique(ch[ch>=0]);say('unseen charts',len(bad))
        gmap=np.full((S,S),-1,np.int64);gmap[ys,xs]=np.arange(len(ys))
        for i in bad:
            b,x,y,w,h=map(int,PK[i]);sl=(slice(max(0,y-2),y+h+2),slice(max(0,x-2),x+w+2));k=gmap[sl];k=k[k>=0];T[sl]=(C2[k].sum(0)/max(W2[k].sum(),1e-9)*.75 if W2[k].sum()>0 else np.array([.10,.09,.075]));
            if CH[i]['group']=='wi':T[sl]=(.035,.033,.032)
        MEAN[s]=T;
        np.save(f'{out}/sheet{s}.npy',T.astype(np.float16));cv2.imwrite(f'/tmp/sheet{s}.jpg',(np.clip(T[...,::-1]/1.7,0,1)**(1/2.2)*255).astype(np.uint8)[::3,::3]);say('saved',s)
def borrow(out):
    for a,b in D.get('FIXC',{}).items():
        s,x,y,w,h=map(int,PK[a]);r,X,Y_,W_,H_=map(int,PK[b])
        if min(s,r)<0:continue
        src=MEAN[r][Y_:Y_+H_,X:X+W_].astype(np.float32);t=cv2.resize(cv2.GaussianBlur(src,(0,0),1.2),(w+4,h+4),interpolation=cv2.INTER_AREA);MEAN[s][max(0,y-2):y+h+2,max(0,x-2):x+w+2]=t[max(0,2-y):,max(0,2-x):][:S-max(0,y-2),:S-max(0,x-2)]*.85
    for s in(0,1,2):np.save(f'{out}/sheet{s}.npy',MEAN[s].astype(np.float16))
    say('borrowed',len(D.get('FIXC',{})))
if __name__=='__main__':
    main(sys.argv[1],'/home/claude/town')
    if len(ONLY)==3:borrow('/home/claude/town')
