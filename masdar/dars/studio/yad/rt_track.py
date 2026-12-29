"""marks + measured motion → key poses → smooth motion for every frame → anim.pkl"""
from rt_keys import *
from guardfit import solve_guard
from solve_hand import px
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Slerp
WPX=1920
class Track:
    def __init__(s,keys):
        fr=sorted(keys);s.t=np.array(fr,float);s.p=PchipInterpolator(s.t,np.array([keys[k][1] for k in fr]));q=np.array([keys[k][0].as_quat() for k in fr])
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0:q[i]=-q[i]
        s.r=Slerp(s.t,Rot.from_quat(q));s.f=PchipInterpolator(s.t,np.array([keys[k][2] if len(keys[k])>2 else np.zeros(1) for k in fr]))
    def __call__(s,t):t=float(np.clip(t,s.t[0],s.t[-1]));return s.r(t),s.p(t),s.f(t)
def quats(x):q=rig.local(pose(np.r_[np.zeros(6),x]));return np.array([q[n].as_quat() for n in rig.BONES])
def P3(h):return h[0].apply(points(np.r_[np.zeros(6),h[2]][None])[0])+h[1]
def err(G,h,L):u=px(G[0].apply(P3(h))+G[1]);return {m:int(np.hypot(*(u[KEY.index('S' if m=='W' else m)]-np.array(v[:2])))) for m,v in L.items()}
def fitviews(T,h0,V,wt,starts=1,contact=(),jit=.4,seed=1,n=60,shape=None):
    best=None;rng=np.random.default_rng(seed)
    for s in range(starts):
        x=np.r_[h0[1],np.zeros(3),h0[2]]
        if s:x[3:6]+=rng.normal(0,jit,3);x[:3]+=rng.normal(0,.015,3);x[6:]+=rng.normal(0,8,24)
        x,c=fit(T,h0[0],x,None,V,wt=wt,contact=contact,n=n,shape=shape)
        if best is None or c<best[1]:best=(x,c)
    x=best[0];R,p,ps=world(x,h0[0]);return (R,p,np.clip(x[6:],LO,HI)),best[1]
def rt(w,i):x=RT[w]['x'][i];return Rot.from_quat(RT[w]['h'][i][3:])*Rot.from_rotvec(x[3:6]),x[:3],np.clip(x[6:],LO,HI)
def cam(P,h):g=mul(P,(h[0],h[1]));return g[0],g[1],h[2]
LOG='-v' in sys.argv
def say(*a):
    if LOG:print(*a)
def ak():
    G={k:gunpose('ak',k-3) for k in range(3,76)};a=OLD['A']['ak'];mg={k:(Rot.from_quat(a['mag'][k-3][3:]),a['mag'][k-3][:3]) for k in range(3,76)}
    guard=solve_guard(LOG);hk={}
    for k in(3,3.7):hk[k]=cam(G[3],guard)
    # grip on the magazine
    V=[(*mul(G[k],mg[k]),L) for k,L in marks.HOLD.items() if k>9];i=15;m=mg[18];T0=inv(m);T=T0[0].apply(S['ak']['p'][i])+T0[1];h0=rt('ak',i);h0=(*mul(T0,(h0[0],h0[1])),h0[2])
    hold,c=fitviews(T,h0,V,.10,16);say('hold',round(c,1),{k:err(mul(G[k],mg[k]),hold,L) for k,L in marks.HOLD.items() if k>9})
    w_=np.full(22,.5);w_[21]=.04;ht={}
    for k,L in marks.HOLD.items():ht[k],c=fitviews(P3(hold)[:22],hold,[(*mul(G[k],mg[k]),L)],w_*(.3 if k==9 else 1));say('hold',k,err(mul(G[k],mg[k]),ht[k],L))
    ht=Track(ht)
    for k in range(9,40):hk[k]=cam(mul(G[k],mg[k]),ht(k))
    for k,L in marks.AK.items():
        i=k-3;T=S['ak']['p'][i];h0=rt('ak',i);w=np.full(22,.10)
        if k in(5,67,69):T=P3(guard)[:22];h0=guard;w=np.full(22,.12 if k!=69 else .3)
        if k in(47,49,61,63):w=np.full(22,.045)
        h,c=fitviews(T,h0,[(*G[k],L)],w,12,seed=k);hk[k]=cam(G[k],h);say(k,round(c,1),err(G[k],h,L))
    for k in range(71,76):hk[k]=cam(G[k],guard)
    return G,Track(hk),None,mg,PchipInterpolator(np.arange(3,76),a['aux'])
