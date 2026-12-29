"""arena geometry, three.js axes (x right, y up, z toward the viewer). near = close to the player, far = base buildings"""
import numpy as np,json,math
REG=json.load(open('reg.json'));rng=np.random.default_rng(12)
class M:
    def __init__(s):s.v=[];s.f=[];s.uv=[];s.n=0
    def add(s,v,f,uv):
        """v (n,3); f list of tuples; uv per corner list matching f"""
        s.v.append(np.asarray(v,float));s.f+= [tuple(i+s.n for i in q) for q in f];s.uv+=uv;s.n+=len(v)
near,far=M(),M();COL=[]
def reg(n,u,v,r=(0,0,1,1)):
    a=REG[n];e=.0006;u0=a[0]+e+(a[2]-a[0]-2*e)*r[0];u1=a[0]+e+(a[2]-a[0]-2*e)*r[2];v0=a[1]+e+(a[3]-a[1]-2*e)*r[1];v1=a[1]+e+(a[3]-a[1]-2*e)*r[3];return(u0+(u1-u0)*u,v0+(v1-v0)*v)
def rot(ry):c,s=math.cos(ry),math.sin(ry);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def place(v,x,y,z,ry=0,rx=0,rz=0):
    v=np.asarray(v,float)
    if rx:c,s=math.cos(rx),math.sin(rx);v=v@np.array([[1,0,0],[0,c,-s],[0,s,c]]).T
    if rz:c,s=math.cos(rz),math.sin(rz);v=v@np.array([[c,-s,0],[s,c,0],[0,0,1]]).T
    return v@rot(ry).T+np.array([x,y,z])
def grid(nu,nv,fn,uvf,flip=False):
    v=[fn(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)];f=[];uv=[]
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i;q=(a,a+1,a+nu+2,a+nu+1);t=[(i/nu,j/nv),((i+1)/nu,j/nv),((i+1)/nu,(j+1)/nv),(i/nu,(j+1)/nv)]
            if flip:q=q[::-1];t=t[::-1]
            f.append(q);uv.append([uvf(*k) for k in t])
    return v,f,uv
def box(m,x,y,z,w,h,d,tex,ry=0,rz=0,rx=0,uvs=None,faces='xXyYzZ',bev=0):
    """y = bottom. uvs: optional per-axis (region rect)"""
    W,H,D=w/2,h,d/2;F={'Z':([(-W,0,D),(W,0,D),(W,H,D),(-W,H,D)]),'z':([(W,0,-D),(-W,0,-D),(-W,H,-D),(W,H,-D)]),'X':([(W,0,D),(W,0,-D),(W,H,-D),(W,H,D)]),'x':([(-W,0,-D),(-W,0,D),(-W,H,D),(-W,H,-D)]),'Y':([(-W,H,D),(W,H,D),(W,H,-D),(-W,H,-D)]),'y':([(-W,0,-D),(W,0,-D),(W,0,D),(-W,0,D)])}
    for k in faces:
        t=tex if isinstance(tex,str) else tex.get(k,tex['*']);r=(0,0,1,1) if uvs is None else uvs.get(k,uvs.get('*',(0,0,1,1))) if isinstance(uvs,dict) else uvs;m.add(place(F[k],x,y,z,ry,rx,rz),[(0,1,2,3)],[[reg(t,*c,r) for c in((0,0),(1,0),(1,1),(0,1))]])
