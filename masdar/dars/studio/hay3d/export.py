import pickle,os,zipfile,json,sys
exec(open('/home/claude/town/town_map.py').read())
import masks
O='/mnt/user-data/outputs/studio/';R_,sz=masks.make(FACS,HI,O+'masks.png');print('mask sheet',sz,os.path.getsize(O+'masks.png')/1e6)
from PIL import Image;im=Image.open(O+'masks.png');im.resize((1400,int(1400*sz[1]/sz[0]))).convert('RGB').save('/tmp/masks.jpg',quality=80)
G_=sorted({g for g,m in HI})
for nm,gs in(('a',[g for g in G_ if g not in('pr','car')]),('b',['pr','car'])):
    n=save_glb(f'/tmp/town_{nm}.glb',gs);z=zipfile.ZipFile(O+f'town_{nm}.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9);z.write(f'/tmp/town_{nm}.glb',f'town_{nm}.glb');z.close();print(nm,'glb MB',n/1e6,'zip',os.path.getsize(O+f'town_{nm}.zip')/1e6)
pickle.dump(dict(LO=LO,CH=CH,BOARDS=BOARDS,COL=COL,W0=W0,WEED=WEED,fac=[dict(name=f.name,g=f.g,o=f.o.tolist(),u=f.u.tolist(),n=f.n.tolist(),W=f.W,H=f.H,base=f.base,parts=f.parts) for f in FACS]),open('/home/claude/town/town.pkl','wb'));json.dump(sorted({m for g,m in HI}),open('/home/claude/town/mats.json','w'))
