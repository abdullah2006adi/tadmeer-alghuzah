exec(open('/home/claude/town/build.py').read())
COL=[]
def cyl(x,z,r,h,y=0):COL.append(['c',x,z,r,y,y+h])
def bx(x0,x1,y0,y1,z0,z1,t=''):COL.append([x0,x1,y0,y1,z0,z1,t])
kx=lambda f,l,y,k,**o:[win(f,f.S(c),y,kk,**o) for c,kk in zip(l,k) if kk is not None]
# ================= A: corner building with the library
A_s=fac('A_s','wA','s',-17,-4,-17,-5,7.4,'stone_a',my=1.45);A_e=fac('A_e','wA','e',-17,-4,-17,-5,7.4,'stone_a',my=1.45,off=A_s.off+[13,0])
u=A_s.up(.42);roller(u,A_s.S(-14.2),3.0,2.33,'sh_blue');shopfront(u,A_s.S(-8.7),5.2,2.38,'book','wood_green');awning(A_s,A_s.S(-8.7),5.7,3.38,2.82,1.35,'awn_g')
kx(A_s,[-14.83,-6.17],5.05,[0,3],surround=True);sign(A_s,A_s.S(-8.7),4.35,2.6,.95,'s_lib');acu(A_s,A_s.S(-12.35),5.35);lamp(A_s,A_s.S(-12.0),3.25)
kx(A_e,[-15,-11],1.62,[2,2],surround=True);kx(A_e,[-15,-11,-7],5.05,[3,1,0],surround=True);acu(A_e,A_e.S(-13.15),5.5,True);pipe(A_e,A_e.S(-5.35),0,7.4);lamp(A_e,A_e.S(-9.2),3.2);poster(A_e,A_e.S(-13.2),1.5,.75,1.05,'p0',.02);poster(A_e,A_e.S(-7.2),1.6,.75,1.05,'p2',-.03)
for f in(A_s,A_e):cornice(f,3.62,.2,.1);cornice(f,7.32,.16,.12);cables(f,3.9,0 if f is A_s else .6,f.W,3,1);f.wall()
parapet([A_s,A_e],7.4,.5,merl=(.42,.42,.36));shell('wA',-17,-4,-17,-5,7.4,'stone_a','se')
A2s=fac('A2_s','wA','s',-17,-10,-17,-11,3.0,'wall_b',dens=56,base=7.4);A2e=fac('A2_e','wA','e',-17,-10,-17,-11,3.0,'wall_b',dens=56,base=7.4);win(A2s,3.5,1.6,3);win(A2e,3,1.6,1)
for f in(A2s,A2e):f.wall()
parapet([A2s,A2e],3.0,.45);shell('wA',-17,-10,-17,-11,10.4,'wall_b','se')
antenna('tA',-9,7.4,-8);antenna('tA',-15,10.4,-15,2.6);tank('tA',-5.6,7.4,-7.2);dish('tA',-11.6,7.9,-5.9,-.7,.5);dish('tA',-4.6,7.9,-12.5,1.2,.45)
# ================= B: left side of the alley
B_s=fac('B_s','wB','s',-38,-17,-17,-5,6.6,'wall_b',parts=[(0,14,56),(14,21,96)])
kx(B_s,[-35.9,-31.7,-27.5,-23.3,-19.1],4.75,[1,0,3,2,3]);roller(B_s,B_s.S(-20),2.6,2.6,'sh_green');roller(B_s,B_s.S(-26),2.6,2.6,'sh_rust');adoor(B_s,B_s.S(-29.5),1.4,2.5);poster(B_s,B_s.S(-22.8),1.4,.75,1.05,'p1',.03);poster(B_s,B_s.S(-23.7),1.5,.75,1.05,'p3',-.02);acu(B_s,B_s.S(-21.35),4.3,True);acu(B_s,B_s.S(-30),4.4)
cornice(B_s,3.3);cables(B_s,3.55,0,21,2,2);pipe(B_s,B_s.S(-17.6),0,6.6);B_s.wall();parapet([B_s],6.6,.5);shell('wB',-38,-17,-17,-5,6.6,'wall_b','s');dish('tB',-19.6,7.05,-6.2,-.5);tank('tB',-24,6.6,-7);antenna('tB',-28,6.6,-6.5)
# ================= C: south of the alley, west of the square
C_n=fac('C_n','wC','n',-38,-9,3,24,6.2,'stone_a',parts=[(0,10.5,128),(10.5,29,56)]);C_e=fac('C_e','wC','e',-38,-9,3,24,6.2,'stone_a',parts=[(0,10.5,6),(10.5,21,128)])
kx(C_n,[-35.6,-30.75,-25.9,-21.1,-16.25,-11.4],4.55,[0,1,3,0,3,1],surround=True);poster(C_n,C_n.S(-15.4),1.75,3.4,1.5,'g_ilm',.03);poster(C_n,C_n.S(-12.75),1.6,1.25,.88,'g_iqra',-.05);poster(C_n,C_n.S(-10.3),1.45,.75,1.05,'p2',.02);poster(C_n,C_n.S(-11.15),1.38,.75,1.05,'p0',-.03);adoor(C_n,C_n.S(-20.5),1.4,2.6);lamp(C_n,C_n.S(-13.9),3.2);acu(C_n,C_n.S(-13.8),4.6)
kx(C_e,[5.6,10.9],4.55,[3,0],surround=True);win(C_e,C_e.S(5.3),1.55,2,surround=True);roller(C_e,C_e.S(9.5),2.4,2.6,'sh_grey');adoor(C_e,C_e.S(7.15),1.5,2.7);acu(C_e,C_e.S(9.2),4.2);pipe(C_e,C_e.S(3.45),0,6.2);lamp(C_e,C_e.S(12.0),3.0)
for f in(C_n,C_e):cornice(f,3.1);cables(f,3.36,0 if f is C_n else 10.5,f.W,3,3);f.wall()
parapet([C_n,C_e],6.2,.55);shell('wC',-38,-9,3,24,6.2,'stone_a','ne');antenna('tC',-12,6.2,6);tank('tC',-10.4,6.2,11.2,mat='tank_b');dish('tC',-9.8,6.7,5.4,1.3)
# ================= D, E: south of the square
D_n=fac('D_n','wD','n',-9,6,13,26,6.6,'stone_b');E_n=fac('E_n','wE','n',6,26,13,26,8.4,'wall_e',parts=[(0,13,6),(13,20,128)])
kx(D_n,[-7.1,-3.4,.4,4.1],4.85,[3,1,0,3],surround=True);roller(D_n,D_n.S(-5.5),2.8,2.6,'sh_rust');shopfront(D_n,D_n.S(1.5),5.0,2.75,'tin','wood_blue');sign(D_n,D_n.S(1.5),3.25,2.6,.8,'s_groc');adoor(D_n,D_n.S(-2.4),1.4,2.6);lamp(D_n,D_n.S(4.75),3.2);acu(D_n,D_n.S(-1.5),4.5);cornice(D_n,3.78,.16);cables(D_n,3.98,0,15,3,4);D_n.wall();parapet([D_n],6.6,.5);shell('wD',-9,6,13,26,6.6,'stone_b','n')
kx(E_n,[8,12],4.85,[1,0]);kx(E_n,[7.6,10.4],7.15,[0,1],w=.85,h=1.1);roller(E_n,E_n.S(9.3),2.8,2.6,'sh_beige');adoor(E_n,E_n.S(11.85),1.3,2.6);acu(E_n,E_n.S(10.05),4.4,True);cornice(E_n,3.4);cornice(E_n,8.3,.14,.1);cables(E_n,3.66,13,20,3,5);pipe(E_n,E_n.S(6.35),0,8.4);E_n.wall();parapet([E_n],8.4,.5);shell('wE',6,26,13,26,8.4,'wall_e','n')
antenna('tE',12,8.4,14.5);tank('tE',8.6,8.4,14.2);tank('tD',-6.4,6.6,14.4);dish('tD',3,7.05,13.6,2.6);antenna('tD',-1,6.6,14)
# ================= F: east of the square
F_w=fac('F_w','wF','w',13,28,-6,13,9.0,'wall_f')
kx(F_w,[-4.1,-.3,7.3,11.1],4.72,[3,0,3,1]);kx(F_w,[-4.1,-.3,3.5,7.3,11.1],7.7,[0,3,1,0,3],h=1.4);roller(F_w,F_w.S(1.5),3.0,2.6,'sh_blue');roller(F_w,F_w.S(7.5),3.0,2.6,'sh_green');adoor(F_w,F_w.S(-3.4),1.5,2.7);awning(F_w,F_w.S(7.5),3.4,3.12,2.68,1.1,'awn_r');sign(F_w,F_w.S(4.4),4.25,2.4,.7,'s_souq');acu(F_w,F_w.S(4.6),5.0);acu(F_w,F_w.S(-2.25),7.45,True);lamp(F_w,F_w.S(4.4),3.35)
cornice(F_w,3.22);cornice(F_w,6.42);cornice(F_w,8.92,.16,.12);cables(F_w,3.5,0,19,3,6);cables(F_w,6.66,3,16,2,7);pipe(F_w,F_w.S(-5.55),0,9.0);F_w.wall();parapet([F_w],9.0,.5);shell('wF',13,28,-6,13,9.0,'wall_f','w');antenna('tF',14.4,9,2);dish('tF',13.6,9.45,8.4,-1.4,.5);tank('tF',14.4,9,-3.4);tank('tF',14.4,9,-2.0,mat='tank_b')
# ================= G: house with the balconies
G_w=fac('G_w','wG','w',9,24,-28,-6,10.4,'wall_g',parts=[(0,12,88),(12,22,128)]);G_s=fac('G_s','wG','s',9,24,-28,-6,10.4,'wall_g',parts=[(0,4,128),(4,15,6)],off=G_w.off+[22,0])
kx(G_w,[-26.2,-22.6,-15.4,-7.6],4.85,[1,0,0,3]);kx(G_w,[-26.2,-22.6,-15.4,-7.6],8.25,[0,3,1,0]);u=G_w.up(.42);roller(u,G_w.S(-9.5),3.0,2.4,'sh_beige');roller(G_w,G_w.S(-14.6),3.0,2.6,'sh_blue');shopfront(G_w,G_w.S(-21),5.0,2.7,'bread','wood_brown');sign(G_w,G_w.S(-21),3.12,2.6,.7,'s_bak');acu(G_w,G_w.S(-13.95),7.55);lamp(G_w,G_w.S(-17.2),3.1)
IT=[(.62,.95,'cloth_w'),(.5,.75,'cloth_b'),(.9,1.1,'cloth_c'),(.45,.7,'cloth_r'),(.62,.9,'cloth_w'),(.5,.8,'cloth_g')]
for j,ty in enumerate((3.4,6.8)):
    for i,zc in enumerate((-11.5,-19.5)):
        balcdoor(G_w,G_w.S(zc-.6),ty+.05,mat=['wood_green','wood_blue'][(i+j)%2]);win(G_w,G_w.S(zc+1.25),ty+1.5,0,.8,1.2);s0,s1,top,g=balcony(G_w,G_w.S(zc),ty)
        if (i+j)%2==0:rug(G_w,s0+.5,1.1,top,1.14,'rug_a' if j else 'rug_b');rug(G_w,s0+1.75,.75,top,1.14,'cloth_w',.7)
        else:laundry('tG',G_w.P(s0+.15,ty+1.95,.95),G_w.P(s1-.15,ty+1.95,.95),IT[i:]+IT[:i]);[tube('tG','iron',[G_w.P(s,ty+1.0,.95),G_w.P(s,ty+2.0,.95)],.012,6,24,loseg=3) for s in(s0+.12,s1-.12)]
        for k,s in enumerate((s0+.35,s1-.4)):
            if (i+k+j)%2:ph('potted_plant_02','tG',G_w.P(s,ty,.75),U_(0,6),.85,['potted_plant_02_pot','potted_plant_02_leaves'],px=150)
            else:ph('planter_pot_clay','tG',G_w.P(s,ty,.8),U_(0,6),1.5,px=90)