def mirM(R,p):SM=np.diag([-1.,1,1]);return Rot.from_matrix(SM@R.as_matrix()@SM),np.asarray(p)*[-1,1,1]
def right(view,T,h0,wfree):
    G={k:gunpose('deagle',k-8) for k in view};V=[(*mirM(*G[k]),{m:(WPX-v[0],v[1],*(v[2:])) for m,v in L.items()}) for k,L in view.items()];w=np.full(22,wfree);w[:4]=.05
    h,c=fitviews(T,h0,V,w,6,jit=.2);say('right',round(c,1),{k:err(v[:2],h,v[2]) for k,v in zip(view,V)});return h
def de():
    G={k:gunpose('deagle',k-8) for k in range(8,74)};hk={};ax=np.array([0,-1,.14]);ax/=np.linalg.norm(ax);a=OLD['A']['deagle']
    # how far the new magazine is out of the grip, from the thumb that pushes it
    hold=rt('deagle',33-8);tip=lambda h:P3(h)[KEY.index('thumbT')];L=[]
    Z=np.zeros(3);I=Rot.identity();d={}
    from scipy.optimize import least_squares as LS
    for k,uv in marks.THUMB.items():
        if k>=33:continue
        f=lambda v:np.r_[(px(G[k][0].apply(tip(hold)+ax*v[0]+np.array([v[1],0,v[2]]))+G[k][1])-uv)/6,v[1]/.012,v[2]/.012];r=LS(f,[.05,0,0]).x;d[k]=r;say('mag',k,r.round(3))
    mp=np.concatenate([v[0] for v in __import__('ov').glb('deagle.glb')['mag']]);top=mp[mp[:,1]>mp[:,1].max()-.012];fr=np.array([[top[:,0].min(),top[:,1].max(),top[:,2].min()],[top[:,0].max(),top[:,1].max(),top[:,2].max()]])
    for k,uv in marks.MAGTOP.items():
        f=lambda v:np.r_[((px(G[k][0].apply(fr.mean(0)+ax*v[0]+np.array([v[1],0,v[2]]))+G[k][1])-np.mean(uv,0))/6).ravel(),v[1]/.03,v[2]/.03];r=LS(f,[.2,-.03,0]).x;d[k]=r;say('magtop',k,r.round(3))
    d0=lambda x,rx=0,dz=0:(ax*x+np.array([0,0,dz]),(rx,0,0))
    mk={8:d0(0),12:d0(0),14:d0(.010),16:d0(.045),18:d0(.135,.15),20:d0(.26,.4),21:d0(.45,.6),22:d0(.5)}
    for k,r in sorted(d.items()):mk[k]=(ax*max(0,r[0]*(.78 if k>=27 else .82))+np.array([r[1],0,r[2]]),(0,0,.10 if k<27 else 0))
    p25=mk[25][0];mk[23]=(p25+(p25-mk[26][0])*1.6+ax*.03,(0,0,.2));mk[32]=d0(0);mk[83]=d0(0)
    mt=Track({k:(Rot.from_rotvec(v[1]),v[0]) for k,v in mk.items()});mg={k:mt(k)[:2] for k in range(8,74)}
    # left hand
    ds=rt('deagle',0)
    hk[8]=cam(G[8],ds);off=lambda k,h,v:(lambda c:(c[0],c[1]+np.array(v),c[2]))(cam(G[k],h))
    hk[10]=off(10,ds,(-.030,-.040,0));hk[12]=off(12,ds,(-.07,-.16,.02));hk[16]=off(16,hold,(-.10,-.26,.05));hk[22]=off(22,hold,(-.10,-.26,.05))
    for k in range(24,33):hk[k]=cam(mul(G[k],mg[k]),hold)
    for k in(33,34):hk[k]=cam(G[k],hold)
    aux=PchipInterpolator([1,45,48,49,50,51,52,53,54,55,56,83],[0,0,0,.010,.032,.055,.058,.058,.040,.008,0,0])
    # one overhand grip on the slide, carried back with it
    C=[]
    for g,z in(('index',.060),('middle',.038),('ring',.017),('pinky',-.002)):C+=[(g+'1',(-.012,.092,z),.012),(g+'2',(.033,.074,z),.009),(g+'3',(.036,.050,z),.012),(g+'T',(.026,.030,z+.002),.012)]
    C+=[('thumbT',(.006,.050,.104),.025),('thumb3',(-.022,.056,.100),.030)]
    shift=lambda k:mul(G[k],(I,np.array([0,0,float(aux(k))])));V=[(*shift(k),marks.DE[k]) for k in(45,47,49,51,53)];h0=rt('deagle',47-8);T=S['deagle']['p'][47-8]
    grip,c=fitviews(T,h0,V,.03,16,contact=C,jit=.5);say('slide grip',round(c,1),{k:err(v[:2],grip,v[2]) for k,v in zip((45,47,49,51,53),V)},'contact',{q[0]:int(1000*np.linalg.norm(P3(grip)[KEY.index(q[0])]-np.array(q[1]))) for q in C})
    FLAT=np.r_[[0,10,-14,4,6],np.tile([0,16,22,14],4),[0,0,0]];FLAT[[11-6,15-6,19-6,23-6]]=[1,0,-1,-3]
    for k,Lm in marks.DE.items():
        i=k-8
        if k in(45,47,49,51,53):
            w=np.full(22,.55);w[21]=.05;h,c=fitviews(P3(grip)[:22],grip,[(*shift(k),Lm)],w,1);hk[k]=cam(shift(k),h);say(k,'slide',err(shift(k),h,Lm));continue
        if k==54:hk[k]=(hk[53][0],hk[53][1]+np.array([.012,-.035,.0]),hk[53][2]);continue
        T=S['deagle']['p'][i];h0=rt('deagle',i);w=np.full(22,.10);sh=None
        if k in(36,37):w=np.full(22,.05)
        if k in(36,37,39,41):
            from solve_hand import basis
            REL={36:[0,24,34,20],37:[0,24,34,20],39:[0,14,18,12],41:[0,14,16,10]}[k];SH=np.r_[{36:[0,0,-6,4,8],37:[0,0,-6,4,8],39:[0,10,-14,4,6],41:[0,6,-10,6,8]}[k],np.tile(REL,4),[0,0,0]].astype(float)
            if k in(39,41):SH[16:19]+=[8,10,6];SH[20:23]+=[14,14,8]
            f_,b_={36:((.30,.74,-.60),(-.90,.36,-.05)),37:((.32,.78,-.54),(-.92,.34,-.06)),39:((.42,.82,-.38),(-.82,.42,.10)),41:((.62,.70,-.34),(-.62,.62,.34))}[k];z={36:-.47,37:-.45,39:-.41,41:-.35}[k]
            p=np.array([(Lm['W'][0]-960)/1248*-z,-(Lm['W'][1]-540)/1248*-z,z]);h0=(*mul(inv(G[k]),(basis(f_,b_),p)),SH.copy());T=P3(h0)[:22];w=np.full(22,.05);sh=(SH,np.r_[[14]*5,[7]*16,[30]*3])
        if k>=59:
            from solve_hand import basis
            z=-.40;p=np.array([(Lm['W'][0]-960)/1248*-z,-(Lm['W'][1]-540)/1248*-z,z]);h0=(*mul(inv(G[k]),(basis((.86,.32,-.38),(-.25,.86,.42)),p)),FLAT.copy());T=P3(h0)[:22];w=np.full(22,.14);sh=(FLAT,np.r_[[8]*5,[6]*16,[30]*3])
        h,c=fitviews(T,h0,[(*G[k],Lm)],w,10 if k<59 and sh is None else 1,seed=k,shape=sh);hk[k]=cam(G[k],h);say(k,round(c,1),'z',round(float(hk[k][1][2]),2),err(G[k],h,Lm))
    hk[56]=(hk[54][0],hk[54][1]+np.array([.0,-.13,-.02]),hk[54][2])
    hk[64]=off(64,ds,(-.025,-.045,0))
    for k in(67,)+tuple(range(69,74)):hk[k]=cam(G[k],ds)
    # right hand: the thumb lies along the frame, goes up on the slide while the magazine changes
    r0=right(marks.R0,S['deagle_r']['p'][0],rt('deagle_r',0),.5);r1=right(marks.R1,S['deagle_r']['p'][18],rt('deagle_r',18),.5)
    w=PchipInterpolator([8,17,20,23,25,30,33,36,83],[0,0,.45,.95,1,1,.25,0,0]);rt_=Track({0:r0,1:r1});rr=[rt_(float(w(k))) for k in range(8,74)]
    return G,Track(hk),rr,mg,aux
