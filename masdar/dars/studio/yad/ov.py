import numpy as np,json,struct
from PIL import Image,ImageDraw
from scipy.spatial.transform import Rotation as Rot
W,H=1920,1080;f=(H/2)/np.tan(np.radians(46.8)/2)
def glb(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bn=b[28+n:]
    CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']];st=v.get('byteStride',0);o=v.get('byteOffset',0)+a.get('byteOffset',0);sz=np.dtype(t).itemsize*c
        if st and st!=sz: return np.stack([np.frombuffer(bn,t,c,o+k*st) for k in range(a['count'])]).reshape(-1,c)
        return np.frombuffer(bn,t,a['count']*c,o).reshape(-1,c)
    out={}
    def walk(i,M):
        nd=j['nodes'][i];T=np.eye(4)
        if 'matrix' in nd:T=np.array(nd['matrix']).reshape(4,4).T
        else:
            if 'scale' in nd:T=np.diag([*nd['scale'],1])@T
            if 'rotation' in nd:R=np.eye(4);R[:3,:3]=Rot.from_quat(nd['rotation']).as_matrix();T=R@T
            if 'translation' in nd:X=np.eye(4);X[:3,3]=nd['translation'];T=X@T
        M=M@T
        if 'mesh' in nd:
            for pr in j['meshes'][nd['mesh']]['primitives']:
                P=acc(pr['attributes']['POSITION']).astype(float);P=(np.c_[P,np.ones(len(P))]@M.T)[:,:3];I=acc(pr['indices']).reshape(-1,3).astype(int);out.setdefault(nd.get('name',str(i)),[]).append((P,I,acc(pr['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in pr['attributes'] else None))
        for c in nd.get('children',[]):walk(c,M)
    for r in j['scenes'][j.get('scene',0)]['nodes']:walk(r,np.eye(4))
    return out
def px(c):c=np.asarray(c);z=np.minimum(c[...,2],-.02);return np.stack([W/2+f*c[...,0]/-z,H/2-f*c[...,1]/-z],-1)
def draw(items,scale=.5,bg=None,alpha=.75):
    """items: (verts in camera space, faces, rgb). painter's algorithm"""
    w,h=int(W*scale),int(H*scale);im=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(im);T=[]
    L=np.array([-.45,.75,.5]);L/=np.linalg.norm(L)
    for P,F,c in items:
        a,b_,e=P[F[:,0]],P[F[:,1]],P[F[:,2]];n=np.cross(b_-a,e-a);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;m=(a+b_+e)/3
        ok=(np.einsum('ij,ij->i',n,-m)>0)&(np.maximum(np.maximum(a[:,2],b_[:,2]),e[:,2])<-.03);s=.35+.65*np.clip(n@L,0,1);u=px(P)*scale
        T.append((m[ok,2],u[F[ok]],np.clip(np.array(c)[None]*s[ok,None],0,255)))
    z=np.concatenate([t[0] for t in T]);uv=np.concatenate([t[1] for t in T]);col=np.concatenate([t[2] for t in T]).astype(int)
    for k in np.argsort(z):d.polygon([tuple(q) for q in uv[k]],fill=(*col[k],255))
    if bg is None:return im
    B=Image.open(bg).convert('RGB').resize((w,h));a=im.split()[3].point(lambda v:int(v*alpha));B.paste(im.convert('RGB'),(0,0),a);return B