def cyl(m,x,y,z,r0,r1,h,tex,seg=16,cap=True,captex=None,rx=0,ry=0,rz=0,r=(0,0,1,1),rows=1,prof=None):
    pr=prof or [(r0+(r1-r0)*j/rows,h*j/rows) for j in range(rows+1)];n=len(pr)-1
    v,f,uv=grid(seg,n,lambda u,t:(0,0,0),lambda u,t:(0,0));v=[(pr[j][0]*math.sin(6.28318*i/seg),pr[j][1],pr[j][0]*math.cos(6.28318*i/seg)) for j in range(n+1) for i in range(seg+1)];tot=pr[-1][1] or 1
    uv=[[reg(tex,i_/seg,pr[j_][1]/tot,r) for i_,j_ in((i,j),(i+1,j),(i+1,j+1),(i,j+1))] for j in range(n) for i in range(seg)];m.add(place(v,x,y,z,ry,rx,rz),f,uv)
    if cap:
        for yy,rr,s in((pr[-1][1],pr[-1][0],1),(0,pr[0][0],-1)):
            c=[(rr*math.sin(6.28318*i/seg),yy,rr*math.cos(6.28318*i/seg)) for i in range(seg)];q=tuple(range(seg)) if s>0 else tuple(range(seg))[::-1];m.add(place(c,x,y,z,ry,rx,rz),[q],[[reg(captex or tex,.5+.45*math.sin(6.28318*i/seg),.5+.45*math.cos(6.28318*i/seg)) for i in q]])
def col(x0,x1,y0,y1,z0,z1,tag=None):COL.append([round(float(k),2) for k in(x0,x1,y0,y1,z0,z1)]+([tag] if tag else []))
def colr(x,z,w,d,h,ry=0,y=0,tag=None):
    c,s=abs(math.cos(ry)),abs(math.sin(ry));W,D=(w*c+d*s)/2,(w*s+d*c)/2;col(x-W,x+W,y,y+h,z-D,z+D,tag)
# ---------------------------------------------------------------- sandbags
def bag(seed):
    r=np.random.default_rng(seed);ph=r.uniform(0,6.28,6);nu,nv=9,10
    def f(u,t):
        a=6.28318*t;s=(u*2-1);e=(1-abs(s)**4.2)**.36 if abs(s)<1 else 0;e=max(e,.16 if abs(s)>.98 else 0);y=math.sin(a);z=math.cos(a);y=np.sign(y)*abs(y)**.72;z=np.sign(z)*abs(z)**.72;w=1+.05*math.sin(a*2+ph[0]+s*2)+.05*math.sin(s*5+ph[1])
        return(s*.325*(1+.02*math.sin(a+ph[2])),.092*y*e*w-.012*math.cos(s*3.0)+.095,.185*z*e*w)
    return grid(nu,nv,f,lambda u,t:(u,t))
BAGS=[bag(k) for k in range(5)]
def bags(cx,cz,ry,length,rows,arc=0.0):
    n=int(length/.60);o=0
    for r in range(rows):
        k=n-(r%2)-(1 if r==rows-1 and rows>2 else 0)
        for i in range(k):
            t=(i-(k-1)/2)*.60+rng.uniform(-.025,.025);zz=arc*(t/(length/2))**2;a=-math.atan(2*arc*t/(length/2)**2)
            for d in((0,) if r else(-.19,.19)) if rows>3 else(0,):
                v,f,uv=BAGS[rng.integers(5)];fl=rng.random()<.5;v=place(v,0,r*.158+rng.uniform(-.006,.006),d+rng.uniform(-.02,.02),a+rng.uniform(-.09,.09)+(math.pi if fl else 0),0,rng.uniform(-.05,.05));v=place(v,t,0,zz);v=place(v,cx,0,cz,ry);u0=rng.uniform(0,.35);w=.55
                near.add(v,f,[[reg('bag',a_*1.0,(u0+b_*w)) for a_,b_ in q] for q in uv])
    m=max(1,int(length/1.2))
    for i in range(m):
        t=(i-(m-1)/2)*length/m;p=place([(t,0,arc*(t/(length/2))**2)],cx,0,cz,ry)[0];colr(p[0],p[2],length/m,.5,rows*.158+.02,ry)
