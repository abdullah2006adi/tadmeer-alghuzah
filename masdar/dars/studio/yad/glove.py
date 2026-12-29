import bpy,bmesh,numpy as np,math,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import rig
from scipy.spatial import cKDTree
V=rig.V.copy();F=rig.F;Wt=rig.Wb;NB=len(rig.BONES)
def new(name,V,F,Wt):
    me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],F.tolist());me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    for i,b in enumerate(rig.BONES):
        g=o.vertex_groups.new(name=b)
        for v in np.nonzero(Wt[:,i]>1e-3)[0]:g.add([int(v)],float(Wt[v,i]),'REPLACE')
    return o
bpy.ops.wm.read_factory_settings(use_empty=True)
# ---- smooth copy for the glove (nails and small creases go)
import scipy.sparse as sp
n=len(V);E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n));A=((A+A.T)>0).astype(float).tocsr();D=np.asarray(A.sum(1)).ravel()
S=V.copy()
for k in range(6):
    lap=A@S/D[:,None]-S;S=S+(.55 if k%2==0 else -.42)*lap
def normals(V,F):
    N=np.zeros_like(V);c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3):np.add.at(N,F[:,k],c)
    return N/np.linalg.norm(N,axis=1,keepdims=True)
N=normals(S,F)
if (N*(S-S.mean(0))).sum()<0:F=F[:,::-1];N=-N
y=S[:,1]
t=.0021+.0006*np.clip((y-.0)/.03,0,1)*0
infl=np.interp(y,[-.055,-.045,-.028,-.012,.004,.03,.2],[.0128,.0122,.0098,.0070,.0050,.0038,.0026])
# finger tips a touch slimmer
G=S+N*infl[:,None]
# loose folds on the back of the hand and around the wrist
def nz(p,s,seed=0):
    rng=np.random.default_rng(seed);k=rng.normal(0,1,(14,3));k/=np.linalg.norm(k,axis=1,keepdims=True);ph=rng.uniform(0,6.28,14);a=rng.uniform(.5,1,14)
    return (np.sin((p@k.T)/s*6.28+ph)*a).sum(1)/a.sum()*2.2
w=np.clip((y+.05)/.03,0,1)*np.clip((.075-y)/.03,0,1)
G+=N*(nz(G,.022,3)*.0007*w+nz(G,.011,4)*.00035*w)[:,None]
go=new('glove',G,F,Wt);bm=bmesh.new();bm.from_mesh(go.data);bm.verts.layers.deform.verify()
CUT=-.047
r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,CUT,0),plane_no=(0,-1,0),clear_outer=True)
edges=[e for e in bm.edges if e.is_boundary and all(abs(v.co.y-CUT)<1e-4 for v in e.verts)]
# rolled edge of the cuff: out, down, back inside
def ex(edges,fn):
    r=bmesh.ops.extrude_edge_only(bm,edges=edges);vs=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)]
    for v in vs:fn(v)
    return [e for e in r['geom'] if isinstance(e,bmesh.types.BMEdge)]
cx=np.mean([v.co.x for e in edges for v in e.verts]);cz=np.mean([v.co.z for e in edges for v in e.verts])
def off(dr,dy):
    def fn(v):
        d=Vector((v.co.x-cx,0,v.co.z-cz));d.normalize();v.co+=d*dr;v.co.y+=dy
    return fn
