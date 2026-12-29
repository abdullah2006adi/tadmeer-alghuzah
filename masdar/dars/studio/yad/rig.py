"""left hand rig in its own frame: origin at the wrist, +Y fingers, +Z back of the hand, +X thumb side. metres."""
import numpy as np
from scipy.spatial.transform import Rotation as Rot
import os
D=np.load(os.environ.get('HAND_NPZ','hand_l.npz'),allow_pickle=True);N=[str(n)[:-2] for n in D['names']];J0=D['J'];V0=D['V'];W0=D['W'];F=D['F'];PAR=D['par']
ix={n:i for i,n in enumerate(N)}
o=J0[ix['hand']];f=J0[ix['middle_01']]-o;f/=np.linalg.norm(f)
side=J0[ix['index_01']]-J0[ix['pinky_01']];x=side-f*side.dot(f);x/=np.linalg.norm(x)
b=np.cross(x,f)            # back of the hand (checked below against the thumb/palm)
B=np.stack([x,f,b])        # rows
J=(J0-o)@B.T/100;V=(V0-o)@B.T/100
# tips
FING=['thumb','index','middle','ring','pinky'];TIP={}
for g in FING:
    k=ix[g+'_03'];w=W0[:,k]>0.7;d=J[k]-J[ix[g+'_02']];d/=np.linalg.norm(d);p=V[w];TIP[g]=p[np.argsort((p-J[k])@d)[-12:]].mean(0)
if __name__=='__main__':
    print('thumb',J[ix['thumb_03']].round(3),'middle',J[ix['middle_01']].round(3),{g:TIP[g].round(3).tolist() for g in FING})
    # palm side check: fingers rest slightly bent toward the palm
    d1=J[ix['middle_02']]-J[ix['middle_01']];d2=TIP['middle']-J[ix['middle_03']];print('bend z',d1/np.linalg.norm(d1),d2/np.linalg.norm(d2))
# one bone per moving joint
BONES=['fore','hand']+[f'{g}_{k}' for g in FING for k in('01','02','03')]
bi={n:i for i,n in enumerate(BONES)}
piv=np.zeros((len(BONES),3));par=[-1]*len(BONES)
par[bi['fore']]=bi['hand']
for g in FING:
    for k in(1,2,3):
        n=f'{g}_0{k}';piv[bi[n]]=J[ix[n]];par[bi[n]]=bi['hand'] if k==1 else bi[f'{g}_0{k-1}']
# weights collapsed to these bones
Wb=np.zeros((len(V),len(BONES)))
for i,n in enumerate(N):
    m={'lowerarm':'fore','hand':'hand'}.get(n) or (n if n in bi else 'hand')
    Wb[:,bi[m]]+=W0[:,i]
Wb/=Wb.sum(1,keepdims=True)
n_=np.array([0,0,-1.0])
AX={}
for g in FING[1:]:
    for k in(1,2,3):
        a=J[ix[f'{g}_0{k}']];c=J[ix[f'{g}_0{k+1}']] if k<3 else TIP[g];d=c-a;d/=np.linalg.norm(d);ax=np.cross(d,n_);AX[f'{g}_0{k}']=ax/np.linalg.norm(ax)
# thumb: bends across the palm, toward the little finger side
t1=J[ix['thumb_02']]-J[ix['thumb_01']];t2=J[ix['thumb_03']]-J[ix['thumb_02']];t3=TIP['thumb']-J[ix['thumb_03']]
tb=(B@D['tn'] if 'tn' in D.files else np.array([.6,0,.8]));tb-=t3/np.linalg.norm(t3)*(tb@t3)/np.linalg.norm(t3);tb/=np.linalg.norm(tb)
if np.cross(tb,t3)@np.array([-.6,0,-.8])<0:tb=-tb
AX['thumb_02']=AX['thumb_03']=tb
SPREAD=np.array([0,0,1.0])
# pose: dict finger->(spread,mcp,pip,dip) degrees; thumb->(rx,ry,rz of the base, mcp, ip); fore rotvec degrees
def local(pose):
    q={}
    for g in FING[1:]:
        s,a,p,dp=pose[g];q[g+'_01']=Rot.from_rotvec(SPREAD*np.radians(s))*Rot.from_rotvec(AX[g+'_01']*np.radians(a));q[g+'_02']=Rot.from_rotvec(AX[g+'_02']*np.radians(p));q[g+'_03']=Rot.from_rotvec(AX[g+'_03']*np.radians(dp))
    t=pose['thumb'];q['thumb_01']=Rot.from_rotvec(np.radians(t[:3]));q['thumb_02']=Rot.from_rotvec(tb*np.radians(t[3]));q['thumb_03']=Rot.from_rotvec(tb*np.radians(t[4]))
    q['fore']=Rot.from_rotvec(np.radians(pose.get('fore',(0,0,0))));q['hand']=Rot.identity();return q
def fk(pose):
    q=local(pose);R=[None]*len(BONES);P=np.zeros((len(BONES),3))
    order=[bi['hand'],bi['fore']]+[bi[f'{g}_0{k}'] for g in FING for k in(1,2,3)]
    for i in order:
        n=BONES[i]
        if n=='hand':R[i]=Rot.identity();P[i]=0;continue
        p=par[i];P[i]=P[p]+R[p].apply(piv[i]-piv[p]);R[i]=R[p]*q[n]
    return R,P
def points(pose):
    """named joints in the hand frame"""
    R,P=fk(pose);o={}
    for g in FING:
        for k in(1,2,3):o[f'{g}{k}']=P[bi[f'{g}_0{k}']]
        i=bi[f'{g}_03'];o[g+'T']=P[i]+R[i].apply(TIP[g]-piv[i])
    o['W']=np.zeros(3);i=bi['fore'];e=J[ix['lowerarm']];o['E']=R[i].apply(e);o['E6']=R[i].apply(e*(0.06/np.linalg.norm(e)));o['E12']=o['E6']*2
    return o
def skin(pose,VV=None,WW=None):
    VV=V if VV is None else VV;WW=Wb if WW is None else WW;R,P=fk(pose);out=np.zeros_like(VV)
    for i in range(len(BONES)):
        w=WW[:,i];s=w>1e-4
        if s.any():out[s]+=w[s,None]*(R[i].apply(VV[s]-piv[i])+P[i])
    return out
REST={g:(0,0,0,0) for g in FING[1:]};REST['thumb']=(0,0,0,0,0)