bags(0,-4.6,0,6.6,6,arc=1.0);bags(-8.6,-5.4,.62,4.8,6,arc=.4);bags(9.3,-3.2,-.95,4.8,5,arc=.5);bags(-3.5,10.5,2.7,3.6,4,arc=.2)
# ---------------------------------------------------------------- jersey barriers
def jersey(m,x,z,ry,L=3.0,t=0):
    pr=[(-.30,0),(-.30,.075),(-.175,.33),(-.105,.81),(.105,.81),(.175,.33),(.30,.075),(.30,0)];ns=7;acc=np.r_[0,np.cumsum([math.dist(pr[i],pr[i+1]) for i in range(7)])];acc/=acc[-1];v=[];r=np.random.default_rng(int(abs(x*31+z*17))+3)
    for i in range(ns+1):
        for a,b in pr:e=.012*r.normal();v.append(((i/ns-.5)*L+(.012*r.normal() if 0<i<ns else 0),max(0,b+(e if b>.5 else 0)),a+(e if b>.2 else 0)))
    f=[];uv=[];u0=r.uniform(0,.4)
    for i in range(ns):
        for j in range(7):
            q=(i*8+j,i*8+j+1,(i+1)*8+j+1,(i+1)*8+j);f.append(q);uv.append([reg('conc',u0+.55*i_/ns,(.40+.075*(j_-3)) if j==3 else (.02+.96*(1-abs(acc[j_]*2-1)))) for i_,j_ in((i,j),(i,j+1),(i+1,j+1),(i+1,j))])
    for i,o in((0,1),(ns,-1)):
        q=tuple(i*8+j for j in range(8));q=q[::-1] if o>0 else q;f.append(q);uv.append([reg('conc',u0+.1+pr[k%8][0]*.3,pr[k%8][1]) for k in q])
    m.add(place(v,x,0,z,ry),f,uv);colr(x,z,L,.5,.81,ry)
for a in((-5.6,-9.9,.05),(-2.2,-10.4,-.08),(4.7,-10.2,.10),(8.1,-9.7,-.05),(14.2,-3.6,1.62),(14.3,-.3,1.52),(-14.3,-7.2,1.50),(-14.5,8.4,1.66),(12.8,13.4,-.5)):jersey(near,*a)
# ---------------------------------------------------------------- hesco bastions
def hesco(m,x,y,z,ry,s=1.07,h=1.37):
    r=np.random.default_rng(int(abs(x*13+z*29+y*7))+1);k=6;b=r.uniform(.045,.085,4)
    for a in range(4):
        def f(u,t,a=a):bl=b[a]*math.sin(math.pi*u)*(.35+.65*math.sin(math.pi*min(1,t*1.05)))**1.0;return((u-.5)*s,t*h,s/2+bl)
        v,fc,uv=grid(k,k,f,lambda u,t:(u,t));m.add(place(place(v,0,0,0,a*math.pi/2),x,y,z,ry),fc,[[reg('hesco',*c) for c in q] for q in uv])
    H=r.uniform(-.05,.05,(k+1,k+1));H[0]=H[-1]=0;H[:,0]=H[:,-1]=0
    v,fc,uv=grid(k,k,lambda u,t:((u-.5)*s,h-.06+.10*math.sin(math.pi*u)*math.sin(math.pi*t)+H[int(u*k+.5)][int(t*k+.5)],(.5-t)*s),lambda u,t:(u,t));u0=r.uniform(0,.5);m.add(place(v,x,y,z,ry),fc,[[reg('dirt',u0+a_*.45,.1+b_*.45) for a_,b_ in q] for q in uv]);colr(x,z,s,s,h,ry,y)