kx(G_s,[11],4.85,[3]);kx(G_s,[11],8.25,[1])
for f in(G_w,G_s):cornice(f,3.4,.18);cornice(f,6.8,.18);cornice(f,10.3,.18,.12);cables(f,3.0 if f is G_w else 3.66,0,f.W if f is G_w else 4,3,8);f.wall()
pipe(G_w,G_w.S(-6.3),.42,10.4);pipe(G_w,G_w.S(-17.35),0,10.4);parapet([G_w,G_s],10.4,.5);shell('wG',9,24,-28,-6,10.4,'wall_g','ws');antenna('tG',10.4,10.4,-12);antenna('tG',11,10.4,-20,2.8);tank('tG',10.3,10.4,-8.4);tank('tG',10.3,10.4,-24.5,mat='tank_b');dish('tG',9.7,10.85,-15.5,-1.3,.5);dish('tG',9.9,10.85,-6.6,-.4,.42)
# ================= the northern street and the old gate
N1=fac('N1_e','wN','e',-15,-4,-38,-17,9.2,'wall_n',dens=60);kx(N1,[-35.9,-23.3,-19.1],1.5,[2,2,2]);kx(N1,[-35.9,-31.7,-27.5,-23.3,-19.1],4.6,[0,3,1,3,0]);kx(N1,[-35.9,-31.7,-27.5,-23.3,-19.1],7.6,[3,0,3,1,3]);roller(N1,N1.S(-31.7),2.6,2.5,'sh_green');adoor(N1,N1.S(-27.5),1.4,2.6);cornice(N1,3.1);cornice(N1,6.1);cables(N1,3.4,0,21,2,9);acu(N1,N1.S(-21.3),4.3);acu(N1,N1.S(-29.6),7.2,True);pipe(N1,.4,0,9.2);N1.wall();parapet([N1],9.2,.5);shell('wN',-15,-4,-38,-17,9.2,'wall_n','e');tank('tN',-5.4,9.2,-21);dish('tN',-4.5,9.65,-26,1.2);antenna('tN',-6,9.2,-30)
N2=fac('N2_e','wM','e',-15,-5,-60,-38,7.0,'stone_a',dens=44);kx(N2,[-57.8,-49,-40.2],1.5,[2,2,2]);kx(N2,[-57.8,-53.4,-49,-44.6,-40.2],4.9,[0,3,1,3,0]);roller(N2,N2.S(-53.4),2.6,2.5,'sh_grey');adoor(N2,N2.S(-44.6),1.4,2.6);cornice(N2,3.4);acu(N2,N2.S(-46.6),4.6);N2.wall();parapet([N2],7.0,.5);shell('wM',-15,-5,-60,-38,7.0,'stone_a','e');tank('tM',-6.2,7,-45);dish('tM',-5.5,7.45,-41,1.1)
N3=fac('N3_w','wO','w',9,22,-58,-28,8.2,'stone_b',dens=44);zs=[-55.9,-51.6,-47.3,-43,-38.7,-34.4,-30.1];kx(N3,[zs[0],zs[2],zs[4],zs[6]],1.5,[2]*4);kx(N3,zs,4.75,[3,0,1,3,0,3,1]);roller(N3,N3.S(zs[1]),2.8,2.6,'sh_rust');roller(N3,N3.S(zs[3]),2.8,2.6,'sh_green');adoor(N3,N3.S(zs[5]),1.5,2.7);cornice(N3,3.3);cables(N3,3.55,0,30,2,10);acu(N3,N3.S(-36.6),4.4);acu(N3,N3.S(-49.4),4.4,True);awning(N3,N3.S(zs[3]),3.2,3.12,2.7,1.0,'awn_g');N3.wall();parapet([N3],8.2,.5);shell('wO',9,22,-58,-28,8.2,'stone_b','w');tank('tO',10.4,8.2,-33);antenna('tO',11,8.2,-40);dish('tO',9.7,8.65,-46,-1.2)
GT=fac('GT_s','wT','s',-17.5,22.5,-66,-63.4,10.5,'stone_a',parts=[(0,12.6,8),(12.6,27.4,56),(27.4,40,8)],my=1.6)
for sc,w,h in((20,6.4,8.2),(11,3.4,5.6),(29,3.4,5.6)):spandrel(GT,sc,w,h,'stone_a',20,2.6);archring(GT,sc,w,h,.1,.5 if w>5 else .35,20)
cornice(GT,9.2,.24,.16,ext=0);GT.wall();parapet([GT],10.5,.35,merl=(.9,.7,.75));shell('wT',-17.5,22.5,-66,-63.4,10.5,'stone_a','sn')
# ================= pavements
def pave(x0,x1,z0,z1,h,faces,seed):
    r=np.random.default_rng(seed);quad('cb','pave',[(x0,h,z1),(x1,h,z1),(x1,h,z0),(x0,h,z0)],104)
    for fc in faces:
        a,b=(x0,x1) if fc in'sn' else(z0,z1);p=a
        while p<b-.02:
            L=min(b-p,r.uniform(.55,.95));L=b-p if b-p-L<.3 else L;c=p+L/2;y=(h+.012)/2
            C={'s':(c,y,z1-.09),'n':(c,y,z0+.09),'e':(x1-.09,y,c),'w':(x0+.09,y,c)}[fc];H=(L/2-.003,y,.1) if fc in'sn' else(.1,y,L/2-.003);boxw('cb','kerb',A(*C)+r.uniform(-.004,.004,3),H,None,.016,0,True,False);p+=L
        P={'s':[(x0,0,z1),(x1,0,z1),(x1,h,z1),(x0,h,z1)],'n':[(x1,0,z0),(x0,0,z0),(x0,h,z0),(x1,h,z0)],'e':[(x1,0,z1),(x1,0,z0),(x1,h,z0),(x1,h,z1)],'w':[(x0,0,z0),(x0,0,z1),(x0,h,z1),(x0,h,z0)]}[fc];quad('cb','kerb',P,120,False,True)