e1=ex(edges,off(.0008,-.0012));e2=ex(e1,off(-.0012,-.0010));e3=ex(e2,off(-.0014,.0008));e4=ex(e3,off(-.0012,.016))
bm.normal_update();bm.to_mesh(go.data);bm.free()
# ---- forearm skin
s=np.interp(y,[-.24,-.06,-.03,0,.05],[0,0,-.0008,-.0016,-.0016]);sk=V+N*s[:,None]
# a stronger forearm: wider and wider away from the wrist, around its own axis
e_=rig.J[rig.ix['lowerarm']];e_=e_/np.linalg.norm(e_);d_=sk@e_;r_=sk-np.outer(d_,e_);cen=np.array([r_[(d_>.05)&(d_<.09)].mean(0)]);sk=np.outer(d_,e_)+cen+(r_-cen)*np.interp(d_,[0,.03,.08,.15,.22],[1,1.10,1.26,1.36,1.38])[:,None]
so=new('arm',sk,F,Wt);bm=bmesh.new();bm.from_mesh(so.data);bm.verts.layers.deform.verify()
bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.022,0),plane_no=(0,1,0),clear_outer=True)
# the open end goes on past the elbow, so it never shows inside the picture
bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.195,0),plane_no=(0,-1,0),clear_outer=True)
ed=[e for e in bm.edges if e.is_boundary and all(abs(v.co.y+.195)<2e-4 for v in e.verts)];vv=list({v for e in ed for v in e.verts});ax=sum(v.co.x for v in vv)/len(vv);az=sum(v.co.z for v in vv)/len(vv);dl=bm.verts.layers.deform.active
for yy,k in((-.26,1.10),(-.34,1.08),(-.44,1.05),(-.60,1.03)):
    r=bmesh.ops.extrude_edge_only(bm,edges=ed)
    for v in [g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]:v.co.x=ax+(v.co.x-ax)*k;v.co.z=az+(v.co.z-az)*k;v.co.y=yy;v[dl].clear();v[dl][0]=1.0
    ed=[g for g in r['geom'] if isinstance(g,bmesh.types.BMEdge)]
bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(so.data);bm.free()
# ---- strap with its buckle and snap button, laid on the glove
gm=go.data;bv=BVHTree.FromPolygons([v.co[:] for v in gm.vertices],[p.vertices[:] for p in gm.polygons])
def surf(th,yy):
    d=Vector((math.cos(th),0,math.sin(th)));c=Vector((cx*.6,yy,cz*.6))
    h=bv.ray_cast(c+d*.09,-d,.09);return h
def band(th0,th1,yf,wd,lift,thick,n=40,taper=False):
    Vv=[];Ff=[]
    m=9
    for i in range(n+1):
        th=th0+(th1-th0)*i/n;yc=yf(th);k=1.0
        if taper:k=min(1,math.sqrt(max(1e-3,1-max(0,(i-(n-5))/5)**2)))
        ring=[]
        for j in range(m):
            u=(j/(m-1)*2-1);yy=yc+u*wd/2*k;h=surf(th,yy);p=h[0]+h[1]*(lift);ring.append((p,h[1]))
        base=len(Vv)
        prof=[(0,0),(0,thick*.7)]
        for j in range(m):
            e=1-abs(j/(m-1)*2-1)**6*.35;Vv.append(ring[j][0]+ring[j][1]*thick*e)
        Vv.append(ring[-1][0]-ring[-1][1]*.0012);Vv.append(ring[0][0]-ring[0][1]*.0012)
        M=m+2
        if i:
            for j in range(M):
                a=base-M+j;b=base-M+(j+1)%M;c=base+(j+1)%M;d=base+j;Ff.append((a,b,c,d))
    M=m+2;Ff.append(tuple(range(M-1,-1,-1)));Ff.append(tuple(range(len(Vv)-M,len(Vv))));return Vv,Ff
def add(name,Vv,Ff):
    me=bpy.data.meshes.new(name);me.from_pydata([v[:] for v in Vv],[],Ff);me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return o
