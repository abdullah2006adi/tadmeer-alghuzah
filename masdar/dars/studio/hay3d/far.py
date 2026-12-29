"""the rest of the city: about 260 simpler houses, a hill of houses to the north, two minarets and the dome. Film only."""
exec(open('/home/claude/town/build.py').read())
import zipfile,os
HI.clear();LO.clear();r=np.random.default_rng(31);u=lambda a,b:float(r.uniform(a,b));q0=lambda m,P,uv=None:quad('far',m,P,0,True,False,uv=uv)
WM=['wall_b','wall_e','wall_f','wall_g','wall_n','stone_a','stone_b'];WP=[.2,.17,.12,.2,.14,.1,.07];SH=['sh_blue','sh_green','sh_grey','sh_beige','sh_rust'];WD=['wood_blue','wood_green','wood_brown','wood_frame']
def elev(x,z):
    d=math.hypot(x-2,(z+8));a=max(0,min(1,(-z-70)/60));return a*max(0,(d-92)*.26)
OCC=[(-41,31,-69,29),(-5.5,11.5,-92,-62),(-13,20,-112,-90)]
def house(x,z,w,d,h,ry,y,detail=1):
    M=Ry(ry);C=A(x,y,z);m=WM[r.choice(len(WM),p=WP)];fl=max(1,int(round(h/3.15)));fh=h/fl;T=lambda a,b,c:C+M@A(a,b,c)
    to=C-A(2,0,-2);to[1]=0
    for(sx,sz,W,D) in((0,1,w,d),(0,-1,w,d),(1,0,d,w),(-1,0,d,w)):
        n=M@A(sx,0,sz);
        if np.dot(n,-to)<-.12*np.linalg.norm(to):continue
        R_=lambda s,t,o:C+M@(A(sx,0,sz)*(D/2+o)+(A(1,0,0) if sz>0 else A(-1,0,0) if sz<0 else A(0,0,-1) if sx>0 else A(0,0,1))*s+A(0,t,0))
        qd=lambda mt,s0,s1,t0,t1,o:q0(mt,[R_(s0,t0,o),R_(s1,t0,o),R_(s1,t1,o),R_(s0,t1,o)])
        qd(m,-W/2,W/2,-3 if y>0 else 0,h+.6,0);k=max(1,int(W/u(2.3,3.4)));st=u(.0,1.0);wd=WD[r.integers(4)]
        for f in range(fl):
            t0=f*fh
            if f and r.random()<.6:qd('cap',-W/2,W/2,t0-.08,t0+.08,.07);q0('cap',[R_(-W/2,t0+.08,.07),R_(W/2,t0+.08,.07),R_(W/2,t0+.08,0),R_(-W/2,t0+.08,0)])
            for i in range(k):
                s=-W/2+(i+.5)*W/k
                if r.random()<.12:continue
                if f==0 and r.random()<.35:
                    ww=min(1.4,W/k/2-.15);qd(SH[r.integers(5)] if r.random()<.7 else 'wood_brown',s-ww,s+ww,0,2.5,.012);continue
                hw,hh=u(.42,.55),u(.6,.78);tc=t0+fh*.52;
                for (a,b,c,e,o,mt) in((s-hw-.09,s+hw+.09,tc-hh-.09,tc+hh+.09,.03,'cap' if st<.6 else wd),):qd(mt,a,b,c,e,o)
                closed=r.random()<.42
                qd(wd if closed else 'glass',s-hw,s+hw,tc-hh,tc+hh,.036)
                if closed:qd('dark',s-.015,s+.015,tc-hh,tc+hh,.04)
                else:qd(wd,s-.03,s+.03,tc-hh,tc+hh,.05);qd(wd,s-hw,s+hw,tc+hh*.2,tc+hh*.2+.05,.05)
                q0('cap',[R_(s-hw-.12,tc-hh-.09,.13),R_(s+hw+.12,tc-hh-.09,.13),R_(s+hw+.12,tc-hh-.02,.0),R_(s-hw-.12,tc-hh-.02,.0)])
                if detail and f and r.random()<.16:Rm=np.stack([(R_(1,0,0)-R_(0,0,0)),Y,n],1);boxw('far','metal_white',R_(s+hw+.55,tc-.3,.22),(.4,.28,.16),Rm,0,0,True,False)
                if detail and f and r.random()<.13:
                    Rm=np.stack([(R_(1,0,0)-R_(0,0,0)),Y,n],1);boxw('far','cap',R_(s,t0+.0,.5),(hw+.35,.07,.5),Rm,0,0,True,False)
                    for j in range(13):boxw('far','iron',R_(s-hw-.3+j*(2*hw+.6)/12,t0+.5,.97),(.012,.45,.012),Rm,0,0,True,False)
                    boxw('far','iron',R_(s,t0+.97,.97),(hw+.33,.025,.02),Rm,0,0,True,False)
        q0('cap',[R_(-W/2-.05,h+.6,.05),R_(W/2+.05,h+.6,.05),R_(W/2+.05,h+.6,-.3),R_(-W/2-.05,h+.6,-.3)]);qd('cap',-W/2-.05,W/2+.05,h+.5,h+.62,.05)
    q0('roof',[T(-w/2,h,d/2),T(w/2,h,d/2),T(w/2,h,-d/2),T(-w/2,h,-d/2)])
    for _ in range(r.integers(1,4)):
        a,b=u(-w/2+1,w/2-1),u(-d/2+1,d/2-1);p=T(a,h,b);k=r.random()
        if k<.45:tube('far','tank_w' if r.random()<.7 else 'tank_b',[p+Y*.3,p+Y*1.45,p+Y*1.6],[.52,.52,.2],12,0,True,False)
        elif k<.65:antenna('far',*p,u(1.8,3.0))
        elif k<.85:dish('far',*(p+Y*.4),math.atan2(-(p[0]-2),-(p[2]+5))+u(-.6,.6),.5)
        else:W_,D_=u(2,3.4),u(2,3);boxw('far',m,p+Y*1.25,(W_/2,1.25,D_/2),M,0,0,True,False)
