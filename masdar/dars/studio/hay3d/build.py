import sys;sys.path.insert(0,'/home/claude/town')
from geo import *;import geo
from phlib import load
R=rng;PLO=np.load('phlo.npz')
U_=lambda a,b:float(R.uniform(a,b))
def poly(f,st,mat,d=0,HIon=True,LOon=True):
    """flat polygon on the facade plane, st = list of (s,t) counter clockwise"""
    P=np.array([f.P(s,t,d) for s,t in st]);uv=np.array(st)+f.off
    if HIon:hi(f.g,mat,P,uv,f.fuv(st))
    if LOon:
        sc=np.mean([q[0] for q in st]);nm,a0=f.bd(sc);c=BOARDS[nm]['chart']
        for i in range(1,len(st)-1):t=[0,i,i+1];lo(c,P[t],np.repeat(f.n[None],3,0),[(st[k][0]-a0,f.tt(st[k][1])) for k in t],mdet(mat),uv[t])
def ph(model,g,pos,ry=0,s=1.0,nodes=None,rx=0,rz=0,key=None,px=96,lo_=True,hi_=True,dn=None):
    M=Ry(ry)@Rx(rx)@Rz(rz)*np.broadcast_to(np.asarray(s,float),(3,));Mi=np.linalg.inv(M).T;pos=np.asarray(pos,float);k=key or model
    if hi_:
        for name,pr in load(model)[0]:
            if nodes and name not in nodes:continue
            for p in pr:
                N=p['N']@Mi.T;N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;uv=p['uv'].copy();uv[:,1]=1-uv[:,1];hi(g,f"ph:{model}:{p['mat']}",p['P']@M.T+pos,uv,None,p['T'],N)
    if lo_ and k+'|P' in PLO:
        P=PLO[k+'|P'];N=PLO[k+'|N'];Uv=PLO[k+'|U'];nm=int(PLO[k+'|m'][0]);c=chart(nm,1,px,g)
        n=(N.reshape(-1,3)@Mi.T);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;n=n.reshape(-1,3,3);q=(P.reshape(-1,3)@M.T+pos).reshape(-1,3,3)
        for i in range(len(P)):lo(c,q[i],n[i],Uv[i],dn or 0,Uv[i]*2)
def ry_of(f):return math.atan2(f.n[0],f.n[2])      # model front (+z) turned to the wall normal
# ------------------------------------------------------------------ wall furniture
def leaf(f,s0,s1,t0,t1,d0,d1,mat,LOon=False,g=None):
    g=g or f.g;b=lambda a,b_,c,e,x,y:f.box(a,b_,c,e,x,y,mat,g,.003,48,True,False)
    b(s0,s0+.055,t0,t1,d0,d1);b(s1-.055,s1,t0,t1,d0,d1);tm=(t0+t1)/2
    for a,h in((t0,.08),(tm-.03,.06),(t1-.07,.07)):b(s0+.055,s1-.055,a,a+h,d0,d1)
    Rm=np.stack([f.u,Y,f.n],1)
    for lo_t,hi_t in((t0+.08,tm-.03),(tm+.03,t1-.07)):
        n=max(2,int((hi_t-lo_t)/.052))
        for i in range(n):
            t=lo_t+(i+.5)*(hi_t-lo_t)/n;boxw(g,mat,f.P((s0+s1)/2,t,(d0+d1)/2),((s1-s0)/2-.055,.004,.024),Rm@Rx(.62),0,0,True,False)
    if LOon:f.box(s0,s1,t0,t1,d0,d1,mat,g,0,72,False,True)