yb=-.012
wrap=add('strap1',*band(math.radians(-60),math.radians(118),lambda t:yb,.0215,.0004,.0018,46))       # from the thumb side over the back
tab=add('strap2',*band(math.radians(168),math.radians(82),lambda t:yb,.0195,.0021,.0017,26,True))      # tab that folds back over it, rounded end
# buckle: thin square ring
def ringbuckle(th,wd,ln,rr):
    Vv=[];Ff=[];pts=[(-1,-1),(1,-1),(1,1),(-1,1)];path=[]
    for k in range(4):
        a,b=pts[k],pts[(k+1)%4]
        for j in range(6):path.append((a[0]+(b[0]-a[0])*j/6,a[1]+(b[1]-a[1])*j/6))
    for u,v in path:
        h=surf(th+u*ln/2/.034,yb+v*wd/2);Vv.append((h[0]+h[1]*.0026,h[1]))
    out=[];n=len(Vv);m=6
    for i in range(n):
        p,nn=Vv[i];q=Vv[(i+1)%n][0];o=Vv[i-1][0];tg=(q-o).normalized();s=tg.cross(nn).normalized()
        for k in range(m):a=6.283*k/m;out.append(p+nn*math.cos(a)*rr+s*math.sin(a)*rr)
    for i in range(n):
        for k in range(m):a=i*m+k;b=i*m+(k+1)%m;c=((i+1)%n)*m+(k+1)%m;d=((i+1)%n)*m+k;Ff.append((a,b,c,d))
    return out,Ff
buck=add('buckle',*ringbuckle(math.radians(150),.0245,.013,.0009))
h=surf(math.radians(97),yb);nn=h[1].normalized();tx=nn.cross(Vector((0,1,0))).normalized();ty=nn.cross(tx);Vv=[];Ff=[]
prof=[(.0052,.0036),(.0052,.0046),(.0046,.0053),(.0034,.0056),(.0028,.0052),(.0014,.0050)]
for r_,z_ in prof:
    for k in range(18):a=6.283*k/18;Vv.append(h[0]+nn*z_+tx*math.cos(a)*r_+ty*math.sin(a)*r_)
for i in range(len(prof)-1):
    for k in range(18):Ff.append((i*18+k,i*18+(k+1)%18,(i+1)*18+(k+1)%18,(i+1)*18+k))
Ff.append(tuple(range((len(prof)-1)*18,len(prof)*18)));snap=add('snap',Vv,Ff)
# weights of the added parts from the nearest glove vertex
GV=np.array([v.co[:] for v in go.data.vertices]);GW=np.zeros((len(GV),NB))
for v in go.data.vertices:
    for g in v.groups:GW[v.index,g.group]=g.weight
kt=cKDTree(GV)
for o in(wrap,tab,buck,snap):
    P=np.array([v.co[:] for v in o.data.vertices])
    for b in rig.BONES:o.vertex_groups.new(name=b)
    c=(P.mean(0)[None] if o in(snap,buck) else P);d,i=kt.query(c,k=6);w=GW[i].mean(1)
    if len(w)==1:w=np.repeat(w,len(P),0)
    for vi in range(len(P)):
        for b in np.nonzero(w[vi]>.002)[0]:o.vertex_groups[int(b)].add([vi],float(w[vi,b]),'REPLACE')
# ---- unwrap
for o,ang,mg in((go,66,.006),(so,66,.01),(wrap,60,.01),(tab,60,.01),(buck,60,.01),(snap,60,.01)):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    if not o.data.uv_layers:o.data.uv_layers.new(name='UVMap')
# glove parts share one sheet: join, then unwrap with sensible seams
bpy.ops.object.select_all(action='DESELECT')
for o in(go,wrap,tab,buck,snap):o.select_set(True)
for o,k in((go,0),(wrap,1),(tab,2),(buck,3),(snap,4)):
    a=o.data.attributes.new('part','INT','FACE')
    a.data.foreach_set('value',[k]*len(o.data.polygons))
bpy.context.view_layer.objects.active=go;bpy.ops.object.join()
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=.004,area_weight=.6);bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT');so.select_set(True);bpy.context.view_layer.objects.active=so
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.cylinder_project(direction='ALIGN_TO_OBJECT',align='POLAR_ZX',scale_to_bounds=True);bpy.ops.object.mode_set(mode='OBJECT')
for o in(go,so):
    for p in o.data.polygons:p.use_smooth=True
    print(o.name,len(o.data.vertices),len(o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/vm/glove.blend')
