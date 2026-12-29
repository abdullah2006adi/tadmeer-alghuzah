"""photos -> the files the browser loads (out/)"""
import numpy as np,json,cv2,os,sys,glob,math,time,trimesh,rectpack
from PIL import Image
from trimesh.ray.ray_pyembree import RayMeshIntersector
from scipy.ndimage import distance_transform_edt
from exr import read
SRC=sys.argv[1];WHAT=sys.argv[2:] or['sheets','ground','city','bills'];O='/home/claude/town/out/';K=1.7;S=4096;t0=time.time();say=lambda *a:print(round(time.time()-t0,1),*a,flush=True)
SUN=np.array([-.479,.742,.469]);SUN/=np.linalg.norm(SUN);V2=json.load(open('views2.json'))+json.load(open('views5.json'));cnt={}
for v in V2:i=cnt.get(v['cls'],0);cnt[v['cls']]=i+1;v['file']=f"{SRC}/{v['cls']}_PathTracer_{i:04d}.exr"
lift=lambda c:c*(1+.5*np.exp(-(c@np.array([.25,.65,.10],np.float32))[...,None]/.08))   # the eye opens in the shade: deep shadows a little brighter
enc=lambda c:np.clip(lift(np.clip(c,0,None))/K,0,1)**(1/2.2)
def sv(rgb,a,name,q,small,aq=70,sq=None):
    im=Image.fromarray((np.dstack([rgb,a]) *255+.5).astype(np.uint8),'RGBA') if a is not None else Image.fromarray((rgb*255+.5).astype(np.uint8));im.save(O+name+'.webp',quality=q,alpha_quality=aq,method=6,exact=True) if a is not None else im.save(O+name+'.webp',quality=q,method=6)
    if a is None:im.resize(small,Image.LANCZOS).save(O+name+'_s.webp',quality=sq or q,method=6)
    else:
        r=im.convert('RGB').resize(small,Image.LANCZOS);r.putalpha(im.getchannel('A').resize(small,Image.LANCZOS));r.save(O+name+'_s.webp',quality=sq or q,alpha_quality=aq,method=6,exact=True)
    say(name,im.size,round(os.path.getsize(O+name+'.webp')/1e6,2),round(os.path.getsize(O+name+'_s.webp')/1e6,2))
def scene():
    import pickle;D=pickle.load(open('town.pkl','rb'));P=np.array([l[1] for l in D['LO']],np.float32).reshape(-1,3);return RayMeshIntersector(trimesh.Trimesh(P,np.arange(len(P)).reshape(-1,3),process=False))
def sunvis(sc,p,n,k=4):
    out=np.zeros(len(p),np.float32);r=np.random.default_rng(1);nd=(n@SUN)>.03
    for j in range(k):d=SUN+r.normal(size=3)*.005;d/=np.linalg.norm(d);o=p[nd]+n[nd]*.02+SUN*.01;out[nd]+=~sc.intersects_any(o,np.repeat(d[None],len(o),0))
    return out/k
def sharpen(c,s=.8,k=.45):return np.clip(c+(c-cv2.GaussianBlur(c,(0,0),s))*k,0,None)
if any(w.startswith('sheets') for w in WHAT):
    import bake;sc=scene()
    for s in([int(w[-1]) for w in WHAT if w[:-1]=='sheets'] or(0,1,2)):
        T=np.load(f'sheet{s}.npy').astype(np.float32);h=S//2;XY=bake.XY/2;PO=np.zeros((h,h,3),np.float32);NO=np.zeros((h,h,3),np.float32);GO=np.full((h,h),-1,np.int16);bake.rast(XY,bake.SH,bake.P,bake.N,bake.cg[bake.c],s,PO,NO,GO);m=GO>=0;NO/=np.linalg.norm(NO,axis=2)[...,None]+1e-9;A=np.zeros((h,h),np.float32);A[m]=sunvis(sc,PO[m],NO[m],3);j=distance_transform_edt(~m,return_distances=False,return_indices=True);A=A[j[0],j[1]];say('sun',s,A.mean());A=cv2.resize(A,(S,S),interpolation=cv2.INTER_LINEAR);sv(enc(sharpen(T)),A,f'sheet{s}',80,(2048,2048),40,78)