def win(f,sc,tc,kind=0,w=1.0,h=1.55,surround=False,fr=None,open_=None):
    s0,s1,t0,t1=sc-w/2,sc+w/2,tc-h/2,tc+h/2;d=.18;f.hole(s0,s1,t0,t1);f.recess(s0,s1,t0,t1,d);f.marks.append(('sill',s0-.12,s1+.12,t0-.1))
    f.box(s0-.13,s1+.13,t0-.11,t0,0,.13,'cap');f.box(s0-.17,s1+.17,t1+.03,t1+.17,0,.075,'cap')
    if surround:
        for a,b in((s0-.13,s0-.01),(s1+.01,s1+.13)):f.box(a,b,t0,t1+.03,0,.035,'cap')
    fm=fr or {0:'wood_frame',1:'wood_blue',2:'wood_brown',3:'wood_frame'}[kind];f.front(s0,s1,t0,t1,-d+.012,'glass',True,False);f.front(s0,s1,t0,t1,-d+.055,'glass',False,True)
    b=lambda a,b_,c,e,x=-.165,y=-.115:f.box(a,b_,c,e,x,y,fm,None,.004,0,True,False)
    if kind!=1 and R.random()<.62:
        full=R.random()<.35;cm=['curt_w','curt_c','curt_w','curt_r'][R.integers(4)]
        for a,e in(((s0,s1),) if full else((s0,s0+w*U_(.26,.4)),(s1-w*U_(.26,.4),s1))):p0=U_(0,6);grid(f.g,cm,lambda u,v:f.P(a+u*(e-a),t0+v*h,-d-.03+.018*math.sin(u*(e-a)*46+p0)+.008*math.sin(u*(e-a)*97)),40,2,e-a,h,0,True,False)
        f.front(s0,s1,t0,t1,-d-.35,'dark',True,False)
        HI_=HI[(f.g,'glass')];[k.pop() for k in HI_[:5]];HI_[5]-=4;f.front(s0,s1,t0,t1,-d+.012,'glass_shop',True,False)
    if kind!=1:
        b(s0,s0+.05,t0,t1);b(s1-.05,s1,t0,t1);b(s0,s1,t0,t0+.055);b(s0,s1,t1-.05,t1);b(sc-.035,sc+.035,t0,t1,-.165,-.1)
        for k in(.36,.68):b(s0+.04,s1-.04,t0+h*k-.014,t0+h*k+.014,-.16,-.125)
    if kind==1:leaf(f,s0+.01,sc-.005,t0+.01,t1-.01,-.075,-.035,fm);leaf(f,sc+.005,s1-.01,t0+.01,t1-.01,-.07,-.03,fm);f.front(s0,s1,t0,t1,-.04,fm,False,True)
    if kind==2:
        for i in range(7):s=s0+(i+.5)*w/7;tube(f.g,'iron',[f.P(s,t0,.0),f.P(s,t1,.0)],.008,6,0,True,False)
        for k in(.08,.35,.65,.92):boxw(f.g,'iron',f.P(sc,t0+h*k,0),(w/2+.02,.012,.004),np.stack([f.u,Y,f.n],1),0,0,True,False)
    if kind==3:
        m=open_ or 'wood_green';leaf(f,s0-w/2-.015,s0-.015,t0,t1,.025,.06,m,True);leaf(f,s1+.015,s1+w/2+.015,t0,t1,.025,.06,m,True)
def balcdoor(f,sc,t,w=1.15,h=2.25,mat='wood_green',half=False):
    s0,s1=sc-w/2,sc+w/2;f.hole(s0,s1,t,t+h);f.recess(s0,s1,t,t+h,.2);f.box(s0-.16,s1+.16,t+h+.03,t+h+.18,0,.08,'cap');f.front(s0,s1,t,t+h,-.185,'dark',True,False);f.front(s0,s1,t,t+h,-.06,mat,False,True)
    leaf(f,s0+.01,sc-.004,t+.01,t+h-.01,-.09,-.05,mat);leaf(f,sc+.004,s1-.01,t+.01,t+h-.01,-.09,-.05,mat)
def archring(f,sc,w,h,d,rw=.2,seg=14,mat='cap'):
    r=w/2;c=h-r;A_=np.linspace(0,np.pi,seg+1);ed=[f.W+1,0]
    for i in range(seg):
        a,b=A_[i],A_[i+1];g=.006/(r+rw) if i%1==0 else 0;q=[(sc+r*math.cos(a),c+r*math.sin(a)),(sc+(r+rw)*math.cos(a+g),c+(r+rw)*math.sin(a+g)),(sc+(r+rw)*math.cos(b-g),c+(r+rw)*math.sin(b-g)),(sc+r*math.cos(b),c+r*math.sin(b))];poly(f,q,mat,d)
        o1,o2=q[1],q[2];quad(f.g,mat,[f.P(*o1,0),f.P(*o2,0),f.P(*o2,d),f.P(*o1,d)][::1],40)
    for s in(-1,1):
        a,b=sorted((sc+s*r,sc+s*(r+rw)));n=max(1,int(c/.34))
        for i in range(n):f.box(a,b,i*c/n+.003,(i+1)*c/n-.003,0,d,mat,None,.01,40)
def spandrel(f,sc,w,h,mat,seg=14,depth=.3,rmat=None):
    """fills the corners above a round arch inside the rectangular hole and lines the arch"""
    r=w/2;c=h-r;X=np.linspace(0,np.pi,seg+1);f.hole(sc-r,sc+r,0,h)
    for i in range(seg):
        a,b=X[i],X[i+1];p,q=(sc+r*math.cos(a),c+r*math.sin(a)),(sc+r*math.cos(b),c+r*math.sin(b));poly(f,[q,p,(p[0],h),(q[0],h)],mat);quad(f.g,rmat or mat,[f.P(*q,0),f.P(*q,-depth),f.P(*p,-depth),f.P(*p,0)],56)
    m=rmat or mat;quad(f.g,m,[f.P(sc-r,0,0),f.P(sc-r,0,-depth),f.P(sc-r,c,-depth),f.P(sc-r,c,0)],56);quad(f.g,m,[f.P(sc+r,0,-depth),f.P(sc+r,0,0),f.P(sc+r,c,0),f.P(sc+r,c,-depth)],56)
