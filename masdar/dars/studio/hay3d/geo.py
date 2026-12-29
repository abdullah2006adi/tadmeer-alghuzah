"""Old quarter geometry. Game axes (x right, y up, z south), metres. HI = what Unreal films, LO = what the browser draws."""
import numpy as np, math, json, struct
rng=np.random.default_rng(7)
A=lambda *k:np.array(k,float)
Y=A(0,1,0)
def nrm(v):v=np.asarray(v,float);return v/(np.linalg.norm(v)+1e-12)
def Ry(a):c,s=math.cos(a),math.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rx(a):c,s=math.cos(a),math.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def Rz(a):c,s=math.cos(a),math.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
HI={}      # (group,mat) -> [P,N,UV0,UV1,T,count]
LO=[]      # dict(chart,P(3,3),N(3,3),c(3,2) chart coords in metres,d(3,2) detail uv,det)
CH=[]      # charts: dict(w,h,dens,group)
BOARDS={}  # name -> dict(chart,o,u,n,s0,t0,w,h,group) mask rect in 'mask'
PH=[]      # Poly Haven placements: model,node,group,M(3x4),mat override
GRAIN={'wood_crate':(.65,.0875,.1464,6),'plank_old':(.6,.115,.1107,8),'wood_dark':(.55,.115,.1107,8)}
DET={'stone':1,'plaster':2,'concrete':3,'wood':4,'metal':5,'cloth':6,'ground':7,'none':0}
MATDET={}
def mdet(m):
    for k,v in(('stone_a',1),('stone_b',2),('wall_b',3),('wall_e',4),('wall_f',5),('wall_n',5),('wall_g',6),('cap',7),('conc',7),('kerb',7),('pave',7),('rubble',7),('wood',8),('plank',8),('cloth_',12)):
        if m.startswith(k):return v
    return 0
def hi(g,m,P,uv0,uv1=None,T=None,N=None):
    P=np.asarray(P,float);n=len(P);e=HI.setdefault((g,m),[[],[],[],[],[],0])
    if T is None:T=[(0,i,i+1) for i in range(1,n-1)]
    T=np.asarray(T,int)
    if N is None:
        t=T[0];k=nrm(np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]]));N=np.repeat(k[None],n,0)
    e[0].append(P);e[1].append(np.asarray(N,float));e[2].append(np.asarray(uv0,float));e[3].append(np.asarray(uv1 if uv1 is not None else np.zeros((n,2)),float));e[4].append(T+e[5]);e[5]+=n
def chart(w,h,dens,group):CH.append(dict(w=max(w,.004),h=max(h,.004),dens=dens,group=group));return len(CH)-1
def lo(c,P,N,cc,det,duv):LO.append((c,np.asarray(P,float),np.asarray(N,float),np.asarray(cc,float),det,np.asarray(duv,float)))
def loquad(c,P,cc,det,duv,N=None):
    P=np.asarray(P,float);k=nrm(np.cross(P[1]-P[0],P[2]-P[0])) if N is None else None;N=np.repeat(k[None],4,0) if N is None else np.asarray(N,float);cc=np.asarray(cc,float);duv=np.asarray(duv,float)
    for t in((0,1,2),(0,2,3)):t=list(t);lo(c,P[t],N[t],cc[t],det,duv[t])
def quad(g,m,P,dens=64,HIon=True,LOon=True,uv=None,uv1=None):
    """P: 4 corners counter clockwise seen from outside, starting bottom left"""
    P=np.asarray(P,float);w=np.linalg.norm(P[1]-P[0]);h=np.linalg.norm(P[3]-P[0]);o=rng.uniform(0,3,2)
    if uv is None:
        uv=np.array([(0,0),(w,0),(w,h),(0,h)])
        if m in GRAIN:                                   # one board = one plank of the photo, grain along the board
            sc,c0,pt,nk=GRAIN[m];uv=uv[:,::-1] if w>h else uv;a=min(w,h);uv=uv-[a/2,0]+[(c0+pt*rng.integers(nk))/sc,rng.uniform(0,3)] if a*sc<pt*1.05 else uv+o
        elif m.startswith(('wood','plank')) and w>h:uv=uv[:,::-1]+o
        else:uv=uv+o
    else:uv=np.asarray(uv,float)
    if HIon:hi(g,m,P,uv,uv1)
    if LOon and dens:c=chart(w,h,dens,g);loquad(c,P,[(0,0),(w,0),(w,h),(0,h)],mdet(m),uv)