pave(-17,-3.2,-5,-2.6,.42,'swe',1);pave(-3.4,-2.6,-4.9,-3.7,.2,'sen',2);pave(4.2,9,-12.5,-4.2,.42,'wsn',3)
# ================= cover: crates, barrels, sacks
pallet('pr',7.2,0,4.4,2.5,2.5)
for c in((6.62,.14,3.82),(7.78,.14,3.82),(6.62,.14,4.98),(7.78,.14,4.98),(7.7,1.29,3.9,1.15,.12),(11.4,0,9.9),(11.4,1.15,9.9,1.15,.2),(-1.0,0,1.2,1.1,.35)):crate('pr',*c)
pallet('pr',-5,0,8.6,2.5,1.35);[crate('pr',*c) for c in((-5.58,.14,8.6),(-4.42,.14,8.6),(-5.5,1.29,8.65,1.15,-.08))]
pallet('pr',1,0,-8.6,2.5,1.35);[crate('pr',*c) for c in((.42,.14,-8.6),(1.58,.14,-8.6))]
pallet('pr',-14.2,.42,-3.6,2.5,1.35);[crate('pr',*c) for c in((-14.78,.56,-3.6),(-13.62,.56,-3.6))]
crate('pr',8.1,.42,-5.2,1.05,.05,'wood_dark')
for x,z,k,y in((4.75,-3.45,'blue',0),(5.45,-3.1,'plastic',0),(-1.6,11.4,'red',0),(-.95,11.85,'red',0),(12.2,7.4-.9,'plastic',0),(-11.3,2.35,'red',0),(-12.45,-3.9,'blue',.42),(.1,1.85,'blue',0)):barrel('pr',x,z,k,y)
sandbags('pr',9.5,12.6,-5.45,4)
for i,k in enumerate((1,2,1,1,2,1,2)):
    x=-3.4+1.7*i;y=.42 if x>4.2 else 0;m='concrete_road_barrier'+('' if k==1 else '_02');ph(m,'pr',(x,y,-12.92),U_(-.04,.04)+(math.pi if i%3==0 else 0),(1.04,1.04 if k==1 else .78,1.0),px=250)
