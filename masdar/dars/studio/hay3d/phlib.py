import json,numpy as np,os,functools
D='/mnt/user-data/uploads/UnrealProjects/StrikeStudio/Studio/src/mod/'
CT={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
@functools.lru_cache(None)
def load(m):
    J=json.load(open(f'{D}{m}/{m}.gltf'));B=open(f'{D}{m}/{m}.bin','rb').read()
    def acc(i):
        a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride')
        if st and st!=n*t().nbytes:return np.array([np.frombuffer(B,t,n,o+k*st) for k in range(a['count'])])
        return np.frombuffer(B,t,a['count']*n,o).reshape(-1,n)
    def mat(n):
        if 'matrix' in n:return np.array(n['matrix'],float).reshape(4,4).T
        x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);M=np.eye(4);M[:3,:3]=R*np.array(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
    out=[];mats=J.get('materials',[])
    def tx(i):return J['images'][J['textures'][i]['source']]['uri'].split('/')[-1]
    MI={}
    for q in mats:
        p=q.get('pbrMetallicRoughness',{});MI[q['name']]=dict(d=tx(p['baseColorTexture']['index']) if 'baseColorTexture' in p else None,a=tx(p['metallicRoughnessTexture']['index']) if 'metallicRoughnessTexture' in p else None,n=tx(q['normalTexture']['index']) if 'normalTexture' in q else None,alpha=q.get('alphaMode'))
    def walk(i,M):
        n=J['nodes'][i];M=M@mat(n)
        if 'mesh' in n:
            pr=[]
            for p in J['meshes'][n['mesh']]['primitives']:
                a=p['attributes'];P=acc(a['POSITION'])@M[:3,:3].T+M[:3,3];N=acc(a['NORMAL'])@np.linalg.inv(M[:3,:3]);N=N/(np.linalg.norm(N,axis=1)[:,None]+1e-9);pr.append(dict(P=P.astype(float),N=N,uv=acc(a['TEXCOORD_0']).astype(float),T=acc(p['indices']).reshape(-1,3).astype(int),mat=mats[p['material']]['name'] if 'material' in p else ''))
            out.append((n.get('name',''),pr))
        for c in n.get('children',[]):walk(c,M)
    for r in J['scenes'][0]['nodes']:walk(r,np.eye(4))
    return out,MI
if __name__=='__main__':
    for m in sorted(os.listdir(D)):
        if not os.path.exists(f'{D}{m}/{m}.gltf'):continue
        o,MI=load(m);print('##',m,len(o),'nodes;',{k:(v['d'],v['alpha']) for k,v in MI.items()} if len(MI)>1 else '')
        for n,pr in o[:14]:
            P=np.concatenate([p['P'] for p in pr]);print('  ',n,'tris',sum(len(p['T']) for p in pr),'min',P.min(0).round(2).tolist(),'max',P.max(0).round(2).tolist())
