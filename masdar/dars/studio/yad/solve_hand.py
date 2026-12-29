import numpy as np,json,sys
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot,Slerp
from scipy.interpolate import CubicSpline
import rig
from ov import px,W,H,f
A=json.load(open('ak_gun.json'));FR=np.array(A['frames'],float)
_p=CubicSpline(FR,np.array(A['pos']));_r=Slerp(FR,Rot.from_rotvec(A['rotvec']))
def gun(fr):return _r(float(fr)),_p(float(fr))
G=rig.FING
def basis(fv,bv):
    fv=np.array(fv,float);fv/=np.linalg.norm(fv);bv=np.array(bv,float);bv-=fv*bv.dot(fv);bv/=np.linalg.norm(bv);x=np.cross(fv,bv);return Rot.from_matrix(np.stack([x,fv,bv],1))
def enc(p):return np.r_[p['thumb'],*[p[g][:3] for g in G[1:]],p.get('fore',(0,0,0))]
def dec(v):
    p={'thumb':tuple(v[:5])};k=5
    for g in G[1:]:s,a,b=v[k:k+3];p[g]=(s,a,b,.65*b+4);k+=3
    p['fore']=tuple(v[k:k+3]);return p
SIG=np.r_[[14]*3,14,14,*[[5,16,16]]*4,16,10,16]
LO=np.r_[[-60]*3,-25,-25,*[[-22,-25,-6]]*4,-55,-40,-45];HI=np.r_[[60]*3,60,75,*[[22,95,112]]*4,55,40,45]
def solve(views,tmpl,g0,contact=(),z0=None,wz=8.,lock=None,starts=6,verbose=''):
    """views: list of (R,p of the parent in camera space, {point:(u,v[,w])}). result: hand pose in parent space.
    g0: (R,p) first guess in parent space. contact: (point, xyz in parent space, sigma metres)"""
    t0=enc(tmpl);best=None
    def full(x):return g0[0]*Rot.from_rotvec(x[3:6]),x[:3],dec(np.clip(x[6:],LO,HI))
    def res(x):
        R,p,ps=full(x);P=rig.points(ps);r=[]
        for VR,Vp,L in views:
            for k,uv in L.items():
                c=VR.apply(R.apply(P[k])+p)+Vp;q=px(c);w=uv[2] if len(uv)>2 else 1;r+=[(q[0]-uv[0])*w/9,(q[1]-uv[1])*w/9]
        for k,t,s in contact:r+=list((R.apply(P[k])+p-np.array(t))/s)
        r+=list((x[6:]-t0)/SIG);r+=list((x[6:]-np.clip(x[6:],LO,HI))*1.0)
        if z0 is not None:r.append((p[2]-z0)*wz)
        # neighbouring fingers curl alike
        a=x[11:23].reshape(4,3);r+=list(((a[1:]-a[:-1])[:,1:]/22).ravel());r+=list(x[3:6]*.25)
        return np.array(r)
    rng=np.random.default_rng(1)
    for s in range(starts):
        x=np.r_[np.array(g0[1])+(rng.normal(0,.02,3) if s else 0),rng.normal(0,.35,3) if s else np.zeros(3),t0]
        o=least_squares(res,x,loss='soft_l1',max_nfev=120)
        if best is None or o.cost<best.cost:best=o
    R,p,ps=full(best.x);P=rig.points(ps);e=[]
    for VR,Vp,L in views:e.append({k:int(np.hypot(*(px(VR.apply(R.apply(P[k])+p)+Vp)-np.array(uv[:2])))) for k,uv in L.items()})
    print(verbose,'cost',round(best.cost,2),'p',p.round(3),'err',e,'fing',{k:[int(a) for a in v] for k,v in ps.items()})
    return R,p,ps
OPEN={'thumb':(0,0,0,5,5),'index':(0,10,15,8),'middle':(0,15,20,8),'ring':(0,18,22,8),'pinky':(0,20,22,8)}
GRIP={'thumb':(0,0,0,20,20),'index':(0,45,50,30),'middle':(0,50,55,30),'ring':(0,52,55,30),'pinky':(0,52,50,30)}
FIST={'thumb':(0,0,0,25,30),'index':(0,55,85,45),'middle':(0,65,90,45),'ring':(0,70,90,45),'pinky':(0,72,88,45)}
CUP={'thumb':(0,0,0,10,10),'index':(0,35,45,25),'middle':(0,40,50,25),'ring':(0,42,50,25),'pinky':(0,42,45,25)}