def adoor(f,sc,w=1.5,h=2.6,step=True):
    spandrel(f,sc,w,h,f.mat);archring(f,sc,w,h,.05);k=w/1.93;f.front(sc-w/2,sc+w/2,0,h,-.29,'dark',True,False);ph('large_castle_door',f.g,f.P(sc+.045*k,0,-.27),ry_of(f),(k,h/2.86,1.0),['large_castle_door_left','large_castle_door_right'],lo_=False)
    P=[f.P(sc-w/2,0,-.2),f.P(sc+w/2,0,-.2),f.P(sc+w/2,h,-.2),f.P(sc-w/2,h,-.2)];f.front(sc-w/2,sc+w/2,0,h,-.2,'door',False,True)
    if step:f.box(sc-w/2-.3,sc+w/2+.3,0,.16,0,.44,'cap',f.t,.015,80,P=False)
def roller(f,sc,w,h,mat,open_=0.0):
    s0,s1=sc-w/2,sc+w/2;f.hole(s0,s1,0,h);f.recess(s0,s1,0,h,.2);b0=h-.3;tb=open_*h
    grid(f.g,mat,lambda u,v:f.P(s0+u*w,tb+v*(b0-tb),-.13+.011*math.cos(v*(b0-tb)/.078*2*math.pi)),1,int((b0-tb)/.013),w,b0-tb,0,True,False)
    f.box(s0+.0,s1-.0,b0,h,-.2,.02,mat,None,.01);f.box(s0,s0+.06,0,b0,-.16,-.09,'metal_dark',None,.004,0,True,False);f.box(s1-.06,s1,0,b0,-.16,-.09,'metal_dark',None,.004,0,True,False);f.box(s0+.05,s1-.05,tb,tb+.07,-.15,-.095,'metal_dark',None,.006,0,True,False)
    for s in(sc-.35*w,sc+.35*w):f.box(s-.04,s+.04,tb+.02,tb+.1,-.1,-.075,'iron',None,.004,0,True,False)
    if open_:
        f.front(s0,s1,0,b0,-.12,mat,False,True)
    else:f.front(s0,s1,0,b0,-.12,mat,False,True)
def room(f,s0,s1,h,dep,wallm='plaster_in'):
    """lit shop interior behind the window plane (film only)"""
    P=f.P;q=lambda *k:quad(f.g,k[0],[P(*a) for a in k[1:]],0,True,False)
    q(wallm,(s0,0,-dep),(s1,0,-dep),(s1,h,-dep),(s0,h,-dep));q(wallm,(s0,0,-.4),(s0,0,-dep),(s0,h,-dep),(s0,h,-.4));q(wallm,(s1,0,-dep),(s1,0,-.4),(s1,h,-.4),(s1,h,-dep));q('conc',(s0,.02,-.2),(s1,.02,-.2),(s1,.02,-dep),(s0,.02,-dep));q(wallm,(s0,h,-dep),(s1,h,-dep),(s1,h,-.2),(s0,h,-.2))
    n=max(1,int((s1-s0)/1.6))
    for i in range(n):c=s0+(i+.5)*(s1-s0)/n;q('emit',(c-.5,h-.03,-dep*.55),(c+.5,h-.03,-dep*.55),(c+.5,h-.03,-dep*.55+.14),(c-.5,h-.03,-dep*.55+.14))
BK=['book_r','book_b','book_g','book_k','book_y','book_w']
def shelf(f,s0,s1,h,d,rows,kind):
    """shelving that faces the street, d = depth of its back"""
    f.box(s0,s0+.03,0,h,d,d+.3,'wood_brown',None,.003,0,True,False);f.box(s1-.03,s1,0,h,d,d+.3,'wood_brown',None,.003,0,True,False)
    for i in range(rows+1):
        t=.08+i*(h-.1)/rows;f.box(s0,s1,t-.025,t,d,d+.3,'wood_brown',None,.003,0,True,False)
        if i==rows:break
        room_=(h-.1)/rows-.05;s=s0+.05
        while s<s1-.08:
            if kind=='book':
                w=U_(.018,.05);hh=min(room_,U_(.2,.31))
                if R.random()<.06:s+=U_(.05,.2);continue
                f.box(s,s+w*.94,t,t+hh,d+.05,d+.05+U_(.16,.22),BK[R.integers(6)],None,0,0,True,False);s+=w
            elif kind=='bread':
                w=U_(.16,.26);c=f.P(s+w/2,t+.05,d+.17);tube(f.g,'bread',[c-f.u*w*.45,c-f.u*w*.25,c,c+f.u*w*.25,c+f.u*w*.45],[.012,.05,.06,.05,.012],10,0,True,False);s+=w+.02
            else:
                w=U_(.09,.16);hh=min(room_-.02,U_(.12,.28));f.box(s,s+w*.92,t,t+hh,d+.05,d+.05+w,['tin_r','tin_g','tin_b','tin_y','tin_w'][R.integers(5)],None,.006,0,True,False);s+=w