def boxw(g,m,C,H,R=None,ch=.0,dens=64,HIon=True,LOon=True,skip='',faces=None,uvs=1.0):
    """box: centre C, half sizes H, rotation R; ch = chamfer (film only)"""
    R=np.eye(3) if R is None else R;C=np.asarray(C,float);H=np.asarray(H,float);ax=np.eye(3)
    for a in range(3):
        for s in(1,-1):
            nm='xyz'[a] if s<0 else 'XYZ'[a]
            if nm in skip or(faces and nm not in faces):continue
            b,c=[(2,1),(0,2),(0,1)][a]
            # bottom-left-start ccw seen from outside
            eb,ec=ax[b],ax[c];sg=np.dot(np.cross(eb,ec),ax[a])*s
            if sg<0:eb=-eb
            q=[-eb*H[b]-ec*H[c],eb*H[b]-ec*H[c],eb*H[b]+ec*H[c],-eb*H[b]+ec*H[c]];f=ax[a]*s*H[a]
            P=[(R@(f+k))+C for k in q]
            if LOon and dens:quad(g,m,P,dens,False,True)
            if HIon:
                if ch<=0:quad(g,m,P,0,True,False)
                else:
                    qi=[-eb*(H[b]-ch)-ec*(H[c]-ch),eb*(H[b]-ch)-ec*(H[c]-ch),eb*(H[b]-ch)+ec*(H[c]-ch),-eb*(H[b]-ch)+ec*(H[c]-ch)];quad(g,m,[(R@(f+k))+C for k in qi],0,True,False)
    if HIon and ch>0:
        for a in range(3):
            b,c=(a+1)%3,(a+2)%3
            for sb in(1,-1):
                for sc in(1,-1):
                    # edge along a between faces b(sb) and c(sc)
                    p=lambda t,k:R@(ax[a]*t*(H[a]-ch)+(ax[b]*sb*H[b]+ax[c]*sc*(H[c]-ch) if k==0 else ax[b]*sb*(H[b]-ch)+ax[c]*sc*H[c]))+C
                    P=[p(-1,0),p(1,0),p(1,1),p(-1,1)];n=np.cross(P[1]-P[0],P[2]-P[0]);
                    if np.dot(n,R@(ax[b]*sb+ax[c]*sc))<0:P=P[::-1]
                    quad(g,m,P,0,True,False)
def tube(g,m,pts,r,seg=6,dens=48,HIon=True,LOon=True,loseg=None,caps=False):
    pts=np.asarray(pts,float);r=np.broadcast_to(np.asarray(r,float),(len(pts),));T=np.gradient(pts,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]+1e-9;up=A(0,1,0) if abs(T[0][1])<.9 else A(1,0,0);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    def ring(seg):
        X=[];
        u=nrm(np.cross(up,T[0]))
        for i in range(len(pts)):
            u=nrm(u-T[i]*np.dot(u,T[i]));w=np.cross(T[i],u);a=np.linspace(0,2*np.pi,seg+1);X.append((np.cos(a)[:,None]*u+np.sin(a)[:,None]*w))
        return np.array(X)
    if HIon:
        D=ring(seg);n=seg+1;P=(pts[:,None]+D*r[:,None,None]).reshape(-1,3);N=D.reshape(-1,3);uv=np.array([(j/seg*2*np.pi*r[i],L[i]) for i in range(len(pts)) for j in range(n)]);Tt=[]
        for i in range(len(pts)-1):
            for j in range(seg):a=i*n+j;Tt+=[(a,a+1,a+n+1),(a,a+n+1,a+n)]
        hi(g,m,P,uv,None,Tt,N)
        if caps:
            for i,s in((0,-1),(-1,1)):
                q=(pts[i]+D[i]*r[i])[:-1];q=q if s>0 else q[::-1];hi(g,m,q,(D[i][:-1]@np.stack([ring(seg)[i][0],np.cross(T[i],ring(seg)[i][0])],1))*r[i],N=np.repeat((T[i]*s)[None],len(q),0))
    if LOon and dens:
        k=loseg or seg;D=ring(k);w=2*np.pi*r.max();c=chart(w,L[-1],dens,g)
        for i in range(len(pts)-1):
            for j in range(k):
                P=[pts[i]+D[i][j]*r[i],pts[i]+D[i][j+1]*r[i],pts[i+1]+D[i+1][j+1]*r[i+1],pts[i+1]+D[i+1][j]*r[i+1]];cc=[(w*j/k,L[i]),(w*(j+1)/k,L[i]),(w*(j+1)/k,L[i+1]),(w*j/k,L[i+1])];loquad(c,P,cc,mdet(m),cc,[D[i][j],D[i][j+1],D[i+1][j+1],D[i+1][j]])