A={};RH={};IDN={}
def pack(R,p,x,mirror=False):
    b=quats(x);q=R.as_quat()
    if mirror:R,p=mirM(R,p);q=R.as_quat();b=b*np.array([1,-1,-1,1])
    return np.r_[p,q],b
def cont(h,b):
    h=np.array(h);b=np.array(b)
    for i in range(1,len(h)):
        if h[i,3:]@h[i-1,3:]<0:h[i,3:]*=-1
        s=np.sign((b[i]*b[i-1]).sum(-1));s[s==0]=1;b[i]*=s[:,None]
    return h,b
def build():
    import rt_bake as B
    for w,(G,tr,rr,mg,aux) in(('ak',ak()),('deagle',de())):
        a=dict(OLD['A'][w]);h=[];b=[]
        for k in sorted(G):
            R,p,x=tr(k);r=mul(inv(G[k]),(R,p));y=pack(r[0],r[1],x);h.append(y[0]);b.append(y[1])
        a['lh'],a['lb']=cont(h,b);a['mag'],_=cont([np.r_[mg[k][1],mg[k][0].as_quat()] for k in sorted(G)],[np.ones((17,4))]*len(G));a['aux']=[float(aux(k)) for k in sorted(G)]
        if rr:y=[pack(*r,True) for r in rr];a['rh'],a['rb']=cont([q[0] for q in y],[q[1] for q in y]);RH[w]=(a['rh'][0],a['rb'][0])
        else:hh,bb=B.seqout(RT[w+'_r0'],True);RH[w]=(hh[0],bb[0])
        # rest = the pose in his picture (last frame of the rifle clip); the clip starts and ends exactly there
        ks=sorted(G);first,last=G[ks[0]],G[ks[-1]];rest=last if w=='ak' else first;C=mul(rest,inv(first if w=='ak' else last));rv=C[0].as_rotvec();gd=[]
        for k in ks:
            u=(k-ks[0])/9 if w=='ak' else (ks[-1]-k)/9;u=min(1,max(0,u));u=1-u*u*(3-2*u);g=mul((Rot.from_rotvec(rv*u),C[1]*u),G[k]);d=mul(g,inv(rest));gd.append(np.r_[d[1],d[0].as_quat()])
        a['gun'],_=cont(gd,[np.ones((17,4))]*len(gd));IDN[w]=rest;say('rest shift',w,(C[1]*1000).round(1),np.degrees(rv).round(1))
        A[w]=a
    pickle.dump(dict(A=A,ID=IDN,RH=RH),open('anim.pkl','wb'))
if __name__=='__main__':
    build();import rt_bake as B;B.A.update(A);B.RH.update(RH)
    if 'ak' in sys.argv:B.sheet('ak',[3,5,7,9,12,16,18,21,31,33,35,38,41,43,45,47],'/tmp/rk1.jpg',(200,60,960,540));B.sheet('ak',[49,51,53,55,57,59,61,63,64,65,66,67,68,69,70,72],'/tmp/rk2.jpg',(200,60,960,540))
    if 'de' in sys.argv:B.sheet('deagle',[8,10,12,16,21,25,27,30,33,35,36,37,39,41,43,45],'/tmp/rd1.jpg',(320,60,960,540));B.sheet('deagle',[46,47,49,50,51,52,53,54,55,57,59,61,64,67,70,73],'/tmp/rd2.jpg',(320,60,960,540))
