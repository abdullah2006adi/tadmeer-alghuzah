from rt_keys import *
from solve_hand import px,basis
V75=dict(thumbT=(1182,724,1.2),thumb3=(1170,802,.9),thumb2=(1172,878,.5),W=(1158,930,.8),E6=(1116,1055,.9))
V3=dict(thumbT=(1160,702,1.2),thumb3=(1148,785,.9),thumb2=(1150,863,.5),W=(1132,922,.8),E6=(1085,1052,.9))
C=[('thumbT',(-.028,.036,-.320),.012),('thumb3',(-.034,.030,-.288),.010),('thumb2',(-.040,.014,-.252),.012)]
for i,(g,z,ln) in enumerate((('index',-.296,.046),('middle',-.273,.048),('ring',-.250,.046),('pinky',-.230,.036))):
    C+=[(g+'1',(-.026,-.008,z),.010),(g+'2',(.018,-.006,z-.004),.010),(g+'T',(.029,ln-.006,z-.004),.010)]
C+=[('W',(-.050,-.045,-.200),.035)]
def solve_guard(verbose=True):
    best=None;rng=np.random.default_rng(3);views=[(*gunpose('ak',72),V75),(*gunpose('ak',0),V3)];R0=basis((.35,.45,-.75),(-.35,-.8,-.5))
    for s in range(24):
        x=np.zeros(30);x[:3]=(-.045,-.05,-.2);x[11:27]=np.tile([0,30,45,30],4)
        if s:x[3:6]=rng.normal(0,.5,3);x[:3]+=rng.normal(0,.02,3);x[6:]+=rng.normal(0,10,24)
        x,c=fit(None,R0,x,None,views,contact=C,n=80)
        if best is None or c<best[1]:best=(x,c)
    x=best[0];R,p,ps=world(x,R0);o=points(np.r_[x[:6],np.clip(x[6:],LO,HI)][None])[0]
    if verbose:
        for G,L in((gunpose('ak',72),V75),(gunpose('ak',0),V3)):print('guard px',{m:int(np.hypot(*(px(G[0].apply(R.apply(o[KEY.index('S' if m=='W' else m)])+p)+G[1])-np.array(v[:2])))) for m,v in L.items()})
        print('guard cost',round(best[1],2),'contact mm',{c[0]:int(1000*np.linalg.norm(R.apply(o[KEY.index(c[0])])+p-np.array(c[1]))) for c in C},{g:[int(q) for q in v] for g,v in ps.items()})
    return R,p,np.clip(x[6:],LO,HI)