def shopfront(f,sc,w,h,kind,fm='wood_green'):
    s0,s1=sc-w/2,sc+w/2;f.hole(s0,s1,0,h);f.recess(s0,s1,0,h,.34);f.front(s0,s1,0,h,-.26,'glass',False,True);b=lambda a,b_,c,e,x=-.32,y=-.24,m=fm:f.box(a,b_,c,e,x,y,m,None,.006,0,True,False)
    door=1.15;n=3;x=s0;W=(w-door)/n
    for i in range(n+1):b(s0+i*W-(.04 if i else 0),s0+i*W+.05,0,h)
    b(s1-.07,s1,0,h);b(s0,s1,h-.09,h);b(s0,s1,h-.72,h-.65);b(s0,s0+n*W,0,.42,-.31,-.25);
    for i in range(n):b(s0+i*W+.1,s0+(i+1)*W-.1,.08,.34,-.25,-.232);f.front(s0+i*W,s0+(i+1)*W,.42,h-.72,-.285,'glass_shop',True,False)
    f.front(s0,s1,h-.65,h-.09,-.285,'glass_shop',True,False)
    d0=s0+n*W+.05;b(d0,d0+.1,.02,h-.72,-.3,-.25);b(s1-.17,s1-.07,.02,h-.72,-.3,-.25);b(d0,s1-.07,.02,.3,-.3,-.25);b(d0,s1-.07,h-.85,h-.72,-.3,-.25);b(d0,s1-.07,1.0,1.08,-.3,-.25);f.front(d0,s1-.07,.3,h-.8,-.278,'glass_shop',True,False);tube(f.g,'brass',[f.P(d0+.05,.95,-.24),f.P(d0+.05,.95,-.19),f.P(d0+.05,1.2,-.19),f.P(d0+.05,1.2,-.24)],.012,8,0,True,False)
    room(f,s0+.02,s1-.02,h+.15,2.6)
    k=max(2,int(w/1.3))
    for i in range(k):a=s0+.1+i*(w-.2)/k;shelf(f,a,a+(w-.2)/k-.06,2.25,-2.55,6 if kind=='book' else 5,kind)
    # window display
    for i in range(n):
        a,e=s0+i*W+.1,s0+(i+1)*W-.12;f.box(a,e,.5,.54,-.85,-.36,'wood_brown',None,.004,0,True,False)
        s=a+.06
        while s<e-.14:
            if kind=='book':
                w_=U_(.15,.2);hh=U_(.2,.28);C=f.P(s+w_/2,.54+hh/2*.96,-.55+U_(-.08,.08));boxw(f.g,BK[R.integers(6)],C,(w_/2,hh/2,.014),np.stack([f.u,Y,f.n],1)@Rx(-.26),0,0,True,False);s+=w_+U_(.03,.1)
            elif kind=='bread':w_=U_(.2,.3);c=f.P(s+w_/2,.59,-.6);tube(f.g,'bread',[c-f.u*w_*.45,c-f.u*w_*.25,c,c+f.u*w_*.25,c+f.u*w_*.45],[.012,.06,.075,.06,.012],10,0,True,False);s+=w_+.03
            else:w_=U_(.1,.16);hh=U_(.14,.3);f.box(s,s+w_,.54,.54+hh,-.6,-.6+w_,['tin_r','tin_g','tin_b','tin_y','tin_w'][R.integers(5)],None,.006,0,True,False);s+=w_+.02