for i in range(8):hesco(near,-3.2+i*1.12,0,16.2+.05*math.sin(i*2),.03*math.sin(i*3))
for i in(0,1,2,5,6,7):hesco(near,-3.1+i*1.12,1.37,16.25,.04*math.sin(i*5+1))
for i in range(5):hesco(near,16.6,0,-9.6+i*1.12,.02*math.sin(i*4))
for i in range(3):hesco(near,16.6,1.37,-9.4+i*1.12,.03*math.sin(i*4+2))
# ---------------------------------------------------------------- shipping containers
def container(m,x,z,ry,c,y=0,L=6.06,W=2.44,H=2.59):
    side,door={'b':('cBlue','dBlue'),'o':('cOlive','dOlive'),'r':('cRed','dRed')}[c];P=lambda v:place(v,x,y,z,ry);n=22;dep=.036;p=[]
    for i in range(n):a=(L-.36)/n;p+=[(i*a+0*a,0),(i*a+.36*a,0),(i*a+.5*a,-dep),(i*a+.86*a,-dep)]
    p.append((n*(L-.36)/n,0));x0=-(L-.36)/2
    for s in(1,-1):
        v=[(s*(x0+u),hh,s*(W/2-.03+d)) for hh in(.14,H-.11) for u,d in p];k=len(p);f=[(i,i+1,k+i+1,k+i) for i in range(k-1)];uv=[[reg(side,p[a][0]/(L-.36),b) for a,b in((i,0),(i+1,0),(i+1,1),(i,1))] for i in range(k-1)];m.add(P(v),f,uv)
    n2=14;p2=[]
    for i in range(n2):a=(L-.3)/n2;p2+=[(i*a,0),(i*a+.4*a,0),(i*a+.5*a,-.02),(i*a+.9*a,-.02)]
    p2.append((L-.3,0));k=len(p2);v=[(-(L-.3)/2+u,H-.03+d,zz) for zz in(W/2-.05,-W/2+.05) for u,d in p2];m.add(P(v),[(i,i+1,k+i+1,k+i) for i in range(k-1)],[[reg(side,p2[a][0]/(L-.3),.75+.2*b) for a,b in((i,0),(i+1,0),(i+1,1),(i,1))] for i in range(k-1)])
    b=lambda xx,yy,zz,w,h,d,t=side,r=(.02,.5,.12,.9):(lambda q:box(m,q[0],q[1],q[2],w,h,d,t,ry,uvs=r))(P([(xx,yy,zz)])[0])
    for s in(1,-1):
        for t in(1,-1):b(s*(L/2-.09),0,t*(W/2-.08),.18,H,.16)
        b(0,0,s*(W/2-.06),L-.3,.15,.12);b(0,H-.12,s*(W/2-.05),L-.3,.12,.10);b(s*(L/2-.06),H-.13,0,.12,.13,W-.3);b(s*(L/2-.06),0,0,.12,.15,W-.3)
    v=[(L/2-.05,.14,W/2-.14),(L/2-.05,.14,-W/2+.14),(L/2-.05,H-.12,-W/2+.14),(L/2-.05,H-.12,W/2-.14)];m.add(P(v),[(0,1,2,3)],[[reg(door,*c_) for c_ in((0,0),(1,0),(1,1),(0,1))]]);v=[(-a,b_,-c_) for a,b_,c_ in v];m.add(P(v),[(0,1,2,3)],[[reg(side,*c_,(.3,0,.72,1)) for c_ in((0,0),(1,0),(1,1),(0,1))]])
    for zz in(-.82,-.32,.32,.82):
        q=P([(L/2-.01,.10,zz)])[0];cyl(m,q[0],q[1],q[2],.021,.021,H-.2,'steelL',6,cap=False)
        q=P([(L/2-.0,1.05,zz+.09)])[0];box(m,q[0],q[1],q[2],.03,.035,.24,'steelL',ry)
    colr(x,z,L,W,H,ry,y)
container(near,-18.4,-.6,math.pi/2+.07,'b');container(near,18.9,7.4,math.pi/2-.16,'r');container(near,-11.2,18.6,.10,'o');container(near,-18.7,6.4,math.pi/2-.05,'o');container(near,-18.55,2.6,math.pi/2+.02,'r',y=2.59);container(near,10.8,19.4,-.13,'b')
# ---------------------------------------------------------------- barrels
def barrel(m,x,z,t,ry=0,lie=False):
    pr=[(.27,.012),(.292,0),(.297,.018),(.286,.034),(.286,.285),(.297,.297),(.297,.312),(.286,.324),(.286,.56),(.297,.572),(.297,.588),(.286,.60),(.286,.85),(.297,.866),(.292,.884),(.27,.872)]
    if lie:cyl(m,x,.29,z,0,0,0,t,20,rx=math.pi/2,ry=ry,prof=pr,captex=None);colr(x,z,.88,.88,.55)
    else:cyl(m,x,0,z,0,0,0,t,20,ry=ry,prof=pr);COL.append(['c',round(x,2),round(z,2),.29,0,.88])
