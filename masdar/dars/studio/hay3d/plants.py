"""date palms and the weeds of the walls, each at its own place; every plant is filmed alone and becomes a picture that turns to the player"""
exec(open('/home/claude/town/build.py').read())
import zipfile,os
HI.clear();LO.clear();r=np.random.default_rng(77);u=lambda a,b:float(r.uniform(a,b))
def palm(g,x,z,H,lean,ld,seed):
    q=np.random.default_rng(seed);uu=lambda a,b:float(q.uniform(a,b));dx,dz=math.cos(ld),math.sin(ld);pt=lambda t:A(x+dx*lean*H*t*t*.9,H*t,z+dz*lean*H*t*t*.9);rad=lambda t:.235-.06*t+.05*math.exp(-t*14)+.03*math.exp(-(1-t)*10)
    tube(g,'palm_trunk',[pt(t) for t in np.linspace(0,1,26)],[rad(t)*.9 for t in np.linspace(0,1,26)],14,0,True,False);n=int(H/.105)
    for i in range(n):
        t=(i+.5)/n;C=pt(t);R_=rad(t)
        for k in range(9):
            a=(k+(i%2)*.5)/9*2*math.pi+i*.05;d=A(math.cos(a),0,math.sin(a));s=A(-d[2],0,d[0]);w=R_*.36;h=.10;b=C+d*R_*.88;tp=C+d*(R_*(1.10+uu(0,.10)))+Y*h*uu(.8,1.15)
            P_=[b-s*w-Y*h*.4,b+s*w-Y*h*.4,tp+s*w*.62,tp-s*w*.62];hi(g,'palm_trunk',P_,np.array([(0,0),(.2,0),(.17,.2),(.03,.2)])+q.uniform(0,2,2));q2=[tp-s*w*.62,tp+s*w*.62,b+s*w*.6+Y*h*.9-d*.02,b-s*w*.6+Y*h*.9-d*.02];hi(g,'palm_trunk',q2,np.array([(0,0),(.2,0),(.17,.06),(.03,.06)])+q.uniform(0,2,2))
    top=pt(1.0);N_=58
    def frond(az,el,L,m,dry=False):
        d=A(math.cos(az),0,math.sin(az));sd=A(-d[2],0,d[0]);p=top+d*.10+Y*(.12 if not dry else -.15);e=el;pts=[p];ns=22;st=L/ns;gr=(.030+.030*math.cos(max(el,0)))*(1.0 if not dry else 1.7)
        for i in range(ns):e-=gr*(.55+1.5*i/ns);p=p+(d*math.cos(e)+Y*math.sin(e))*st+sd*uu(-.006,.006);pts.append(p)
        pts=np.array(pts);T_=np.gradient(pts,axis=0);T_/=np.linalg.norm(T_,axis=1)[:,None];tube(g,'palm_rib' if not dry else m,pts,np.linspace(.026,.005,len(pts)),5,0,True,False);V=[];UV=[];F=[];NN=[];nl=86;tw=uu(-.35,.35)
        for i in range(nl):
            t=.10+.90*(i/(nl-1));k=t*ns;j=min(ns-1,int(k));c=pts[j]+(pts[j+1]-pts[j])*(k-j);t_=T_[j];s0=nrm(np.cross(t_,Y) if abs(t_[1])<.98 else sd);up=np.cross(s0,t_);up*=1 if up[1]>=0 else -1;l=(.20+.36*math.sin(min(1,t*1.25+.12)*math.pi*.86))*(L/4.0)*uu(.86,1.1)*(1 if not dry else .8);w=.017+.012*math.sin(t*math.pi)
            for sg in(1,-1):
                f=uu(.62,.86) if not dry else uu(.9,1.2);v_=uu(.18,.55)*(1 if not dry else -.6)+tw*sg*.35;dr=nrm(s0*sg*math.cos(1-f)+t_*math.sin(1-f*.72)*1.05+up*v_);mid=c+dr*l*.55;tip=c+dr*l*.97-Y*l*uu(.10,.26)*(1 if not dry else 2);wd=nrm(np.cross(dr,up))*w;b=len(V);V+=[c-wd*.5,c+wd*.5,mid+wd,mid-wd,tip];nz=nrm(np.cross(dr,wd)+Y*.2);NN+=[nz]*5;UV+=[(0,0),(.03,0),(.035,l*.55),(-.005,l*.55),(.015,l)];F+=[(b,b+1,b+2),(b,b+2,b+3),(b+3,b+2,b+4)]
        hi(g,m,np.array(V),np.array(UV)+q.uniform(0,1,2),None,F,np.array(NN))
    for i in range(N_):
        t=i/N_;el=math.radians(84-104*t**.92)+uu(-.06,.06);frond(i*2.39996+uu(-.12,.12),el,uu(3.3,4.1)*(.72+.28*min(1,t*3.2))*min(1.12,H/8.5+.1),['palm_leaf','palm_leaf','palm_leaf2'][i%3])
    for i in range(15):frond(uu(0,6.28),math.radians(uu(-62,-34)),uu(2.0,2.9),'palm_dry',True)
    for i in range(6):
        a=uu(0,6.28);d=A(math.cos(a),0,math.sin(a));p0=top+d*.2;p1=p0+d*.55-Y*.15;tube(g,'palm_rib',[p0,p0+d*.35+Y*.08,p1],.014,5,0,True,False)
        for k in range(70):
            c=p1+A(uu(-.17,.17),-abs(q.normal())*.30,uu(-.17,.17));rr=.017;hi(g,'dates',[c+A(rr,0,0),c+A(0,0,rr),c+A(-rr,0,0),c+A(0,0,-rr),c+A(0,rr*1.3,0),c-A(0,rr*1.3,0)],np.zeros((6,2)),None,[(4,1,0),(4,2,1),(4,3,2),(4,0,3),(5,0,1),(5,1,2),(5,2,3),(5,3,0)],[(1,0,0),(0,0,1),(-1,0,0),(0,0,-1),(0,1,0),(0,-1,0)])
