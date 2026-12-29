"""close photos of what stands near the player: crates, barrels, sandbags, pots and the raised pavements (240 pixels a metre)"""
import numpy as np,json,pickle
from geo import nrm
D=pickle.load(open('/home/claude/town/town.pkl','rb'));CH,LO=D['CH'],D['LO'];P=np.array([l[1] for l in LO]);N=np.array([l[2] for l in LO]);c=np.array([l[0] for l in LO]);g=np.array([CH[k]['group'] for k in c]);AR=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2
W,H=12.8,6.4;V=[]
s,q=np.cos(np.radians(24)),-np.sin(np.radians(24))
dirs=[('top',(0,-1,-1e-4))]+[(f's{k}',(np.sin(a)*s,q,np.cos(a)*s)) for k,a in enumerate((0,np.pi/2,np.pi,3*np.pi/2))]
for G in('pr','cb'):
    for nm,d in dirs:
        d=nrm(d);r=np.cross(d,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,d);m=np.nonzero((g==G)&(-(N[:,0]@d)>.45))[0]
        if not len(m):continue
        a=P[m]@r;b=P[m]@u;x0,x1,y0,y1=a.min(1),a.max(1),b.min(1),b.max(1);w=AR[m].copy();big=(x1-x0>W-.3)|(y1-y0>H-.3)   # long pavements are cut over several photos
        gx=np.arange(x0.min()-.15,x1.max(),.8);gy=np.arange(y0.min()-.15,y1.max(),.8);left=np.ones(len(m),bool);k=0
        # pieces larger than a photo: cover them with a plain grid
        T=[]
        for i in np.nonzero(big)[0]:
            for xx in np.arange(x0[i]-.15,x1[i],W-.6):
                for yy in np.arange(y0[i]-.15,y1[i],H-.6):T.append((xx,yy))
        S=[]
        for t in T:
            if all(abs(t[0]-z[0])>.6*W or abs(t[1]-z[1])>.6*H for z in S):S.append(t)
        for t in S:left&=~((x0>=t[0]+.05)&(x1<=t[0]+W-.05)&(y0>=t[1]+.05)&(y1<=t[1]+H-.05))
        left&=~big
        while left.any():
            best=(0,None)
            for xx in gx:
                k1=left&(x0>=xx+.05)&(x1<=xx+W-.05)
                if not k1.any():continue
                for yy in gy:
                    k2=k1&(y0>=yy+.05)&(y1<=yy+H-.05);v=w[k2].sum()
                    if v>best[0]:best=(v,(xx,yy),k2)
            if best[1] is None:print('left over',left.sum());break
            S.append(best[1]);left&=~best[2]
            if w[left].sum()<.012*w.sum():break
        for t in S:
            C=r*(t[0]+W/2)+u*(t[1]+H/2);dd=(P[m].mean((0,1))-C)@d;C=C+d*dd;V.append(dict(cls='K',name=f'{G}_{nm}_{k}',pos=(C-d*40).tolist(),dir=d.tolist(),width=W,show=[G]));k+=1
        print(G,nm,'photos',k,'uncovered m2',round(w[left].sum(),2))
json.dump(V,open('/home/claude/town/views3.json','w'));print(len(V))