for a in((11.9,-8.1,'bRed',.3),(12.6,-7.55,'bBlue',1.2),(12.75,-8.35,'bRed',2.2),(-12.6,-9.2,'bBlue',.4),(-12.0,-9.75,'bRed',4),(-13.1,-9.95,'bRed',2),(-15.6,12.2,'bBlue',1),(-14.9,12.5,'bRed',5),(14.9,11.6,'bRed',1)):barrel(near,*a)
barrel(near,-10.9,-8.7,'bRed',.7,True);barrel(near,11.1,-9.1,'bBlue',2.0,True)
# ---------------------------------------------------------------- crates
def crate(m,x,y,z,ry,s=.92):
    box(m,x,y,z,s,s,s,'crate',ry,uvs={'*':(.02,.02,.98,.98),'Y':(.14,.14,.86,.66)})
    c,q=math.cos(ry),math.sin(ry)
    for sx in(1,-1):
        for sz in(1,-1):
            w=.09;dx,dz=sx*(s/2-w/2+.012),sz*(s/2-w/2+.012);box(m,x+dx*c+dz*q,y,z-dx*q+dz*c,w,s,w,'crate',ry,uvs=(.02,.3,.10,.9),faces='xXzZY')
    colr(x,z,s,s,s,ry,y)
for a in((-11.9,8.9,.12),(-12.95,9.2,-.08),(-11.6,10.1,.35),(10.9,9.6,-.2),(12.0,9.9,.15)):crate(near,a[0],0,a[1],a[2])
crate(near,-12.4,.92,9.0,.28);crate(near,11.4,.92,9.75,.5,.8)
def pallet(m,x,z,ry,y=0):
    c,q=math.cos(ry),math.sin(ry);g=lambda dx,dz:(x+dx*c+dz*q,z-dx*q+dz*c)
    for i in range(7):p=g(-.54+i*.18,0);box(m,p[0],y+.12,p[1],.13,.022,1.0,'crate',ry,uvs=(.14,.15+i*.09,.86,.22+i*.09))
    for d in(-.44,0,.44):p=g(0,d);box(m,p[0],y,p[1],1.2,.12,.09,'crate',ry,uvs=(.14,.4,.86,.47))
pallet(near,8.9,10.9,.3);pallet(near,8.95,10.85,.42,.142);pallet(near,-9.3,11.6,-.5)
# ---------------------------------------------------------------- T-walls behind and beside, watch tower of hescos stays far
def twall(m,x,z,ry,h=3.6,w=1.5):
    r=np.random.default_rng(int(abs(x*7+z*11))+5);u=r.uniform(0,.6);pr=[(-.60,0),(-.60,.22),(-.15,.55),(-.09,h),(.09,h),(.15,.55),(.60,.22),(.60,0)];v=[(s*w/2,b,a) for s in(-1,1) for a,b in pr];f=[(j,j+1,8+j+1,8+j) for j in range(7)];acc=[0,.05,.16,.98,1.0,.16,.05,0];uv=[[reg('conc',u+.3*i,min(.99,acc[jj])) for i,jj in((0,j),(0,j+1),(1,j+1),(1,j))] for j in range(7)];f+=[tuple(range(8))[::-1],tuple(range(8,16))];uv+=[[reg('conc',u+pr[k%8][0]*.12+.1,min(.99,pr[k%8][1]/h)) for k in q] for q in f[-2:]];m.add(place(v,x,0,z,ry),f,uv);colr(x,z,w,.4,h,ry)