def free(x,z,R_):
    for a,b,c,d in OCC:
        if x+R_>a and x-R_<b and z+R_>c and z-R_<d:return False
    return True
n=0;t=0
def tryh(x,z,big=1,det=1):
    global n
    w,d=u(7,13),u(7,12);R_=max(w,d)/2+.6
    if not free(x,z,R_):return
    h=r.choice([3.4,6.6,6.9,9.6,12.6],p=[.08,.34,.3,.2,.08]);y=elev(x,z);OCC.append((x-R_,x+R_,z-R_,z+R_));ry=u(-.08,.08) if y<1 else math.atan2(2-x,2-z)+u(-.35,.35);house(x,z,w,d,h,ry,y,det);n+=1
for x,z in((-45.5,-9),(-45.5,8.5),(-56,-9.5),(-56,7.5),(-67,-8),(-67,8.5),(-78,-1)):OCC_=len(OCC);tryh(x,z)
while n<110 and t<6000:
    t+=1;a=u(0,6.283);d=u(44,120);x,z=2+math.cos(a)*d,-5+math.sin(a)*d
    if -14<z<14 and x<-40 and abs(z+1)<4.5:continue
    if abs(x-2.5)<6 and z<-60 and z>-100:continue
    tryh(x,z,1,d<90)
t=0
while n<330 and t<9000:
    t+=1;a=-math.pi/2+u(-1.05,1.05);d=100+190*u(0,1)**.8;x,z=2+math.cos(a)*d,-5+math.sin(a)*d;tryh(x,z,1,d<150)
def minaret(x,z,h,rad):
    y=elev(x,z);boxw('far','stone_a',(x,y+h*.14,z),(rad*1.25,h*.14,rad*1.25),None,0,0,True,False);tube('far','stone_a',[(x,y+h*.28,z),(x,y+h*.62,z)],[rad*1.02,rad*.94],8,0,True,False)
    for t_,k in((.62,1.5),(.82,1.25)):
        tube('far','cap',[(x,y+h*(t_-.03),z),(x,y+h*t_-.01,z),(x,y+h*t_,z),(x,y+h*t_+.18,z)],[rad*.95,rad*k,rad*k,rad*k],20,0,True,False);disc('far','cap',(x,y+h*t_+.18,z),rad*k,20,Y,0,True,False);tube('far','cap',[(x,y+h*t_+.18,z),(x,y+h*t_+1.1,z)],rad*k*.97,20,0,True,False)
    tube('far','stone_a',[(x,y+h*.62,z),(x,y+h*.82,z)],[rad*.8,rad*.76],16,0,True,False);tube('far','cap',[(x,y+h*.82,z),(x,y+h*.90,z)],[rad*.55,rad*.52],12,0,True,False)
    pr=[(.90,.72),(.915,.78),(.94,.7),(.965,.45),(.985,.16),(1.0,.04)];tube('far','sh_green',[(x,y+h*a,z) for a,b in pr],[rad*b for a,b in pr],20,0,True,False);tube('far','brass',[(x,y+h,z),(x,y+h+1.6,z)],.05,6,0,True,False)
    for k in range(8):
        a=(k+.5)*math.pi/4
        for t0,t1 in((.34,.42),(.48,.56)):n_=A(math.cos(a),0,math.sin(a));sd=A(-math.sin(a),0,math.cos(a));c=A(x,0,z)+n_*(rad*.93);q0('dark',[c-sd*.22+Y*(y+h*t0),c+sd*.22+Y*(y+h*t0),c+sd*.22+Y*(y+h*t1),c-sd*.22+Y*(y+h*t1)])
