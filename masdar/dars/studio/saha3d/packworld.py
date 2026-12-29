import numpy as np,os,json,sys
from PIL import Image
A='/home/claude/qannas/masdar/dars/assets/w/'
def sv(im,n,q,sz=None,small=None,**k):
    if sz:im=im.resize(sz,Image.LANCZOS)
    im.save(A+n+'.webp',quality=q,method=6,**k)
    if small:im.resize(small,Image.LANCZOS).save(A+n+'_s.webp',quality=q,method=6,**k)
what=sys.argv[1:] or ['sky','atlas','ground','lm']
if 'sky' in what:im=Image.open('backdrop.png');sv(im,'sky',86,None,(4096,im.height//2))
if 'atlas' in what:
    sv(Image.open('atlas_c.png'),'props_c',76,None,(2048,2048));sv(Image.open('atlas_n.png'),'props_n',74,(2048,2048),(1024,1024))
if 'ground' in what:
    sv(Image.open('macro_c.png'),'macro_c',84,None,(1024,1024));sv(Image.open('macro_m.png'),'macro_m',80,(1024,1024),(512,512))
    for n in('g_sand','g_grav','g_asph'):
        for c in 'cn':sv(Image.open(f'{n}_{c}.webp').convert('RGB'),f'{n}_{c}',72 if c=='c' else 78,None,(512,512))
if 'lm' in what:
    for n in('props','ground'):
        d=np.load(f'lm_{n}.npz');I=np.clip(d['I'].astype(np.float32)/.8,0,1)**(1/2.2);v=np.clip(d['vis'].astype(np.float32),0,1);a=(np.concatenate([I,v[...,None]],-1)[::-1]*255+.5).astype(np.uint8);im=Image.fromarray(a,'RGBA');sz=(2048,2048) if a.shape[0]>=2048 else None
        im.save(A+f'lm_{n}.webp',quality=88,alpha_quality=88,method=6,exact=True);im.resize((1024,1024),Image.LANCZOS).save(A+f'lm_{n}_s.webp',quality=86,alpha_quality=86,method=6,exact=True)
json.dump(json.load(open('col.json')),open(A+'col.json','w'),separators=(',',':'))
print({f:os.path.getsize(A+f)//1024 for f in sorted(os.listdir(A))})
