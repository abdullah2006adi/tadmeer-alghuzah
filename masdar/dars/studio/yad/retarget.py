"""carry the hand motion that was measured from the two reference clips over to the CC0 hand: joint positions are the targets, every frame is fitted"""
import numpy as np,pickle,json,os,sys,subprocess
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot
import rig
FING=rig.FING;NB=len(rig.BONES);bi=rig.bi
KEY=[f'{g}{k}' for g in FING for k in('1','2','3','T')]+['W','E6','S']   # S: middle of the strap
def fkq(piv,par,tip,elb,Q):
    """Q (...,17,4) local quats → named points (hand frame)"""
    R=[None]*NB;P=[None]*NB
    for i in [bi['hand'],bi['fore']]+[bi[f'{g}_0{k}'] for g in FING for k in(1,2,3)]:
        n=rig.BONES[i]
        if n=='hand':R[i]=Rot.identity();P[i]=np.zeros(3);continue
        p=par[i];P[i]=P[p]+R[p].apply(piv[i]-piv[p]);R[i]=R[p]*Rot.from_quat(Q[i])
    o=[]
    for g in FING:
        for k in(1,2,3):o.append(P[bi[f'{g}_0{k}']])
        i=bi[f'{g}_03'];o.append(P[i]+R[i].apply(tip[g]-piv[i]))
    o.append(np.zeros(3));o.append(R[bi['fore']].apply(elb*(0.06/np.linalg.norm(elb))));return np.array(o)
if len(sys.argv)>1 and sys.argv[1]=='src':
    A=pickle.load(open('old/anim.pkl','rb'));E=rig.J[rig.ix['lowerarm']];out={}
    S=np.array([-1.,1,1]);SM=np.diag(S)
    def pts(h,b):return Rot.from_quat(h[3:]).apply(fkq(rig.piv,rig.par,rig.TIP,E,b))+h[:3]
    def unm(h,b):R=SM@Rot.from_quat(h[3:]).as_matrix()@SM;return np.r_[h[:3]*S,Rot.from_matrix(R).as_quat()],b*np.array([1,-1,-1,1])
    for w,a in A['A'].items():
        out[w]=dict(p=np.array([pts(h,b) for h,b in zip(a['lh'],a['lb'])]),h=a['lh'])
        if 'rh' in a:X=[unm(h,b) for h,b in zip(a['rh'],a['rb'])];out[w+'_r']=dict(p=np.array([pts(*x) for x in X]),h=np.array([x[0] for x in X]))
        r=unm(*A['RH'][w]);out[w+'_r0']=dict(p=np.array([pts(*r)]),h=np.array([r[0]]))
    pickle.dump(out,open('/tmp/src.pkl','wb'));print({k:v['p'].shape for k,v in out.items()},'tips',{g:rig.TIP[g].round(3).tolist() for g in FING});sys.exit()
# ---------------------------------------------------------------- batched forward kinematics of the new hand
PV=rig.piv;E=rig.J[rig.ix['lowerarm']]
def rod(v):
    t=np.linalg.norm(v,axis=-1,keepdims=True);k=v/np.maximum(t,1e-9);c=np.cos(t)[...,None];s=np.sin(t)[...,None];K=np.zeros(v.shape[:-1]+(3,3));K[...,0,1]=-k[...,2];K[...,0,2]=k[...,1];K[...,1,0]=k[...,2];K[...,1,2]=-k[...,0];K[...,2,0]=-k[...,1];K[...,2,1]=k[...,0]
    return np.eye(3)+s*K+(1-c)*(K@K)
D2=np.pi/180
def points(X):
    """X (n,30): p3, rotvec3 (about base R0), thumb5, 4×(spread,mcp,pip,dip), fore3 → (n,22,3) in the hand frame, before R0"""
    n=len(X);o=[]
    t=X[:,6:11]*D2;A=PV[bi['thumb_01']];B=PV[bi['thumb_02']];C=PV[bi['thumb_03']];R1=rod(t[:,:3]);R2=R1@rod(rig.tb*t[:,3:4]);R3=R2@rod(rig.tb*t[:,4:5])
    q1=np.broadcast_to(A,(n,3));q2=q1+R1@(B-A);q3=q2+R2@(C-B);q4=q3+R3@(rig.TIP['thumb']-C);o+=[q1,q2,q3,q4]
    for i,g in enumerate(FING[1:]):
        f=X[:,11+4*i:15+4*i]*D2;A=PV[bi[g+'_01']];B=PV[bi[g+'_02']];C=PV[bi[g+'_03']]
        R1=rod(rig.SPREAD*f[:,0:1])@rod(rig.AX[g+'_01']*f[:,1:2]);R2=R1@rod(rig.AX[g+'_02']*f[:,2:3]);R3=R2@rod(rig.AX[g+'_03']*f[:,3:4])
        q1=np.broadcast_to(A,(n,3));q2=q1+R1@(B-A);q3=q2+R2@(C-B);q4=q3+R3@(rig.TIP[g]-C);o+=[q1,q2,q3,q4]
    o.append(np.zeros((n,3)));o.append(rod(X[:,27:30]*D2)@(E*(0.06/np.linalg.norm(E))));o.append(np.broadcast_to(np.array([0,-.012,.004]),(n,3)));return np.stack(o,1)
