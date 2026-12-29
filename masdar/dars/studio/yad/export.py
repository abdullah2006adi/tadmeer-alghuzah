import bpy,numpy as np,json,pickle
import rig
from scipy.spatial.transform import Rotation as Rot
bpy.ops.wm.open_mainfile(filepath='/home/claude/vm/glove.blend')
buf=bytearray();meta={'bones':[dict(n=b,p=rig.par[i],v=[round(float(x),5) for x in rig.piv[i]]) for i,b in enumerate(rig.BONES)],'mesh':{},'anim':{}}
def put(a):
    while len(buf)%4:buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
for nm in('glove','arm'):
    o=bpy.data.objects[nm];me=o.data;me.calc_loop_triangles();nv=len(me.vertices);P=np.zeros(nv*3);me.vertices.foreach_get('co',P);P=P.reshape(-1,3);N=np.zeros(nv*3);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
    L=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',L);U=np.zeros(len(me.loops)*2);me.uv_layers.active.data.foreach_get('uv',U);U=U.reshape(-1,2);T=np.zeros(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',T)
    W=np.zeros((nv,len(rig.BONES)))
    for v in me.vertices:
        for g in v.groups:W[v.index,g.group]=g.weight
    key=np.c_[L[T],np.round(U[T]*65535).astype(int)];u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();vi=u[:,0]
    I=np.argsort(-W[vi],1)[:,:4];w=np.take_along_axis(W[vi],I,1);w/=w.sum(1,keepdims=True)+1e-9;w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
    S=float(np.abs(P).max());idx=inv.astype(np.uint16 if len(u)<65536 else np.uint32)
    meta['mesh'][nm]=dict(nv=len(u),ni=len(idx),s=S,pos=put(np.round(P[vi]/S*32767).astype(np.int16)),nrm=put(np.c_[np.round(N[vi]*127).astype(np.int8),np.zeros((len(u),1),np.int8)]),uv=put(np.clip(u[:,1:],0,65535).astype(np.uint16)),ji=put(I.astype(np.uint8)),jw=put(np.clip(w8,0,255).astype(np.uint8)),idx=put(idx))
    print(nm,len(u),len(idx)//3)
def motion():
    import os
    if os.path.exists('anim.pkl'):return pickle.load(open('anim.pkl','rb'))
    z=np.load('harakah.npz');D=dict(A={},ID={},RH={})
    for w in('ak','deagle'):D['A'][w]={k.split('/')[1]:z[k] for k in z.files if k.startswith(w+'/') and k.split('/')[1] not in('id','r0','rb0')};i=z[w+'/id'];D['ID'][w]=(Rot.from_quat(i[3:]),i[:3]);D['RH'][w]=(z[w+'/r0'],z[w+'/rb0'])
    return D
D=motion()
def q16(a):return np.round(np.clip(a,-1,1)*32767).astype(np.int16)
for w,a in D['A'].items():
    n=a['n'];g=dict(n=n,fps=30)
    for k in('gun','mag','lh')+(('rh',) if 'rh' in a else ()):g[k]=put(np.asarray(a[k])[:, :3].astype(np.float32));g[k+'q']=put(q16(np.asarray(a[k])[:,3:]))
    g['aux']=put(np.array(a['aux'],np.float32));g['lb']=put(q16(a['lb']))
    if 'rb' in a:g['rb']=put(q16(a['rb']))
    r=D['RH'][w];g['r0']=[round(float(x),5) for x in r[0]];g['rb0']=[[round(float(x),4) for x in b] for b in r[1]]
    I=D['ID'][w];g['idle']=dict(p=[round(float(x),5) for x in I[1]],q=[round(float(x),5) for x in I[0].as_quat()]);meta['anim'][w]=g
open('vm.bin','wb').write(bytes(buf));json.dump(meta,open('vm.json','w'),separators=(',',':'));print(len(buf)//1024,'KB',len(open('vm.json').read())//1024,'KB json')