def awning(f,sc,w,t1,t0,proj,mat,val=.24):
    s0,s1=sc-w/2,sc+w/2;g=f.t;fn=lambda u,v:f.P(s0+u*w,t0+(t1-t0)*v+(-.05*math.sin(v*math.pi)-.018*math.sin(u*math.pi*6)**2*math.sin(v*math.pi)),proj*(1-v)+.01)
    grid(g,mat,fn,36,10,w,math.hypot(t1-t0,proj),88,True,True,12,4);grid(g,mat,lambda u,v:fn(u,v)-f.n*.004-Y*.006,2,2,w,math.hypot(t1-t0,proj),40,False,True,12,4,flip=True)
    vf=lambda u,v:f.P(s0+u*w,t0-val*(1-v)*(.72+.28*abs(math.sin(u*math.pi*w/.42))) ,proj+.012+.02*math.sin(u*40)*(1-v));grid(g,mat,vf,90,4,w,val,88,True,True,48,1);grid(g,mat,lambda u,v:vf(u,v)-f.n*.006,2,2,w,val,40,False,True,48,1,flip=True)
    for s in(s0+.03,s1-.03):tube(g,'iron',[f.P(s,t0-.0,proj-.02),f.P(s,t0+.05,.0)],.014,6,40);tube(g,'iron',[f.P(s,t1-.03,.02),f.P(s,t0+.0,proj-.02)],.014,6,40)
    tube(g,'iron',[f.P(s0,t0,proj),f.P(s1,t0,proj)],.016,6,40)
def balcony(f,sc,t,w=4.2,dep=1.2,items=0):
    s0,s1=sc-w/2,sc+w/2;g=f.t;f.box(s0,s1,t-.13,t,0,dep,'cap',g,.02,88,P=False);f.box(s0+.06,s1-.06,t-.2,t-.13,0,dep-.07,'cap',g,.015,56,P=False)
    for s in np.linspace(s0+.35,s1-.35,4):
        pr=[(0,-.2),(dep*.78,-.2),(dep*.74,-.29),(dep*.42,-.36),(dep*.2,-.52),(.05,-.72),(0,-.74)]
        for sd in(-.07,.07):q=np.array([f.P(s+sd,t+b,a) for a,b in pr]);q=q if sd<0 else q[::-1];hi(g,'cap',q,np.array(pr if sd<0 else pr[::-1])+3)
        for(a,b),(c,e) in zip(pr[1:-1],pr[2:]):quad(g,'cap',[f.P(s-.07,t+e,c),f.P(s+.07,t+e,c),f.P(s+.07,t+b,a),f.P(s-.07,t+b,a)],48)
        c=chart(dep,.6,48,g)
        for sd in(-.07,.07):
            q=[f.P(s+sd,t+b,a) for a,b in pr];cc=[(a,b+.75) for a,b in pr]
            for i in range(1,len(pr)-1):T=[0,i,i+1] if sd<0 else[0,i+1,i];lo(c if sd<0 else c,[q[k] for k in T],np.repeat((f.u*(1 if sd>0 else -1))[None],3,0),[cc[k] for k in T],3,[cc[k] for k in T])
    top=t+1.02;m='iron'
    sides=[(lambda x:f.P(s0+.05+x*(w-.1),0,dep-.06),w-.1),(lambda x:f.P(s0+.05,0,.02+x*(dep-.08)),dep-.08),(lambda x:f.P(s1-.05,0,.02+x*(dep-.08)),dep-.08)]
    for fn,L in sides:
        a,b=fn(0),fn(1);up=lambda p,y:np.array([p[0],y,p[2]])
        for y,r in((top,.022),(t+.1,.012),(top-.12,.01)):tube(g,m,[up(a,y),up(b,y)],r,6,56,loseg=4)
        n=int(L/.115)
        for i in range(n+1):
            p=fn(i/n);thick=i%6==0;tube(g,m,[up(p,t+.0 if thick else t+.1),up(p,top)],.013 if thick else .0075,6,40,loseg=3)
            if not thick and i<n:            # scroll ornament
                q=fn((i+.5)/n);dr=nrm(b-a);C=up((p+q)/2 if False else p,t+.55);th=np.linspace(0,2*np.pi,13);tube(g,m,[C+dr*.043*math.sin(k)+Y*.075*math.cos(k) for k in th],.005,5,0,True,False)
    return s0,s1,top,g
def rug(f,s,w,top,dep,mat,L=.95,g=None):
    g=g or f.t;fn=lambda u,v:f.P(s+u*w,top+.03-(1-v)*L-.008*math.sin(u*9)*(1-v),dep-.02+.012*math.sin(u*7+v*3)*(1-v))
    grid(g,mat,fn,14,10,w,L,110,True,True,5,3,uv=lambda u,v:(u,v));grid(g,mat,lambda u,v:f.P(s+u*w,top+.03-(1-v)*L*.55,dep-.1),6,6,w,L*.5,40,True,True,2,2,flip=True,uv=lambda u,v:(u,v*.5));grid(g,mat,lambda u,v:f.P(s+u*w,top+.032,dep-.1+.08*(1-v)),2,2,w,.08,40,True,True,1,1,uv=lambda u,v:(u,.95+.05*v))
