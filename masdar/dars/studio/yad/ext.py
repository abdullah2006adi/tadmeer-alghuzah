"""left hand and forearm from the CC0 MakeHuman base mesh → hand_l.npz (cm), relaxed rest pose, smooth-subdivided"""
import bpy,json,re,numpy as np
from scipy.spatial.transform import Rotation as Rot
MH='/home/claude/mh/';L=open(MH+'base.obj').read().split('\n');V=np.array([[float(x) for x in l.split()[1:4]] for l in L if l.startswith('v ')])*10.
g='';Q=[]
for l in L:
    if l.startswith('g '):g=l[2:].strip()
    elif l.startswith('f ') and g=='body':Q.append([int(p.split('/')[0])-1 for p in l.split()[1:]])
sk=json.load(open(MH+'default.mhskel'));wj=json.load(open(MH+'default_weights.mhw'))['weights'];JP=lambda n:V[sk['joints'][n]].mean(0)
FN=['thumb','index','middle','ring','pinky'];MAIN=['lowerarm','hand']+[f'{f}_{k}' for f in FN[1:] for k in('metacarpal','01','02','03')]+[f'thumb_{k}' for k in('01','02','03')];ix={n:i for i,n in enumerate(MAIN)}
mp={'lowerarm01.L':'lowerarm','lowerarm02.L':'lowerarm','wrist.L':'hand'}
for i,f in enumerate(FN):
    for k in(1,2,3):mp[f'finger{i+1}-{k}.L']=f'{f}_0{k}'
for i in(1,2,3,4):mp[f'metacarpal{i}.L']=FN[i]+'_metacarpal'
W=np.zeros((len(V),len(MAIN)));tot=np.zeros(len(V))
for b,l in wj.items():
    for v,w in l:
        tot[v]+=w
        if b in mp:W[v,ix[mp[b]]]+=w
B=lambda b,e='head':JP(sk['bones'][b][e]);J={'lowerarm':B('lowerarm01.L'),'hand':B('wrist.L')}
for b,n in mp.items():
    if n not in J:J[n]=B(b)
TIP={f:B(f'finger{i+1}-3.L','tail') for i,f in enumerate(FN)};PAR={'lowerarm':None,'hand':'lowerarm','thumb_01':'hand','thumb_02':'thumb_01','thumb_03':'thumb_02'}
for f in FN[1:]:PAR.update({f+'_metacarpal':'hand',f+'_01':f+'_metacarpal',f+'_02':f+'_01',f+'_03':f+'_02'})
frac=W.sum(1)/np.maximum(tot,1e-9);sel=frac>.5;faces=[q for q in Q if all(sel[i] for i in q)];used=sorted({i for q in faces for i in q});rm={v:i for i,v in enumerate(used)};P=V[used];Wt=W[used]/np.maximum(W[used].sum(1,keepdims=True),1e-9);faces=[[rm[i] for i in q] for q in faces]
import os
s=float(os.environ.get('HAND_CM','19.6'))/np.linalg.norm(TIP['middle']-J['hand']);c=J['hand'].copy();P=(P-c)*s;J={k:(v-c)*s for k,v in J.items()};TIP={k:(v-c)*s for k,v in TIP.items()};print('quads',len(faces),'verts',len(P),'scale',round(s,3))
# the base rig bends the fingers at the web; the real knuckles sit about 2 cm nearer to the wrist: move the joints and re-weight the skin around them
smooth=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
_x=J['index_01']-J['pinky_01'];_x/=np.linalg.norm(_x)
for f,d in(('index',1.30),('middle',1.20),('ring',1.20),('pinky',1.15)):
    v=J[f+'_metacarpal']-J[f+'_01'];J[f+'_01']=J[f+'_01']+v/np.linalg.norm(v)*d
G4=FN[1:];pal=[ix['hand']]+[ix[f+'_metacarpal'] for f in G4]
T4=[];L4=[]
for f in G4:
    a=J[f+'_02']-J[f+'_01'];a/=np.linalg.norm(a);q=P-J[f+'_01'];T4.append(q@a);L4.append((q-np.outer(q@a,a))@_x)
