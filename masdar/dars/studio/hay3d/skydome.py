"""real sky photo (8K) for the game: 4096x... upper half, colour encoded, and the light the weapons see"""
import numpy as np,cv2,math
from PIL import Image;Image.MAX_IMAGE_PIXELS=None
a=np.load('sky4k.npy').astype(np.float32);a=np.nan_to_num(a,posinf=6e4);H,W=a.shape[:2];K=6/4.4
j=np.asarray(Image.open('/mnt/user-data/uploads/UnrealProjects/StrikeStudio/Studio/src/hdri/kloofendal_48d_partly_cloudy_puresky.jpg').convert('RGB'))[:4096//2+140].astype(np.float32)/255;sh=int(np.load('sky_shift.npy')[0])*2;j=np.roll(j,sh,1)
# the jpg gives sharpness, the hdr gives true brightness: detail = jpg / blurred jpg
jl=j**2.2;hd=cv2.resize(a[:H//2+70],(8192,4096//2+140),interpolation=cv2.INTER_CUBIC);s=2.2;r=(jl+.01)/(cv2.GaussianBlur(jl,(0,0),s)+.01);c=hd*np.clip(r,.8,1.25)*K
el=90-(np.arange(c.shape[0])+.5)/4096*180;print('horizon',c[2048-20:2048+4].mean((0,1)),'mean',c[:2048].mean((0,1)))
# towards the horizon: warm haze of a dusty city, below it the same haze
hz=np.array([.92,.86,.76]);t=np.clip((9-el)/9,0,1)**1.7*.72;c=c*(1-t[:,None,None])+hz*t[:,None,None]
R=2.6;e=np.clip(c/R,0,1)**(1/2.2);k=(el>=-2);e=e[k];im=Image.fromarray((e*255+.5).astype(np.uint8));print(im.size,'clipped',(c[k]>R).any(-1).mean().round(4))
full=im.resize((8192,2048),Image.LANCZOS);full.save('out/sky.webp',quality=88,method=6);im.resize((4096,1024),Image.LANCZOS).save('out/sky_s.webp',quality=88,method=6)
import os;print(os.path.getsize('out/sky.webp')/1e6,os.path.getsize('out/sky_s.webp')/1e6);im.resize((1600,400)).save('/tmp/skyg.jpg',quality=88)