for i in range(26):twall(far,-20+i*1.54,44+.1*math.sin(i),.02*math.sin(i*2))
for i in range(18):twall(far,52+.1*math.sin(i*3),-14+i*1.54,math.pi/2+.02*math.sin(i))
for i in range(16):twall(far,-46-.1*math.sin(i*2),20-i*1.54,math.pi/2)
# ---------------------------------------------------------------- hangars
def hangar(m,x,z,ry,w=26,d=30,wall=3.2,rise=7.6,open_=0):
    P=lambda v:place(v,x,0,z,ry);n=18;arc=[(-w/2,0),(-w/2,wall)]+[(-w/2*math.cos(math.pi*i/n),wall+rise*math.sin(math.pi*i/n)) for i in range(1,n)]+[(w/2,wall),(w/2,0)];k=len(arc);acc=np.r_[0,np.cumsum([math.dist(arc[i],arc[i+1]) for i in range(k-1)])]
    for s in range(5):
        z0,z1=d/2-s*d/5,d/2-(s+1)*d/5;v=[(a,b,z0) for a,b in arc]+[(a,b,z1) for a,b in arc];m.add(P(v),[(i,k+i,k+i+1,i+1) for i in range(k-1)],[[reg('sheet',a,b) for a,b in(((acc[i]/9)%1,0),((acc[i]/9)%1,1),((acc[i]/9)%1+min(.99-(acc[i]/9)%1,(acc[i+1]-acc[i])/9),1),((acc[i]/9)%1+min(.99-(acc[i]/9)%1,(acc[i+1]-acc[i])/9),0))] for i in range(k-1)])
    for zz,sg in((d/2-.4,1),(-d/2+.02,-1)):
        q=tuple(range(k)) if sg<0 else tuple(range(k))[::-1];m.add(P([(a,b,zz) for a,b in arc]),[q],[[reg('sheet',.5+arc[i][0]/w*.96,arc[i][1]/(wall+rise)*.97+.01) for i in q]])
    dw,dh=w*.72,6.6
    m.add(P([(-dw/2,0,d/2-.36),(dw/2,0,d/2-.36),(dw/2,dh,d/2-.36),(-dw/2,dh,d/2-.36)]),[(0,1,2,3)],[[reg('black',*c) for c in((0,0),(1,0),(1,1),(0,1))]])
    for s in(-1,1):
        for i in range(2):a=s*(dw/2-dw/8-i*dw/4*(1-open_)-(0 if i==0 else dw/4*open_*.12));q=P([(a,0,d/2-.2+i*.12)])[0];box(m,q[0],0,q[2],dw/4,dh,.14,'hdoor',ry,uvs={'*':(.0+.25*i,0,.25+.25*i,1),'x':(0,0,.02,1),'X':(0,0,.02,1)})
    q=P([(0,dh,d/2-.1)])[0];box(m,q[0],q[1],q[2],dw+2,.5,.5,'steelL',ry);colr(x,z,w,d,wall+rise*.8,ry)
hangar(far,-34,-82,.16,open_=1);hangar(far,-2,-86,0,open_=.9);hangar(far,72,-52,-.95,w=22,d=26,open_=0)
# ---------------------------------------------------------------- control tower
def tower(m,x,z):
    box(m,x,0,z,5.6,14.5,5.6,'plaster',uvs=(0,0,.6,1));box(m,x-5.5,0,z+1,8,4.2,8,'facade',uvs={'*':(0,0,1,1),'Y':(.4,.05,.5,.1)})
    for h in(4.6,9.2):box(m,x,h,z,5.8,.28,5.8,'conc',uvs=(0,.8,.4,.85))
    for h in(5.6,10.2):
        for s in(-1.3,1.3):box(m,x+s,h,z+2.81,1.1,1.6,.1,'glass')
    box(m,x,14.5,z,8.6,.35,8.6,'conc',uvs=(0,.6,.5,.7));n=8
    def ring(r,y):return[(x+r*math.sin(6.28318*(i+.5)/n),y,z+r*math.cos(6.28318*(i+.5)/n)) for i in range(n)]
    a,b,c=ring(3.1,14.85),ring(3.1,15.9),ring(3.75,18.3)
    for lo,hi,t in((a,b,'plaster'),(b,c,'glass')):
        for i in range(n):j=(i+1)%n;m.add([lo[i],lo[j],hi[j],hi[i]],[(0,1,2,3)],[[reg(t,*q) for q in((0,0),(1,0),(1,1),(0,1))]])
    for i in range(n):p,q=b[i],c[i];m.add([(p[0]-.09,p[1],p[2]),(p[0]+.09,p[1],p[2]),(q[0]+.09,q[1],q[2]),(q[0]-.09,q[1],q[2])],[(0,1,2,3),(3,2,1,0)],[[reg('dark',*w) for w in((0,0),(1,0),(1,1),(0,1))]]*2)
    cyl(m,x,18.3,z,4.3,4.1,.45,'conc',8,r=(0,.7,.5,.75),ry=math.pi/8);cyl(m,x,18.75,z,.12,.05,6.5,'steelL',6);cyl(m,x+1.6,18.75,z-1,.05,.03,4,'red',5);cyl(m,x-1.4,18.75,z+.8,.9,.9,.5,'white',12)
    for i in range(16):t=6.28318*i/16;cyl(m,x+4.1*math.cos(t),14.85,z+4.1*math.sin(t),.03,.03,1.05,'steelL',4,cap=False)
    for h in(.55,1.05):cyl(m,x,14.85+h,z,4.12,4.12,.05,'steelL',16,cap=False)
    colr(x,z,6,6,18)