for i,(x,z,s,sd) in enumerate(((-6.6,-1.4,(.7,.24,.42),3),(-7.4,-.8,(.5,.2,.34),4),(-6.1,-.75,(.24,.2,.2),5),(-7.0,-2.0,(.2,.17,.24),6),(3.1,10.6,(.6,.22,.36),7),(2.4,10.2,(.2,.2,.16),8))):rock('pr','rubble',(x,s[1]*.25,z),s,sd,90)
for i in range(26):x,z=[(-6.9,-1.0),(12.2,12.3),(-17.4,2.4),(3.3,-12.0)][i%4];s=U_(.05,.15);rock('pr','rubble',(x+U_(-.8,.8),s*.2,z+U_(-.5,.5)),(s,s*.8,s*U_(.7,1.2)),50+i,60,True)
# ================= small things along the walls
ph('potted_plant_02','pr',(-8.5,0,6.0),1,1.25,px=190);ph('planter_pot_clay','pr',(-8.6,0,3.95),2,1.7,px=120);ph('plastic_monobloc_chair_01','pr',(-8.45,0,11.6),1.35,1,px=230);ph('metal_trash_can','pr',(-8.95,0,12.45),.0,1,['metal_trash_can','metal_trash_can_lid','metal_trash_can_handle_left','metal_trash_can_handle_right'],px=200);cyl(-8.45,12.45,.32,.9)
boxw('pr','plank_old',(-8.72,.62,9.2),(.05,.62,.6),Rz(-.09),.004,90)
for i,(k,x,y,z,r) in enumerate((('plastic_crate_02',4.45,0,12.55,.1),('plastic_crate_02',4.47,.25,12.56,-.05),('plastic_crate_03',5.05,0,12.6,.0),('plastic_crate_03',5.03,.27,12.6,.12),('plastic_crate_02',5.55,0,12.5,.3),('cardboard_box_01',4.5,.5,12.55,.4),('cardboard_box_01',-.55,0,12.6,.2))):ph(k,'pr',(x,y,z),r+math.pi,1,px=170)
bx(4.15,5.85,0,.6,12.25,13)
ph('metal_trash_can','pr',(7.35,0,12.5),.4,1,['metal_trash_can_rust','metal_trash_can_rust_lid'],key='metal_trash_can#r',px=190);ph('trashbag','pr',(6.35,0,12.45),.7,1.05,px=140);cyl(6.9,12.45,.4,.9)
ph('potted_plant_02','pr',(12.5,0,-4.75),2,1.3,px=190);ph('planter_pot_clay','pr',(12.55,0,-2.15),0,1.8,px=120);ph('small_wooden_table_01','pr',(12.4,0,4.55),math.pi/2,1,px=190);ph('brass_pot_01','pr',(12.4,.53,4.4),1,.8,px=110);ph('ceramic_vase_01','pr',(12.45,.53,4.8),1,.6,px=100);ph('plastic_monobloc_chair_01','pr',(12.35,0,3.65),-1.3,1,px=230);ph('wooden_stool_01','pr',(12.4,0,5.45),.4,1,px=150);bx(12.05,13,0,.75,3.3,5.7)
ph('small_lpg_tank','pr',(12.6,0,11.75),.3,1,px=180);ph('small_lpg_tank','pr',(12.62,0,12.2),2.0,1,px=180);cyl(12.6,11.98,.38,.7)
for i in range(3):ph('old_tyre','pr',(12.55,.09+i*.165,.6-1.0),i*1.3,(1.05,1.05,1.05),rx=math.pi/2,px=150)
cyl(12.55,-.4,.34,.55)
ph('wooden_ladder','pr',(8.45,.42,-7.0),0,1.35,px=190);ph('utility_box_02','pr',(8.75,.42,-11.7),-math.pi/2,1,px=210);bx(8.5,9,.42,1.54,-12.2,-11.2);ph('trashbag','pr',(8.55,.42,-10.8),2.2,.95,px=130)
ph('painted_wooden_bench','pr',(-11.95,.42,-4.68),0,1.05,px=220);bx(-12.6,-11.3,.42,1.1,-5,-4.42);ph('potted_plant_02','pr',(-5.55,.42,-4.62),3,1.3,px=190);ph('planter_pot_clay','pr',(-4.6,.42,-4.65),0,1.7,px=120);ph('trashbag','pr',(-16.4,.42,-3.1),1,1.1,px=140);ph('wicker_basket_01','pr',(-11.0,.42,-4.55),.4,1.3,px=170);ph('utility_box_02','pr',(-3.75,0,-8.15),math.pi/2,1,px=210);bx(-4,-3.5,0,1.12,-8.65,-7.65)
ph('power_box_01','tA',A_e.P(A_e.S(-8.3),1.75,.05),ry_of(A_e),1.0,['power_box_01_box'],px=130);ph('power_box_01','tF',F_w.P(F_w.S(9.75),1.7,.05),ry_of(F_w),1.0,['power_box_01_box'],px=130)
ph('covered_car','car',(-22.5,0,-.6),.15,1.0,px=620)
# ================= poles and wires
for x,z,h in((-19.5,2.4,8.5),(2.5,12.4,8.0)):
    tube('po','wood_pole',[(x,0,z),(x,h*.5,z),(x,h,z)],[.15,.135,.11],20,110,loseg=8);boxw('po','wood_pole',(x,h-.74,z),(.9,.06,.055),None,.006,72);boxw('po','wood_pole',(x,h-1.25,z),(.6,.05,.05),None,.006,72)
    for dx in(-.8,-.4,.4,.8):tube('po','insul',[(x+dx,h-.68,z),(x+dx,h-.64,z),(x+dx,h-.6,z),(x+dx,h-.57,z),(x+dx,h-.53,z)],[.02,.05,.028,.045,.02],12,40,loseg=5)
    tube('po','metal_white',[(x+.24,h-2.6,z),(x+.24,h-2.55,z),(x+.24,h-1.75,z),(x+.24,h-1.7,z)],[.1,.2,.2,.1],20,56,loseg=10);boxw('po','metal_white',(x-.02,2.2,z+.16),(.13,.2,.06),None,.008,64)