def grid(g,m,fn,nu,nv,w,h,dens=64,HIon=True,LOon=True,lu=None,lv=None,flip=False,uv=None):
    """fn(u,v)->pos ; u right, v up seen from the front"""
    def mk(nu,nv):
        P=np.array([[fn(i/nu,j/nv) for i in range(nu+1)] for j in range(nv+1)],float);du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);N=np.cross(du,dv);N/=np.linalg.norm(N,axis=2)[...,None]+1e-12;return P,(-N if flip else N)
    if HIon:
        P,N=mk(nu,nv);n=nu+1;T=[]
        for j in range(nv):
            for i in range(nu):
                a=j*n+i;t=[(a,a+1,a+n+1),(a,a+n+1,a+n)];T+=[k[::-1] for k in t] if flip else t
        UV=np.array([(i/nu*w,j/nv*h) if uv is None else uv(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]);hi(g,m,P.reshape(-1,3),UV,None,T,N.reshape(-1,3))
    if LOon and dens:
        nu,nv=lu or nu,lv or nv;P,N=mk(nu,nv);c=chart(w,h,dens,g)
        for j in range(nv):
            for i in range(nu):
                ix=[(j,i),(j,i+1),(j+1,i+1),(j+1,i)];cc=[(b/nu*w,a/nv*h) for a,b in ix]
                if flip:ix=ix[::-1];cc=cc[::-1]
                loquad(c,[P[k] for k in ix],cc,mdet(m),cc,[N[k] for k in ix])
def disc(g,m,C,r,seg=16,n=Y,dens=64,HIon=True,LOon=True):
    n=nrm(n);u=nrm(np.cross(n,A(0,0,1) if abs(n[2])<.9 else A(1,0,0)));w=np.cross(n,u);a=np.arange(seg)/seg*2*np.pi;q=np.stack([np.cos(a),np.sin(a)],1)*r;P=np.asarray(C,float)+q[:,:1]*u+q[:,1:]*w
    if np.dot(np.cross(P[1]-P[0],P[2]-P[0]),n)<0:P=P[::-1];q=q[::-1]
    if HIon:hi(g,m,P,q+5)
    if LOon and dens:
        c=chart(2*r,2*r,dens,g)
        for i in range(1,seg-1):t=[0,i,i+1];lo(c,P[t],np.repeat(n[None],3,0),q[t]+r,mdet(m),q[t]+5)
def place(model,g,pos,ry=0,s=1.0,node=None,rx=0,rz=0,mat=None,lo=None):
    PH.append(dict(model=model,node=node,group=g,pos=[float(x) for x in pos],ry=float(ry),rx=float(rx),rz=float(rz),s=[float(x) for x in np.broadcast_to(s,(3,))],mat=mat,lo=lo))
class Fac:
    """one wall: o bottom-left corner seen from the street, u to the right, n outward"""
    def __init__(f,name,g,side,x0,x1,z0,z1,H,mat,dens=128,parts=None,base=0.0,my=.75,off=None):
        f.name,f.g,f.mat,f.side=name,g,mat,side;f.t='t'+g[1:];f.H=H;f.base=base
        f.u,f.n,f.o,f.W={'s':(A(1,0,0),A(0,0,1),A(x0,base,z1),x1-x0),'n':(A(-1,0,0),A(0,0,-1),A(x1,base,z0),x1-x0),'e':(A(0,0,-1),A(1,0,0),A(x1,base,z1),z1-z0),'w':(A(0,0,1),A(-1,0,0),A(x0,base,z0),z1-z0)}[side]
        f.holes=[];f.off=rng.uniform(0,7,2) if off is None else np.asarray(off,float);f.parts=[];f.marks=[]
        for a,b,dn in(parts or[(0,f.W,dens)]):
            a0=a-(.25 if a<=0 else 0);b0=b+(.25 if b>=f.W else 0);nm=f'{name}_{len(f.parts)}';c=chart(b0-a0,H+my,dn,g);BOARDS[nm]=dict(chart=c,o=(f.o+f.u*a0).tolist(),u=f.u.tolist(),n=f.n.tolist(),w=b0-a0,h=H+my,group=g,fac=name,s0=a0);f.parts.append((a,b,nm,a0))
    def S(f,c):return float((c-f.o[0])*f.u[0]) if abs(f.u[0])>.5 else float((c-f.o[2])*f.u[2])
    def P(f,s,t,d=0):return f.o+f.u*s+Y*t+f.n*d
    def bd(f,s):
        for a,b,nm,a0 in f.parts:
            if s<=b+1e-6:return nm,a0
        return f.parts[-1][2:]
    def tt(f,t):return t
    def up(f,b):return Up(f,b)
    def front(f,s0,s1,t0,t1,d,mat,HIon=True,LOon=True,g=None,uv=None):
        cuts=sorted({s0,s1}|{b for a,b,_,_ in f.parts if s0<b<s1})
        for a,b in zip(cuts[:-1],cuts[1:]):
            P=[f.P(a,t0,d),f.P(b,t0,d),f.P(b,t1,d),f.P(a,t1,d)];st=[(a,t0),(b,t0),(b,t1),(a,t1)];U=np.array(st)+f.off if uv is None else np.array([(uv[0]+(q[0]-s0)/(s1-s0)*(uv[2]-uv[0]),uv[1]+(q[1]-t0)/(t1-t0)*(uv[3]-uv[1])) for q in st])
            if HIon:hi(g or f.g,mat,P,U,f.fuv(st))
            if LOon:
                nm,a0=f.bd((a+b)/2);loquad(BOARDS[nm]['chart'],P,[(q[0]-a0,q[1]) for q in st],mdet(mat),U)
    def fuv(f,st):return np.array([(q[0]+1000*(FACS.index(f)+1) if f in FACS else q[0],q[1]) for q in st])
    def box(f,s0,s1,t0,t1,d0,d1,mat,g=None,ch=.006,dens=64,HIon=True,LOon=True,skip='',P=None):
        """protruding box; the street face uses the wall photo when it belongs to the wall group"""
        g=g or f.g;C=f.P((s0+s1)/2,(t0+t1)/2,(d0+d1)/2);R=np.stack([f.u,Y,f.n],1);H=A(abs(s1-s0)/2,abs(t1-t0)/2,abs(d1-d0)/2)
        if HIon:boxw(g,mat,C,H,R,ch,0,True,False,skip='z'+skip)
        if LOon:
            wall=(g==f.g) if P is None else P
            if wall:f.front(s0,s1,t0,t1,d1,mat,False,True)
            thin=min(H)*2<.045
            boxw(g,mat,C,H,R,0,dens if not thin else min(dens,48),False,True,skip='z'+('Z' if wall else '')+skip)
    def hole(f,s0,s1,t0,t1):f.holes.append((s0,s1,t0,t1))
    def recess(f,s0,s1,t0,t1,d,mat=None,floor=True,dens=64,arch=False):
        m=mat or f.mat;Q=lambda a,b,c,e:quad(f.g,m,[a,b,c,e],dens,uv1=f.fuv([((s0+s1)/2,(t0+t1)/2)]*4))
        Q(f.P(s0,t0,0),f.P(s0,t0,-d),f.P(s0,t1,-d),f.P(s0,t1,0));Q(f.P(s1,t0,-d),f.P(s1,t0,0),f.P(s1,t1,0),f.P(s1,t1,-d))
        if not arch:Q(f.P(s0,t1,-d),f.P(s1,t1,-d),f.P(s1,t1,0),f.P(s0,t1,0))
        if floor:Q(f.P(s0,t0,0),f.P(s1,t0,0),f.P(s1,t0,-d),f.P(s0,t0,-d))
    def wall(f):
        xs=sorted({0.0,f.W}|{b for a,b,_,_ in f.parts if b<f.W}|{round(k,5) for h in f.holes for k in h[:2] if 0<k<f.W});ts=sorted({0.0,f.H}|{round(k,5) for h in f.holes for k in h[2:] if 0<k<f.H})
        for j in range(len(ts)-1):
            run=None
            for i in range(len(xs)-1):
                cx,cy=(xs[i]+xs[i+1])/2,(ts[j]+ts[j+1])/2;h=any(a<cx<b and c<cy<e for a,b,c,e in f.holes);brk=any(abs(xs[i]-b)<1e-6 for a,b,_,_ in f.parts)
                if run and(h or brk):f.front(run[0],run[1],ts[j],ts[j+1],0,f.mat);run=None
                if not h:run=(run[0],xs[i+1]) if run else(xs[i],xs[i+1])
            if run:f.front(run[0],run[1],ts[j],ts[j+1],0,f.mat)
class Up:
    """the same wall seen from a raised pavement: every height is counted from b"""
    def __init__(s,f,b):s.f,s.b=f,b;s.g,s.t,s.u,s.n,s.W,s.H,s.mat,s.off,s.parts,s.bd=f.g,f.t,f.u,f.n,f.W,f.H,f.mat,f.off,f.parts,f.bd
    def tt(s,t):return t+s.b
    def P(s,a,t,d=0):return s.f.P(a,t+s.b,d)
    def front(s,s0,s1,t0,t1,*a,**k):return s.f.front(s0,s1,t0+s.b,t1+s.b,*a,**k)
    def box(s,s0,s1,t0,t1,*a,**k):return s.f.box(s0,s1,t0+s.b,t1+s.b,*a,**k)
    def hole(s,s0,s1,t0,t1):s.f.hole(s0,s1,t0+s.b,t1+s.b)
    def recess(s,s0,s1,t0,t1,*a,**k):s.f.recess(s0,s1,t0+s.b,t1+s.b,*a,**k)
    def fuv(s,st):return s.f.fuv([(a,b+s.b) for a,b in st])
    @property
    def marks(s):
        o=s
        class L:
            def append(_,m):o.f.marks.append(m)
        return L()
FACS=[]
def fac(*a,**k):f=Fac(*a,**k);FACS.append(f);return f
def save_glb(path,groups):
    """one mesh per group, one primitive per material; positions relative to the world origin"""
    J=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],buffers=[]);B=bytearray();mats={}
    def acc(a,typ,ct,tgt):
        while len(B)%4:B.append(0)
        J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes,target=tgt));B.extend(a.tobytes());d=dict(bufferView=len(J['bufferViews'])-1,componentType=ct,count=len(a),type=typ)
        if typ=='VEC3':d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        J['accessors'].append(d);return len(J['accessors'])-1
    for g in groups:
        pr=[]
        for(gg,m),e in HI.items():
            if gg!=g:continue
            P,N,U0,U1,T=[np.concatenate(k) for k in e[:5]]
            if m not in mats:mats[m]=len(J['materials']);J['materials'].append(dict(name=m,doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=[.8,.8,.8,1])))
            uv=lambda u:np.stack([u[:,0],1-u[:,1]],1).astype(np.float32)
            pr.append(dict(attributes=dict(POSITION=acc(P.astype(np.float32),'VEC3',5126,34962),NORMAL=acc(N.astype(np.float32),'VEC3',5126,34962),TEXCOORD_0=acc(uv(U0),'VEC2',5126,34962),TEXCOORD_1=acc(uv(U1),'VEC2',5126,34962)),indices=acc(T.astype(np.uint32).ravel(),'SCALAR',5125,34963),material=mats[m]))
        if not pr:continue
        J['meshes'].append(dict(name='T_'+g,primitives=pr));J['nodes'].append(dict(name='T_'+g,mesh=len(J['meshes'])-1));J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    J['buffers']=[dict(byteLength=len(B))];js=json.dumps(J).encode();js+=b' '*(-len(js)%4);B.extend(b'\0'*(-len(B)%4));open(path,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(B))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B));return len(js)+len(B)