tower(far,33,-74)
# ---------------------------------------------------------------- low barracks, tanks, water tower, tents, masts
def barrack(m,x,z,ry,n=2,d=6.5,h=3.4):
    for i in range(n):
        q=place([((i-(n-1)/2)*7.2,0,0)],x,0,z,ry)[0];fs='Zz'+('x' if i==0 else '')+('X' if i==n-1 else '');box(m,q[0],0,q[2],7.2,h,d,{'*':'facade','x':'plaster','X':'plaster'},ry,faces=fs)
    box(m,x,h,z,n*7.2+.5,.25,d+.6,'conc',ry,uvs=(0,.6,.7,.68));box(m,x,h+.25,z,n*7.2-.6,.05,d-.8,'dirt',ry,uvs=(.1,.1,.9,.4))
    for i in range(n):q=place([((i-(n-1)/2)*7.2+1.6,0,-1)],x,0,z,ry)[0];box(m,q[0],h+.25,q[2],1.1,.9,.8,'white',ry);cyl(m,q[0]-2.4,h+.25,q[2]+1.4,.65,.65,1.3,'white',12,r=(0,0,1,1))
    colr(x,z,n*7.2,d,h,ry)
barrack(far,-58,-20,math.pi/2,3);barrack(far,-60,6,math.pi/2,2);barrack(far,20,56,math.pi,2);barrack(far,-14,60,math.pi+.1,3)
def tank(m,x,z,ry,L=10,r=1.9):
    q=place([(-L/2,0,0)],x,r+.9,z,ry)[0];cyl(m,q[0],q[1],q[2],0,0,0,'white',18,rz=-math.pi/2,ry=ry,prof=[(r*.55,-.42),(r*.85,-.2),(r,0),(r,L*.33),(r,L*.66),(r,L),(r*.85,L+.2),(r*.55,L+.42)])
    for s in(-.32,.32):q=place([(L*s,0,0)],x,0,z,ry)[0];box(m,q[0],0,q[2],.5,1.6,2.6,'conc',ry,uvs=(0,.2,.2,.6))
    q=place([(0,0,r)],x,0,z,ry)[0];box(m,q[0],2.4,q[2],L*.7,.35,.06,'red',ry);colr(x,z,L,r*2,r*2+.9,ry)
tank(far,58,-34,.5);tank(far,61,-29,.5);tank(far,64,-24,.5)
def water(m,x,z):
    for sx in(-1.6,1.6):
        for sz in(-1.6,1.6):cyl(m,x+sx,0,z+sz,.12,.10,9.5,'steelL',6,cap=False)
    for h in(3,6):
        for s in(-1.6,1.6):box(m,x,h,z+s,3.2,.1,.1,'steelL');box(m,x+s,h,z,.1,.1,3.2,'steelL')
    cyl(m,x,9.5,z,2.5,2.5,.2,'steelL',14);cyl(m,x,9.7,z,0,0,0,'sheet',18,prof=[(2.3,0),(2.3,3.1),(1.2,3.8),(.1,4.05)],r=(0,.3,1,.8));colr(x,z,3.6,3.6,13)