def laundry(g,a,b,items,sag=.12):
    a,b=np.asarray(a,float),np.asarray(b,float);L=np.linalg.norm(b-a);dr=(b-a)/L;pt=lambda x:a+dr*x*L-Y*sag*math.sin(x*math.pi);tube(g,'rope',[pt(k) for k in np.linspace(0,1,9)],.004,4,24,loseg=3);side=nrm(np.cross(dr,Y));x=.1/L
    for w,h,m in items:
        if (x*L+w)>L-.1:break
        ph0=U_(0,6);sw=U_(-.06,.06)
        fn=lambda u,v,x=x,w=w,h=h:pt(x+u*w/L)-Y*(1-v)*h*(1-.03*math.sin(u*math.pi))+side*((1-v)*(sw+.035*math.sin(u*8+ph0)+.02*math.sin(u*15+ph0*2)))
        grid(g,m,fn,16,10,w,h,90,True,True,6,3);grid(g,m,lambda u,v:fn(u,v)-side*.006,2,2,w,h,60,False,True,6,3,flip=True);x+=(w+U_(.05,.16))/L
def pipe(f,s,t0,t1,r=.05,mat='pipe',d=None):
    d=d or r+.035;tube(f.t,mat,[f.P(s,t0,d),f.P(s,t1,d)],r,12,72,loseg=6)
    for t in np.arange(t0+.5,t1,1.6):tube(f.t,mat,[f.P(s,t-.035,d),f.P(s,t+.035,d)],r+.012,12,0,True,False);f.box(s-.012,s+.012,t-.02,t+.02,0,d,'iron',f.t,0,0,True,False)
    f.marks.append(('pipe',s-.08,s+.08,t0+.3))
def cables(f,t,s0,s1,n=3,seed=0):
    r=np.random.default_rng(seed+5)
    for k in range(n):
        m=max(2,int((s1-s0)/1.6));S=np.linspace(s0,s1,m+1);tt=t+r.uniform(-.06,.06)+k*.035;P=[]
        for i in range(m):
            sg=r.uniform(.01,.08)
            for x in np.linspace(0,1,7)[:-1]:P.append(f.P(S[i]+(S[i+1]-S[i])*x,tt-sg*math.sin(x*math.pi),.018+.006*k))
        P.append(f.P(S[-1],tt,.018));tube(f.g,'cable',P,r.choice([.006,.008,.011]),6,0,True,False)
def acu(f,s,t,rust=False):
    k='exterior_aircon_unit'+('#r' if rust else '');cx=.51 if rust else -.49;R_=Ry(ry_of(f));p=f.P(s,t+.32,.245)-R_@A(cx,0,0);ph('exterior_aircon_unit',f.t,p,ry_of(f),1.0,['exterior_aircon_unit_rusted' if rust else 'exterior_aircon_unit'],key=k,px=170);f.marks.append(('ac',s-.3,s+.3,t))
    tube(f.t,'cable_w',[f.P(s+.3,t+.4,.1),f.P(s+.42,t+.35,.05),f.P(s+.44,t+1.0,.03),f.P(s+.44,t+1.6,.02)],.014,6,0,True,False)
def lamp(f,s,t):ph('industrial_wall_sconce',f.t,f.P(s,t-.25,0),ry_of(f),1.35,px=110)
def sign(f,sc,tc,w,h,cell,d=.07,frame='metal_dark'):
    f.box(sc-w/2,sc+w/2,tc-h/2,tc+h/2,0,d,frame,None,.006);f.front(sc-w/2+.03,sc+w/2-.03,tc-h/2+.03,tc+h/2-.03,d+.004,'decal',True,False,uv=DEC[cell]);f.marks.append(('sign',sc-w/2,sc+w/2,tc-h/2))
def poster(f,sc,tc,w,h,cell,rz=0):
    P=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)];c,s=math.cos(rz),math.sin(rz);P=[(sc+a*c-b*s,tc+a*s+b*c) for a,b in P];u=DEC[cell];hi(f.g,'decal',[f.P(a,b,.004) for a,b in P],[(u[0],u[1]),(u[2],u[1]),(u[2],u[3]),(u[0],u[3])],f.fuv(P))