W0=[((-19.5,7.75,2.4),(-9,6.1,3)),((2.5,7.25,12.4),(13,7.4,10)),((2.5,7.25,12.4),(-4,6.4,13)),((-19.5,7.75,2.4),(-17,6.4,-5)),((-4,6.8,-9),(9,7.2,-11)),((-4,7,-13.5),(9,8.4,-19)),((-9,5.8,8),(13,7,.5)),((-4.2,6.9,-6),(13,8.2,-5.8))]
for i,(a,b) in enumerate(W0):
    for k in range(1+(i%3!=1)+(i in(0,2,6))):
        a_,b_=A(*a)+[0,.09*k,.05*k],A(*b)+[0,.06*k,-.06*k];sg=.55+.16*k;tube('wi','cable',[a_+(b_-a_)*t-Y*sg*4*t*(1-t) for t in np.linspace(0,1,25)],.011 if k else .016,6,14,loseg=3)
# ================= weeds: real plants, filmed one by one, and cards for the browser
WEED=[(-8.6,4.6),(-8.6,12.0),(-3.6,12.7),(5.75,12.75),(12.7,10.9),(12.7,-1.4),(-3.72,-5.95),(-16.5,2.7),(-3.6,-11.8),(3.95,-4.6),(3.9,-9.5),(10.75,12.75),(-6.9,12.75),(-3.72,-16),(-9.9,2.8),(-16.2,-2.35),(-2.4,-3.6),(8.75,-14.4),(12.7,-5.6),(-22.5,2.75)]
