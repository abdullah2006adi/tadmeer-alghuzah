import json,os
from PIL import Image
D='/home/claude/qannas/masdar/dars/assets/fx/';M={}
Q={'boomA':(66,3072),'boomB':(70,3072),'column':(74,None),'flames':(72,None),'dust':(70,None),'puff':(74,None)}
for n,(q,w) in Q.items():
    a=Image.open(f'out/{n}.webp').convert('RGBA');m=json.load(open(f'out/{n}.json'));M[n]=m
    def down(im,f):
        s=(int(im.width*f),int(im.height*f));return Image.merge('RGBA',[c.resize(s,Image.LANCZOS) for c in im.split()])
    big=a if not w else down(a,w/a.width);sm=down(a,(2048 if w else a.width/2)/a.width)
    big.save(D+n+'.webp',quality=q,alpha_quality=80,method=6,exact=True);sm.save(D+n+'_s.webp',quality=q,alpha_quality=80,method=6,exact=True)
    print(n,big.size,os.path.getsize(D+n+'.webp')//1024,sm.size,os.path.getsize(D+n+'_s.webp')//1024)
for n in('flash','flash_s'):
    Image.open(f'out/{n}.webp').save(D+n+'.webp',quality=86,method=6)
json.dump(M,open(D+'fx.json','w'),separators=(',',':'));print(sum(os.path.getsize(D+f) for f in os.listdir(D) if '_s' not in f)//1024,sum(os.path.getsize(D+f) for f in os.listdir(D) if '_s' in f)//1024)