water(far,-54,30)
def tent(m,x,z,ry,L=9,w=6,h=3.1):
    P=lambda v:place(v,x,0,z,ry);n=6;pr=[(-w/2,0),(-w/2+.15,1.5),(-w*.27,2.5),(0,h),(w*.27,2.5),(w/2-.15,1.5),(w/2,0)]
    for s in range(n):
        g=lambda k:.10*math.sin(math.pi*(k%1)) ;z0,z1=(s/n-.5)*L,((s+1)/n-.5)*L;v=[(a,b-(.06 if 0<i<6 and s%2 else 0),zz) for zz in(z1,z0) for i,(a,b) in enumerate(pr)];m.add(P(v),[(i,i+1,7+i+1,7+i) for i in range(6)],[[reg('tent',*q) for q in((0,0),(1,0),(1,1),(0,1))]]*6)
    for zz,sg in((L/2,1),(-L/2,-1)):q=tuple(range(7))[::-1] if sg>0 else tuple(range(7));m.add(P([(a,b,zz) for a,b in pr]),[q],[[reg('canvas',.5+pr[i][0]/w,pr[i][1]/h) for i in q]])
    m.add(P([(-.8,0,L/2+.02),(.8,0,L/2+.02),(.6,2.1,L/2+.02),(-.6,2.1,L/2+.02)]),[(0,1,2,3)],[[reg('black',*q) for q in((0,0),(1,0),(1,1),(0,1))]]);colr(x,z,w,L,2.6,ry)
tent(far,-30,34,.5);tent(far,-22,37,.35);tent(far,38,36,-.4);tent(far,46,30,-.6)
def mast(m,x,z,h=15,ry=0):
    cyl(m,x,0,z,.17,.10,h,'steelL',7,cap=False);box(m,x,h,z,3.0,.14,.2,'steelL',ry)
    for s in(-1.1,-.37,.37,1.1):q=place([(s,0,.18)],x,h+.1,z,ry)[0];box(m,q[0],q[1],q[2],.55,.45,.3,'dark',ry,rx=.5)
for a in((-24,-60,.4),(18,-62,-.2),(47,-46,-.9),(-46,-34,1.0),(-40,28,2.3),(44,18,-2)):mast(far,*a[:2],15,a[2])
# wind sock and runway markers
cyl(far,20,0,-24.5,.06,.05,6.2,'white',6);cyl(far,20,6.05,-24.5,0,0,0,'orange',10,cap=False,rz=-1.45,ry=.4,prof=[(.42,0),(.38,.6),(.33,1.2),(.27,1.8),(.2,2.5)])
for i in range(-9,10):
    for zz in(-24.6,-53.4):box(far,i*9.5,0,zz,.35,.32,.35,'yellow' if i%2 else 'white')
# aircraft shelters' blast blocks, pallets of crates near hangars
for x,z,r in((-14,-66,.2),(-12.6,-66.5,.5),(12,-68,.1),(13.4,-67.4,-.3),(13,-69,.2)):crate(far,x,0,z,r,1.3)
for i in range(6):barrel(far,24+i*.7,-66+.3*math.sin(i*3),'bRed' if i%2 else 'bBlue')
container(far,44,-60,.3,'r');container(far,46,-56.8,.3,'o');container(far,45,-60,.32,'b',y=2.59);container(far,-52,-44,1.2,'b')
def save(m,n):
    v=np.concatenate(m.v);np.savez(n,v=v,fl=np.array([len(f) for f in m.f]),f=np.concatenate([np.array(f) for f in m.f]),uv=np.concatenate([np.array(u,float) for u in m.uv]));print(n,len(v),'verts',sum(len(f)-2 for f in m.f),'tris')
save(near,'near.npz');save(far,'far.npz')
# play area: invisible walls
for a in((-16.2,-15.6,0,6,-14,17),(15.4,16.0,0,6,-14,17),(-16,16,0,6,-12.4,-11.8),(-16,16,0,6,15.5,16.1)):col(*a,'invisible')
json.dump(COL,open('col.json','w'),separators=(',',':'));print(len(COL),'colliders')