# decal sheet cells (u0,v0,u1,v1), v up; filled by decals.py
DECPX={'s_lib':(0,0,1408,494),'s_souq':(0,500,1408,385),'s_bak':(0,890,1408,355),'s_groc':(0,1250,1408,410),'g_ilm':(1420,0,1400,618),'g_iqra':(2840,0,900,635),'p0':(1420,640,420,588),'p1':(1850,640,420,588),'p2':(2280,640,420,588),'p3':(2710,640,420,588),'n1':(3150,640,256,170),'n2':(3420,640,256,170)}
DEC={k:(x/4096,1-(y+h)/2048,(x+w)/4096,1-y/2048) for k,(x,y,w,h) in DECPX.items()}
def cornice(f,t,h=.18,d=.08,mat='cap',ext=.08):f.box(-ext,f.W+ext,t-h/2,t+h/2,0,d,mat);f.marks.append(('ledge',0,f.W,t-h/2))
def parapet(fs,H,h=.55,mat=None,cop=True,merl=None):
    """on top of the listed facades: wall going up, coping stone, optional merlons"""
    for f in fs:
        m=mat or f.mat;f.box(0,f.W,H,H+h,-.25,0,m,None,0,72)
        if cop:f.box(-.05,f.W+.05,H+h,H+h+.08,-.3,.05,'cap',None,.012,72)
        if merl:
            w,mh,gap=merl;n=int((f.W-w)/(w+gap));st=(f.W-w)/n
            for i in range(n+1):f.box(i*st,i*st+w,H+h+.08,H+h+.08+mh,-.27,.0,m,None,.02,64);f.box(i*st-.03,i*st+w+.03,H+h+.08+mh,H+h+.14+mh,-.3,.03,'cap',None,.012,56)
        f.marks.append(('ledge',0,f.W,H+h));f.marks.append(('ledge',0,f.W,H-.02))
def shell(g,x0,x1,z0,z1,H,mat,sides,roof='roof'):
    """film only: roof and the sides nobody sees, to block the light"""
    q=lambda P,m=mat:quad(g,m,P,0,True,False);q([(x0,H,z1),(x1,H,z1),(x1,H,z0),(x0,H,z0)],roof)
    S=dict(s=[(x0,0,z1),(x1,0,z1),(x1,H,z1),(x0,H,z1)],n=[(x1,0,z0),(x0,0,z0),(x0,H,z0),(x1,H,z0)],e=[(x1,0,z1),(x1,0,z0),(x1,H,z0),(x1,H,z1)],w=[(x0,0,z0),(x0,0,z1),(x0,H,z1),(x0,H,z0)])
    for k in 'nsew':
        if k not in sides:q(S[k])
def tank(g,x,y,z,r=.55,h=1.2,mat='tank_w'):
    for a in(-1,1):boxw(g,'conc',(x+a*.3,y+.12,z),(.1,.12,.5),None,.01,48)
    pr=[(.0,r*.96),(.04,r),(h*.3,r),(h*.32,r*.97),(h*.36,r),(h*.62,r),(h*.64,r*.97),(h*.68,r),(h*.94,r),(h,r*.93),(h+.13,r*.42),(h+.16,r*.4),(h+.2,.0)];y0=y+.24;tube(g,mat,[(x,y0+a,z) for a,b in pr],[max(b,.001) for a,b in pr],28,56,loseg=12)
def antenna(g,x,y,z,h=2.2):
    tube(g,'metal_dark',[(x,y,z),(x,y+h,z)],.022,6,24,loseg=3)
    for i in range(6):L=.62-i*.07;tube(g,'metal_dark',[(x-L,y+h*.62+i*.14,z),(x+L,y+h*.62+i*.14,z)],.008,4,24,loseg=3)
def dish(g,x,y,z,ry,r=.42):
    tube(g,'metal_dark',[(x,y,z),(x,y+.55,z)],.025,8,24,loseg=4);M=Ry(ry)@Rx(-.55);C=A(x,y+.72,z)
    for fl in(False,True):grid(g,'metal_white',lambda u,v:C+M@A(r*v*math.sin(-u*2*math.pi),r*v*math.cos(-u*2*math.pi),.13*v*v-.05-(.006 if fl else 0)),28,6,2*r,r*2,64,True,True,14,2,flip=fl)
    tube(g,'metal_dark',[C+M@A(0,-r*.95,.06),C+M@A(0,-.02,.42)],.009,5,24,loseg=3);boxw(g,'metal_white',C+M@A(0,0,.42),(.03,.03,.05),M,0,24)