T4=np.stack(T4,1);L4=np.stack(L4,1);A4=np.exp(-(L4/.62)**2/1.0)+1e-9;A4/=A4.sum(1,keepdims=True);st=smooth((A4*T4).sum(1),-.85,1.0)
tb_=Wt[:,[ix['thumb_01'],ix['thumb_02'],ix['thumb_03']]].sum(1);hb=Wt[:,pal].sum(1);far=np.abs(L4).min(1);st=st*(1-smooth(far,1.3,2.2))
mv=hb*st;Wt[:,pal]*=(1-st)[:,None]
for i,f in enumerate(G4):Wt[:,ix[f+'_01']]+=mv*A4[:,i]
# thumb: its first joint sits at the wrist side of the ball of the thumb
v=J['thumb_01']-J['thumb_02'];u=v/np.linalg.norm(v);tgt=J['thumb_01']+u*1.45;J['thumb_01']=tgt
a=J['thumb_02']-J['thumb_01'];a/=np.linalg.norm(a);q=P-J['thumb_01'];t=q@a;r=np.linalg.norm(q-np.outer(t,a),axis=1);want=smooth(t,-.3,2.6)*(1-smooth(r,1.5,2.7));hb=Wt[:,pal].sum(1);tw=Wt[:,[ix['thumb_01'],ix['thumb_02'],ix['thumb_03']]].sum(1);add=np.clip(want-tw,0,1)*np.minimum(1,hb/np.maximum(1-tw,1e-6))
kk=np.clip(add/np.maximum(hb,1e-6),0,1);Wt[:,pal]*=(1-kk)[:,None];Wt[:,ix['thumb_01']]+=add;Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9)
print('phalanges',{f:[round(float(np.linalg.norm(J[f+'_02']-J[f+'_01'])),2),round(float(np.linalg.norm(J[f+'_03']-J[f+'_02'])),2),round(float(np.linalg.norm(TIP[f]-J[f+'_03'])),2)] for f in FN},'palm',{f:round(float(np.linalg.norm(J[f+'_01'])),2) for f in FN})
# relaxed rest: every finger bent a little about its own axis, thumb turned toward the palm
f_=J['middle_01']/np.linalg.norm(J['middle_01']);x=J['index_01']-J['pinky_01'];x-=f_*x.dot(f_);x/=np.linalg.norm(x);b_=np.cross(x,f_);print('thumb on',np.round([J['thumb_03']@x,J['thumb_03']@f_,J['thumb_03']@b_],2),'middle tip',np.round([TIP['middle']@x,TIP['middle']@f_,TIP['middle']@b_],2))
bend={}
for f in FN[1:]:
    for k,a in(('01',14),('02',20),('03',14)):bend[f'{f}_{k}']=(-x,a)
R={n:Rot.identity() for n in MAIN};T={n:J[n].copy() for n in MAIN}
def order():
    done=[];rest=list(MAIN)
    while rest:
        for n in list(rest):
            if PAR[n] is None or PAR[n] in done:done.append(n);rest.remove(n)
    return done
for n in order():
    p=PAR[n]
    if p is None:continue
    T[n]=T[p]+R[p].apply(J[n]-J[p]);r=R[p]
    if n in bend:ax,a=bend[n];r=R[p]*Rot.from_rotvec(ax*np.radians(a))
    R[n]=r
NP=np.zeros_like(P)
for i,n in enumerate(MAIN):
    w=Wt[:,i];m=w>0;NP[m]+=w[m,None]*(R[n].apply(P[m]-J[n])+T[n])
TIP={f:R[f+'_03'].apply(TIP[f]-J[f+'_03'])+T[f+'_03'] for f in FN};J=T
bpy.ops.wm.read_factory_settings(use_empty=True);me=bpy.data.meshes.new('h');me.from_pydata(NP.tolist(),[],faces);me.update();o=bpy.data.objects.new('h',me);bpy.context.scene.collection.objects.link(o)
for i,n in enumerate(MAIN):
    vg=o.vertex_groups.new(name=n)
    for v in np.nonzero(Wt[:,i]>1e-4)[0]:vg.add([int(v)],float(Wt[v,i]),'REPLACE')
m=o.modifiers.new('s','SUBSURF');m.levels=1;m.render_levels=1;m.boundary_smooth='PRESERVE_CORNERS';bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier='s');me=o.data;me.calc_loop_triangles()
VV=np.array([v.co[:] for v in me.vertices]);F3=np.array([t.vertices[:] for t in me.loop_triangles]);WW=np.zeros((len(VV),len(MAIN)))
for v in me.vertices:
    for q in v.groups:WW[v.index,q.group]=q.weight
WW/=np.maximum(WW.sum(1,keepdims=True),1e-9)
# keep 22 cm of forearm
ax=J['lowerarm']-J['hand'];ax/=np.linalg.norm(ax);d=(VV-J['hand'])@ax;k=d<22;fs=k[F3].all(1);F3=F3[fs];u=np.unique(F3);r=-np.ones(len(VV),int);r[u]=np.arange(len(u));F3=r[F3];VV=VV[u];WW=WW[u]
pl=lambda n:(lambda q:np.cross(q[1]-q[0],q[2]-q[1]))([JP(j) for j in sk['planes'][sk['bones'][n]['rotation_plane']]])
tn=pl('finger1-2.L');tn/=np.linalg.norm(tn)
np.savez('hand_l.npz',tn=tn,V=VV,F=F3,W=WW,names=np.array([n+'_l' for n in MAIN]),J=np.array([J[n] for n in MAIN]),par=np.array([MAIN.index(PAR[n]) if PAR[n] else -1 for n in MAIN]));print('verts',len(VV),'tris',len(F3))
