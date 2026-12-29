import sys,time
from retarget import *
S=pickle.load(open('/tmp/src.pkl','rb'));t0=time.time();res={}
from concurrent.futures import ProcessPoolExecutor
def seq(k):
    T=S[k]['p'];H=S[k]['h'];n=len(T);xs=[];Rs=[];pr=None;cs=[]
    for i in range(n):
        R0=Rot.from_quat(H[i,3:]);x0=np.zeros(30);x0[:3]=H[i,:3];x0[11:27]=20
        if pr is not None:
            x0=pr.copy();x0[:3]=H[i,:3]+(pr[:3]-H[i-1,:3]);pv=x0.copy()
        else:pv=None
        x,c=fit(T[i],R0,x0,pv);xs.append(x);Rs.append(R0);cs.append(c);pr=x
    # error in mm
    P=[];
    for i in range(n):
        R,p,ps=world(xs[i],Rs[i]);o=rig.points(ps);P.append(np.array([R.apply(o[m])+p for m in KEY[:22]]))
    e=np.linalg.norm(np.array(P)-T,axis=2)*1000
    return k,np.array(xs),H,e,cs
if __name__=='__main__':
    with ProcessPoolExecutor(2) as ex:
        for k,xs,H,e,cs in ex.map(seq,['ak','deagle','deagle_r','ak_r0','deagle_r0']):
            res[k]=dict(x=xs,h=H);print(k,'mean err mm',{m:round(float(v),1) for m,v in zip(KEY,e.mean(0))},'worst frame',int(e.mean(1).argmax()),round(float(e.mean(1).max()),1),round(time.time()-t0))
    pickle.dump(res,open('/tmp/rt.pkl','wb'))