PALMS=[(-27,-1,8.8,.05,.4),(-33,1.5,9.5,.04,2.0),(-2.6,-38,8.6,.05,2.6),(7.6,-34,9.2,.04,.3),(-1.2,-55,9.6,.04,1.2),(6.4,-52,10.2,.05,-.3),(31,2,13.2,.04,.5),(33,-12,14.5,.05,2.5),(30,18,12.5,.04,1),(-12,29.5,11.5,.05,2),(4,30.5,11.8,.04,.6)]
for i,(x,z,H,l,d) in enumerate(PALMS):palm(f'pm{i}',x,z,H,l,d,100+i)
# --- weeds: pieces of the ready plants, split into single stems
def stems(m,nodes=None,axis=0):
    out=[]
    for nm,pr in load(m)[0]:
        for p in pr:
            import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
            x=p['P'][:,0];o=np.argsort(x);gap=np.diff(x[o]);cut=np.nonzero(gap>.025)[0];lab=np.zeros(len(x),int);lab[o]=np.searchsorted(cut,np.arange(len(x)),side='left')
            for k in range(lab.max()+1):
                T=p['T'][(lab[p['T'][:,0]]==k)]
                if len(T)<200 or len(T)>18000:continue
                iv,Tn=np.unique(T,return_inverse=True);P_=p['P'][iv].copy();c=P_[P_[:,1]<P_[:,1].min()+.03].mean(0);P_-=[c[0],0,c[2]];uv=p['uv'][iv].copy();uv[:,1]=1-uv[:,1];out.append((P_,p['N'][iv],uv,Tn.reshape(-1,3),f"ph:{m}:{p['mat']}"))
    return out
ST={m:stems(m) for m in('shrub_01','shrub_04','nettle_plant','weed_plant_02')};print({k:[(round(float(s[0][:,1].max()),2),len(s[3])) for s in v] for k,v in ST.items()})
W_=[(-8.6,4.6),(-8.6,12.05),(-3.6,12.7),(5.85,12.75),(12.7,10.9),(12.7,-1.4),(-3.72,-5.95),(-16.5,2.7),(-3.6,-11.8),(3.95,-4.6),(3.9,-9.5),(10.75,12.75),(-6.9,12.75),(-3.72,-16),(-9.9,2.8),(-16.2,-2.35),(-2.4,-3.45),(8.75,-14.6),(12.7,-5.6),(-22.5,2.75)]
for i,(x,z) in enumerate(W_):
    g=f'wd{i}';n=r.integers(4,8);big=['shrub_01','shrub_04','shrub_01','nettle_plant'][i%4]
    for k in range(n+6):
        m=big if k<n else 'weed_plant_02';S_=ST[m];P_,N_,uv,T,mt=S_[r.integers(len(S_))]
        if m=='weed_plant_02' :s=u(1.0,1.7)
        else:s=u(.30,.55)*u(.8,1.15)/max(.08,float(P_[:,1].max()))
        M=Ry(u(0,6.28))@Rx(u(-.16,.16));a=u(-.42,.42)*(1 if k<n else 1.25);b=u(-.09,.12);alongx=abs(z)>12 or z in(2.7,2.8,2.75) or (x,z) in((-16.2,-2.35),(-2.4,-3.45));o=A(x+(a if alongx else b),0,z+(b if alongx else a));hi(g,mt,P_*s@M.T+o,uv,None,T,N_@M.T)
json.dump(dict(palms=PALMS,weeds=W_),open('/home/claude/town/plants.json','w'));G_=sorted({g for g,m in HI});O='/mnt/user-data/outputs/studio/'
for nm,gs in(('palms',[g for g in G_ if g[0]=='p']),('weeds',[g for g in G_ if g[0]=='w'])):
    b=save_glb(f'/tmp/{nm}.glb',gs);z=zipfile.ZipFile(O+nm+'.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9);z.write(f'/tmp/{nm}.glb',nm+'.glb');z.close();print(nm,b/1e6,os.path.getsize(O+nm+'.zip')/1e6,'tris',sum(sum(len(k) for k in e[4]) for (g,m),e in HI.items() if g in gs))