# ------------------------------------------------------------------ props
def crate(g,x,y,z,s=1.15,ry=0,mat='wood_crate'):
    M=Ry(ry);C=A(x,y+s/2,z);H=s/2;t=.022;f=.095
    boxw(g,'dark',C,(H-.05,)*3,M,0,0,True,False);boxw(g,mat,C,(H,)*3,M,0,128,False,True,skip='y')
    for a in range(3):
        for sg in(1,-1):
            b,c=(a+1)%3,(a+2)%3
            if a==1 and sg<0:continue
            if a==1:b,c=0,2
            else:b,c=(2,1) if a==0 else(0,1)
            n=6;w=(s-.02)/n
            for i in range(n):
                off=np.zeros(3);off[a]=sg*(H-t*1.5);off[b if a!=1 else c]=0;q=np.zeros(3);k=c;q[k]=-H+.01+(i+.5)*w;h=np.zeros(3);h[a]=t/2;h[b]=H-.012;h[k]=w/2-U_(.002,.006);boxw(g,mat,C+M@(off+q+np.eye(3)[a]*U_(-.002,.002)),h,M,.003,0,True,False)
            for e in(1,-1):
                q=np.zeros(3);q[a]=sg*(H-t/2);q[b]=e*(H-f/2);h=np.zeros(3);h[a]=t/2;h[b]=f/2;h[c]=H;boxw(g,mat,C+M@q,h,M,.004,0,True,False)
                q=np.zeros(3);q[a]=sg*(H-t/2);q[c]=e*(H-f/2);h=np.zeros(3);h[a]=t/2;h[c]=f/2;h[b]=H-f;boxw(g,mat,C+M@q,h,M,.004,0,True,False)
            if a!=1:
                L=math.hypot(s-2*f,s-2*f)/2;ax=np.eye(3)[b]+np.eye(3)[c]*(1 if (sg>0) else -1);ax/=np.linalg.norm(ax);X=np.stack([ax,np.cross(np.eye(3)[a],ax),np.eye(3)[a]],1);q=np.zeros(3);q[a]=sg*(H-t/2-.002);boxw(g,mat,C+M@q,(L,f/2*.9,t/2),M@X,.003,0,True,False)
def pallet(g,x,y,z,w,d):
    boxw(g,'plank_old',(x,y+.07,z),(w/2,.07,d/2),None,0,72,False,True)
    for i in range(3):boxw(g,'plank_old',(x,y+.055,z+(i-1)*(d/2-.05)),(w/2,.04,.045),None,.004,0,True,False)
    n=int(w/.17)
    for i in range(n):boxw(g,'plank_old',(x-w/2+(i+.5)*w/n,y+.125+U_(-.003,.003),z),(w/n/2-.02,.011,d/2),Ry(U_(-.01,.01)),.003,0,True,False)
def barrel(g,x,z,kind,y=0,ry=None):
    ry=U_(0,6) if ry is None else ry;m={'blue':'barrel_03','red':'Barrel_01','plastic':'Barrel_02'}[kind];ph(m,g,(x,y,z),ry,1.0 if m=='barrel_03' else 1.06,px=230)
def bagshape(seed):
    r=np.random.default_rng(seed);p=r.uniform(0,6.28,6)
    def f(u,t):
        a=2*math.pi*t;s=u*2-1;e=max((1-min(1,abs(s))**4.2)**.36,.16 if abs(s)>.98 else 0);y=math.sin(a);z=math.cos(a);y=math.copysign(abs(y)**.72,y);z=math.copysign(abs(z)**.72,z);w=1+.05*math.sin(a*2+p[0]+s*2)+.05*math.sin(s*5+p[1]);return(s*.34*(1+.02*math.sin(a+p[2])),.115*y*e*w-.012*math.cos(s*3.0)+.115,.21*z*e*w)
    return f
def sandbags(g,x0,x1,z,rows):
    n0=int(round((x1-x0)/.62))
    for r in range(rows):
        n=n0-(r%2)
        for k in(-1,1):
            for i in range(n):
                f=bagshape(int(R.integers(9999)));M=Ry(U_(-.07,.07)+(math.pi if R.random()<.5 else 0))@Rz(U_(-.04,.04));C=A((x0+x1)/2+(i-(n-1)/2)*.62+U_(-.02,.02),r*.2+U_(-.005,.005),z+k*(.235-r*.02));grid(g,'bag',lambda u,v:C+M@A(*f(u,v)),18,20,.68,.9,110,True,True,8,9)
def rock(g,m,C,s,seed,dens=80,LOon=True,flat=.7):
    r=np.random.default_rng(seed);pl=[(nrm(r.normal(size=3)),r.uniform(.55,.95)) for _ in range(11)]
    def f(u,v):
        a,b=-u*2*math.pi,(v-.5)*math.pi;d=A(math.cos(b)*math.cos(a),math.sin(b),math.cos(b)*math.sin(a));q=1.
        for n,k in pl:c=np.dot(d,n);q=min(q,k/c) if c>.01 else q
        return np.asarray(C)+d*q*np.asarray(s)*A(1,flat,1)
    grid(g,m,f,16,10,2*max(s) if hasattr(s,'__len__') else 2*s,max(s) if hasattr(s,'__len__') else s,dens,True,LOon,8,5,flip=False)