if 'ground' in WHAT:
    # two pictures of the ground: a sharp one around the player, a coarse one for everything
    IM=[]
    for v in V2:
        if v['cls']=='G' and os.path.exists(v['file']):IM.append((v,read(v['file'])[...,:3].copy()))
    say('ground photos',len(IM));gs=scene()
    def ground(name,X0,X1,Z0,Z1,W,small,q):
        x=X0+(np.arange(W)+.5)/W*(X1-X0);z=Z0+(np.arange(W)+.5)/W*(Z1-Z0);X,Z=np.meshgrid(x.astype(np.float32),z.astype(np.float32));G=np.zeros((W,W,3),np.float32);w=np.zeros((W,W),np.float32)
        for v,im in IM:
            ppm=im.shape[1]/v['width'];sg=.5*ppm/(W/(X1-X0));im=cv2.GaussianBlur(im,(0,0),sg) if sg>.6 else im;px=(X-v['pos'][0])*ppm+im.shape[1]/2-.5;py=(Z-v['pos'][2])*ppm+im.shape[0]/2-.5;e=np.minimum(np.minimum(px,im.shape[1]-1-px),np.minimum(py,im.shape[0]-1-py));k=np.clip(e/60,0,1);G+=cv2.remap(im,px,py,cv2.INTER_CUBIC)*k[...,None];w+=k
        G=np.clip(G,0,None)/np.maximum(w,1e-6)[...,None];say(name,'without a photo',(w<=0).mean().round(4),'pixels a metre',round(W/(X1-X0),1));h=1024;xs=X0+(np.arange(h)+.5)/h*(X1-X0);zs=Z0+(np.arange(h)+.5)/h*(Z1-Z0);A_,B_=np.meshgrid(xs,zs);p=np.stack([A_.ravel(),np.zeros(h*h)+.01,B_.ravel()],1);A=sunvis(gs,p,np.repeat([[0,1.,0]],h*h,0),4).reshape(h,h);A=cv2.resize(A,(W,W),interpolation=cv2.INTER_LINEAR);sv(enc(sharpen(G)),A,name,q,(small,small),40,q-3)
    ground('ground',-22,14,-20,16,4096,2048,82);ground('groundf',-44,28,-66,18,2048,1024,80)
