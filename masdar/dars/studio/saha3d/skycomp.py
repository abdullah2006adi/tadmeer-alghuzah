"""photo sky + ridges with haze → one backdrop strip from -2° up to the zenith"""
import numpy as np,math
from PIL import Image
from scipy.ndimage import gaussian_filter1d
W=8192;a=np.load('mount.npy');sky=np.load('sky_r.npy').astype(np.float32);H=sky.shape[0];hh=a.shape[0];r0=int(round((90-12)/180*H));a=np.roll(a,int((.25-.5)*W),1)
hz=sky[int(H*.5)-60:int(H*.5)-22].mean(0);hz=np.minimum(hz,1.1);hz=np.stack([gaussian_filter1d(hz[:,c],220,mode='wrap') for c in range(3)],-1)*np.array([1.0,1.0,1.0])
out=sky[:r0+hh].copy();k=1-np.exp(-a[...,4:]/7200.);c=a[...,:3]/np.maximum(a[...,3:4],1e-3);c=c*(1-k)+hz[None]*1.02*k;s=out[r0:r0+hh]
# a little haze over the lowest sky too, so the photo meets the ridges softly
el=np.linspace(12,-2,hh)[:,None,None];m=np.clip(1-el/3.2,0,1)**1.6*.55;s=s*(1-m)+hz[None]*m
s=c*a[...,3:4]+s*(1-a[...,3:4]);sand=np.array([.90,.69,.47]);kk=.15;gc=sand*(1-kk)+hz*kk;g=np.clip((-el-.02)/.10,0,1);s=s*(1-g)+gc[None]*g;out[r0:r0+hh]=s;np.save('backdrop.npy',out.astype(np.float16));np.save('hz.npy',hz)
print(out.shape,hz.mean(0),gc.mean(0))
if __name__=='__main__':
    v=np.clip(out/1.6,0,1)**(1/2.2);im=Image.fromarray((v*255+.5).astype(np.uint8));im.save('backdrop.png')
    t=out[r0-60:r0+hh];im=Image.fromarray((np.clip(t,0,1)**(1/2.2)*255).astype(np.uint8));q=im.height;S=Image.new('RGB',(2048,4*(q+4)))
    for i in range(4):S.paste(im.crop((i*2048,0,(i+1)*2048,q)),(0,i*(q+4)))
    S.save('/tmp/mt.jpg',quality=85)
