"""the browser's mesh: positions, picture sheet coordinates, fine-grain coordinates and layer"""
import numpy as np,pickle,json,struct,subprocess,os,math
D=pickle.load(open('/home/claude/town/town.pkl','rb'));Z=np.load('/home/claude/town/lo_uv.npz');XY,SH=Z['XY'],Z['SH'];LO=D['LO'];S=4096
P=np.array([l[1] for l in LO],np.float32);N=np.array([l[2] for l in LO],np.float32);DU=np.array([l[5] for l in LO],np.float32);L=np.array([l[4] for l in LO])
J=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0,1,2])],nodes=[dict(name=f's{i}',mesh=i) for i in range(3)],meshes=[],materials=[dict(name='m')],accessors=[],bufferViews=[],buffers=[]);B=bytearray()
def acc(a,typ,ct,tgt,norm=False):
    while len(B)%4:B.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes,target=tgt));B.extend(a.tobytes());d=dict(bufferView=len(J['bufferViews'])-1,componentType=ct,count=len(a),type=typ)
    if norm:d['normalized']=True
    if typ=='VEC3' and ct==5126:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    J['accessors'].append(d);return len(J['accessors'])-1
for s in(0,1,2):
    m=SH==s;p=P[m].reshape(-1,3);n=N[m].reshape(-1,3);uv=XY[m].reshape(-1,2)/S;uv=np.stack([uv[:,0],1-uv[:,1]],1).astype(np.float32);du=np.clip(DU[m].reshape(-1,2)/64,0,1).astype(np.float32);l=np.repeat(L[m],3).astype(np.uint8);c=np.stack([l,l*0,l*0,l*0+255],1).astype(np.uint8)
    J['meshes'].append(dict(primitives=[dict(attributes=dict(POSITION=acc(p,'VEC3',5126,34962),NORMAL=acc(n,'VEC3',5126,34962),TEXCOORD_0=acc(uv,'VEC2',5126,34962),TEXCOORD_1=acc(du,'VEC2',5126,34962),COLOR_0=acc(c,'VEC4',5121,34962,True)),indices=acc(np.arange(len(p),dtype=np.uint32),'SCALAR',5125,34963),material=0)]));print('sheet',s,'tris',m.sum())
J['buffers']=[dict(byteLength=len(B))];js=json.dumps(J).encode();js+=b' '*(-len(js)%4);B.extend(b'\0'*(-len(B)%4));open('/tmp/lo.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(B))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B))
subprocess.run(['node','/home/claude/t/wopt.mjs','/tmp/lo.glb','/home/claude/town/out/town.glb'],check=True,cwd='/home/claude/t');print('town.glb',os.path.getsize('/home/claude/town/out/town.glb')/1e6)
# collisions: the first game's own list, with the few boxes that moved, and the new things along the walls
O=json.load(open('/home/claude/town/old/cols.json'));C=[]
for c in O['c']:
    c=list(c)
    if c[0]=='c':
        if [round(c[1],2),round(c[2],2)]==[12.2,7.4]:c[2]=6.5
        if [round(c[1],2),round(c[2],2)]==[-12.6,-3.9]:c[1]=-12.45;c[4]=.42;c[5]=1.35
        if c[1]>30 or c[2]>28:continue
    else:
        if abs(c[0]+15.45)<.03 or abs(c[0]+15.35)<.03 or abs(c[0]+14.19)<.03:c[2]+=.42;c[3]+=.42
        if [round(c[0],2),round(c[4],2)]==[7.45,-5.7]:c[:6]=[7.57,8.63,.42,1.47,-5.73,-4.67]
        if [round(c[0],2),round(c[4],2)]==[9.5,-5.92]:c[3]=.86
        if [round(c[0],2),round(c[4],2)]==[-3.4,-5.0]:c[:6]=[-3.4,-2.6,0,.2,-4.9,-3.7]
    C.append([round(x,2) if not isinstance(x,str) else x for x in c])
C+=[[round(x,2) if not isinstance(x,str) else x for x in c] for c in D['COL']]
# small things along the walls: pots, chair, bags, ladder
C+=[['c',x,z,r,y,y+h] for x,z,r,y,h in((-8.5,6.0,.24,0,.55),(12.5,-4.75,.24,0,.55),(-5.55,-4.62,.24,.42,.55),(-8.6,3.95,.2,0,.42),(12.55,-2.15,.2,0,.42),(-4.6,-4.65,.2,.42,.42),(-8.45,11.6,.3,0,.8),(6.35,12.45,.26,0,.5),(8.55,-10.8,.24,.42,.5),(-16.4,-3.1,.26,.42,.5))]+[[7.85,9.05,.42,2.2,-7.3,-6.7,'']];pl=json.load(open('/home/claude/town/plants.json'))
OJ='/home/claude/town/out/town.json';keep={k:v for k,v in(json.load(open(OJ)) if os.path.exists(OJ) else {}).items() if k in('bills','city','ground','near')}
json.dump(dict(keep,col=C,spawn=dict(x=2.2,z=8.2,yaw=.24),center=dict(x=1.5,z=2)),open('/home/claude/town/out/town.json','w'),separators=(',',':'));print('colliders',len(C))