def dome(x,z,y0,R_,drum):
    y=elev(x,z);tube('far','wall_n',[(x,y+y0,z),(x,y+y0+drum,z)],R_*.97,28,0,True,False);tube('far','cap',[(x,y+y0+drum-.2,z),(x,y+y0+drum+.15,z)],R_*1.03,28,0,True,False)
    a=np.linspace(0,math.pi/2,12);tube('far','sh_green',[(x,y+y0+drum+R_*1.12*math.sin(k),z) for k in a],[max(.02,R_*math.cos(k)) for k in a],32,0,True,False);tube('far','brass',[(x,y+y0+drum+R_*1.1,z),(x,y+y0+drum+R_*1.1+2.2,z)],.07,6,0,True,False)
    for k in range(14):b=k/14*2*math.pi;n_=A(math.cos(b),0,math.sin(b));sd=A(-n_[2],0,n_[0]);c=A(x,0,z)+n_*(R_*.985);q0('dark',[c-sd*.35+Y*(y+y0+.5),c+sd*.35+Y*(y+y0+.5),c+sd*.35+Y*(y+y0+drum-.7),c-sd*.35+Y*(y+y0+drum-.7)])
# the mosque that closes the street behind the gate
y=elev(2.5,-100);MX,MZ=2.5,-101
for(w,h,d,m) in((21,8.2,15,'wall_n'),(8.4,10.0,15.8,'stone_a')):
    for q_ in([(-w/2,0,d/2),(w/2,0,d/2),(w/2,h,d/2),(-w/2,h,d/2)],[(w/2,0,d/2),(w/2,0,-d/2),(w/2,h,-d/2),(w/2,h,d/2)],[(-w/2,0,-d/2),(-w/2,0,d/2),(-w/2,h,d/2),(-w/2,h,-d/2)],[(-w/2,h,d/2),(w/2,h,d/2),(w/2,h,-d/2),(-w/2,h,-d/2)]):q0(m,[(MX+a_,b_,MZ+c_) for a_,b_,c_ in q_])
    boxw('far','cap',(MX,h+.1,MZ+d/2),(w/2+.12,.2,.14),None,0,0,True,False)
    for i in range(int(w/1.1)):boxw('far','cap',(MX-w/2+.55+i*w/int(w/1.1),h+.65,MZ+d/2-.1),(.3,.38,.1),None,0,0,True,False)
def archp(cx,z_,w,h,m,o=0):
    a_=np.linspace(0,math.pi,13);q_=[(cx-w/2,0,z_+o),(cx+w/2,0,z_+o)]+[(cx+w/2*math.cos(t_),h-w/2*1.15+w/2*1.15*math.sin(t_),z_+o) for t_ in a_];hi('far',m,q_,np.array([(p_[0],p_[1]) for p_ in q_]))
archp(MX,MZ+7.9,4.6,7.4,'cap',.03);archp(MX,MZ+7.9,3.6,6.6,'dark',.06);archp(MX,MZ+7.9,2.6,4.2,'wood_brown',.09)
for sx in(-8.6,-6.0,6.0,8.6):archp(MX+sx,MZ+7.5,1.5,5.6,'cap',.03);archp(MX+sx,MZ+7.5,1.15,5.2,'glass',.06)
dome(MX,MZ,10.0,6.3,3.2);minaret(14.6,-95.5,33,1.6);minaret(-47,-34,27,1.35);minaret(52,31,29,1.4);dome(-54,-30,7,4.2,2.2);boxw('far','wall_n',(-54,3.5,-30),(6,3.5,6),None,0,0,True,False)
# hill ground
g=[]
for i in range(48):
    for j in range(24):
        P=[]
        for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1)):an=-math.pi/2+(a/48-.5)*2.6;d=92+b*10;x,z=2+math.cos(an)*d,-5+math.sin(an)*d;P.append((x,elev(x,z)-.15,z))
        q0('roof',P[::-1] if np.cross(np.subtract(P[1],P[0]),np.subtract(P[3],P[0]))[1]<0 else P)
print('houses',n,'tris',sum(sum(len(k) for k in e[4]) for e in HI.values()));O='/mnt/user-data/outputs/studio/'
b=save_glb('/tmp/far.glb',['far']);z=zipfile.ZipFile(O+'far.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9);z.write('/tmp/far.glb','far.glb');z.close();print(b/1e6,os.path.getsize(O+'far.zip')/1e6)

P_=np.concatenate([np.concatenate(e[0])[np.concatenate(e[4])].reshape(-1,3) for e in HI.values()]);np.save('/home/claude/town/far_tri.npy',P_.astype(np.float32))