if 'city' in WHAT:
    E0,E1=-4.5,28.5;W,H=8192,768;az=((np.arange(W)+.5)/W-.5)*2*math.pi;el=np.radians(E1-(np.arange(H)+.5)/H*(E1-E0));A_,E_=np.meshgrid(az,el);D=np.stack([np.cos(E_)*np.cos(A_),np.sin(E_),np.cos(E_)*np.sin(A_)],-1);C=np.zeros((H,W,4),np.float32);w=np.zeros((H,W),np.float32)
    for v in V2:
        if v['cls'] not in('C','D'):continue
        if not os.path.exists(v['file']):continue
        im=read(v['file']);h_,w_=im.shape[:2];d=np.array(v['dir']);r=np.cross(d,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,d);f=w_/2/math.tan(math.radians(v['fov']/2));q=D@d;ok=q>.3;px=np.where(ok,(D@r)/np.maximum(q,1e-3)*f+w_/2-.5,-9);py=np.where(ok,h_/2-(D@u)/np.maximum(q,1e-3)*f-.5,-9);e=np.minimum(np.minimum(px,w_-1-px),np.minimum(py,h_-1-py));k=np.clip(e/50,0,1).astype(np.float32);C+=cv2.remap(cv2.GaussianBlur(im,(0,0),.5),px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR)*k[...,None];w+=k
    say('city holes',(w<=0).mean());C/=np.maximum(w,1e-6)[...,None];a=np.clip(C[...,3],0,1);c=C[...,:3]/np.maximum(a,.02)[...,None];T=np.load('far_tri.npy');T=np.concatenate([T,np.array([[-600,0,-600],[600,0,600],[600,0,-600],[-600,0,-600],[-600,0,600],[600,0,600]],np.float32)]);sc=RayMeshIntersector(trimesh.Trimesh(T,np.arange(len(T)).reshape(-1,3),process=False));dv=D[::2,::2].reshape(-1,3);o=np.repeat([[1.5,1.7,2.0]],len(dv),0);loc,ir,_=sc.intersects_location(o,dv,multiple_hits=False);dp=np.full(len(dv),260.);dp[ir]=np.linalg.norm(loc-o[ir],axis=1);dp=cv2.resize(dp.reshape(H//2,W//2).astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR);hz=1-np.exp(-np.clip(dp-38,0,None)/330);hc=np.array([.80,.79,.78]);c=c*(1-hz[...,None])+hc*hz[...,None]
    m=a>.35;j=distance_transform_edt(~m,return_distances=False,return_indices=True);c=np.where(a[...,None]>.35,c,c[j[0],j[1]]);sv(enc(sharpen(c,.7,.35)),a,'city',80,(4096,384),85,78);Image.fromarray((np.clip(enc(c)*a[...,None],0,1)*255).astype(np.uint8)).resize((2048,192)).save('/tmp/city.jpg')
if 'bills' in WHAT:
    J=[];R=[]
    for v in V2:
        if v['cls']!='B':continue
        im=read(v['file']).copy();L_=(im[...,:3]/np.maximum(im[...,3:],.05))@np.array([.25,.65,.10],np.float32);im*=np.clip((L_-.0006)/.0012,0,1)[...,None];palm=v['name'][0]=='p';   # leaves that are inside a wall are pure black: cut
        sc_=.5 if palm else .40;h_,w_=im.shape[:2];im=cv2.resize(im,(int(w_*sc_),int(h_*sc_)),interpolation=cv2.INTER_AREA);a=im[...,3];ys,xs=np.nonzero(a>.02);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;c=im[y0:y1,x0:x1];ppm=im.shape[1]/v['width'];cy=v['pos'][1] if palm else .62;ck=1 if palm else math.cos(.2)
        J.append(dict(x=v['base'][0],z=v['base'][1],w=(x1-x0)/ppm,h=(y1-y0)/ppm/ck,cx=((x0+x1)/2-im.shape[1]/2)/ppm,y0=cy+(im.shape[0]/2-y1)/ppm/ck,sway=.10 if palm else 5.0,n=v['name']));R.append(c)
    p=rectpack.newPacker(rotation=False);[p.add_rect(c.shape[1]+6,c.shape[0]+6,i) for i,c in enumerate(R)];SZ=(2048,2048);p.add_bin(*SZ);p.pack();L=p.rect_list();say('bills packed',len(L),'of',len(R));A=np.zeros((SZ[1],SZ[0],4),np.float32)
    for _,x,y,w,h,i in L:
        c=R[i];y=SZ[1]-y-h;x+=3;y+=3;A[y:y+c.shape[0],x:x+c.shape[1]]=c;J[i]['u']=[round(x/SZ[0],5),round(1-(y+c.shape[0])/SZ[1],5),round((x+c.shape[1])/SZ[0],5),round(1-y/SZ[1],5)]
    a=np.clip(A[...,3],0,1);c=A[...,:3]/np.maximum(a,.02)[...,None];m=a>.3;j=distance_transform_edt(~m,return_distances=False,return_indices=True);c=np.where(m[...,None],c,c[j[0],j[1]]);sv(enc(sharpen(c,.7,.4)),np.clip(a*1.08,0,1),'bills',80,(1024,1024),85,78);J.sort(key=lambda b:-math.hypot(b['x']-1.5,b['z']-2));[b.update({k:round(b[k],3) for k in('w','h','cx','y0')}) for b in J]
    T=json.load(open(O+'town.json'));T.update(bills=J,city=[-4.5,28.5],ground=[-44,28,-66,18],near=[-22,14,-20,16]);T.pop('palms',0);T.pop('weeds',0);json.dump(T,open(O+'town.json','w'),separators=(',',':'),ensure_ascii=False);Image.fromarray((np.clip(enc(c)*a[...,None]+.25*(1-a[...,None]),0,1)*255).astype(np.uint8)).resize((1024,1024)).save('/tmp/bills.jpg')