SG=[]
for g in FING:SG+=[.012,.009,.007,.0045] if g=='thumb' else [.009,.0065,.006,.0045]
SG=np.array(SG+[.011,.014])
LO=np.r_[[-60]*3,-25,-25,*[[-22,-30,-8,-8]]*4,-55,-45,-55];HI=np.r_[[60]*3,60,75,*[[22,92,112,85]]*4,55,45,55]
PR=np.r_[[35]*3,40,40,*[[9,60,60,60]]*4,40,30,40]
def pose(x):
    p={'thumb':tuple(x[6:11]),'fore':tuple(x[27:30])}
    for i,g in enumerate(FING[1:]):p[g]=tuple(x[11+4*i:15+4*i])
    return p
def fit(T,R0,x0,prev=None,views=(),wt=1.0,n=60,px9=9.,pw=.6,contact=(),shape=None):
    """T (22,3) targets in the parent's space (or None); views: [(R,p of the parent in camera space, {joint:(u,v,w)})]; contact: [(joint,xyz,sigma)]"""
    from solve_hand import px
    M0=R0.as_matrix();VW=[(c.as_matrix(),np.asarray(p),[KEY.index('S' if k=='W' else k) for k in L],np.array([v[:2] for v in L.values()],float),np.array([v[2] if len(v)>2 else 1. for v in L.values()])) for c,p,L in views]
    CK=[KEY.index(c[0]) for c in contact];CP=np.array([c[1] for c in contact],float).reshape(-1,3);CS=np.array([c[2] for c in contact],float)
    def res(X):
        Xc=X.copy();Xc[:,6:]=np.clip(X[:,6:],LO,HI);P=points(Xc);R=M0@rod(X[:,3:6]);W=np.einsum('nij,nkj->nki',R,P)+X[:,None,:3]
        r=[(X[:,6:]-Xc[:,6:])*1.0,Xc[:,6:]/PR*.5]
        if T is not None:r.append(((W[:,:22]-T)/SG[:,None]*(wt if np.isscalar(wt) else wt[:,None])).reshape(len(X),-1))
        f=Xc[:,11:27].reshape(-1,4,4);r.append(((f[:,:,3]-(.62*f[:,:,2]+3))/14));r.append(((f[:,1:]-f[:,:-1])[:,:,1:3]/30).reshape(len(X),-1))
        if prev is not None:r.append((X-prev)/np.r_[[.012]*3,[.2]*3,[16]*24]*pw)
        for cr,cp,ks,uv,lw in VW:
            c=np.einsum('ij,nkj->nki',cr,W[:,ks])+cp;u=px(c.reshape(-1,3)).reshape(len(X),-1,2);r.append(((u-uv)*lw[:,None]/px9).reshape(len(X),-1))
        if shape is not None:r.append((Xc[:,6:]-shape[0])/shape[1])
        if len(CK):r.append(((W[:,CK]-CP)/CS[:,None]).reshape(len(X),-1))
        return np.concatenate(r,1)
    H=np.r_[[1e-4]*3,[1e-3]*3,[.05]*24]
    fun=lambda x:res(x[None])[0]
    def jac(x):B=res(np.concatenate([x[None],x+np.diag(H)]));return ((B[1:]-B[0])/H[:,None]).T
    o=least_squares(fun,x0,jac=jac,loss='soft_l1',max_nfev=n);return o.x,o.cost
def world(x,R0):
    xc=x.copy();xc[6:]=np.clip(x[6:],LO,HI);return (R0*Rot.from_rotvec(x[3:6])),x[:3],pose(xc)
