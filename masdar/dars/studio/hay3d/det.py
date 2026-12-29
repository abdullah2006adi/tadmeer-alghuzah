"""fine grain of the real materials above the sharpness of the photos + where the ground is sand, soil or paving"""
import numpy as np,cv2
from PIL import Image
from scipy.ndimage import gaussian_filter as G
D='/mnt/user-data/uploads/UnrealProjects/StrikeStudio/Studio/src/tex/';OUT='/home/claude/town/out/';import os;os.makedirs(OUT,exist_ok=True)
T=[('sandstone_blocks_05',3.0,115,1.0),('yellow_stone_wall',2.0,115,1.0),('rough_plaster_broken',2.2,115,1.0),('rough_plasterbrick_05',1.8,115,1.0),('plastered_wall_03',4.0,115,1.5),('old_planks_02',1/.65,115,1.0),('dirt_floor',1/.48,57,1.0),('gravelly_sand',1/.40,57,1.0),('cobblestone_large_01',4.0,57,1.0)]
N=1024;L=np.array([-.38,.50,.78]);L/=np.linalg.norm(L);S=np.zeros((3*N,3*N),np.float32)
for i,(n,m,ppm,k) in enumerate(T):
    d=(np.asarray(Image.open(D+n+'/d.jpg').convert('RGB').resize((N,N),Image.LANCZOS)).astype(np.float32)/255)**2.2;l=d@np.array([.3,.55,.15],np.float32);q=np.asarray(Image.open(D+n+'/n.jpg').convert('RGB').resize((N,N),Image.LANCZOS)).astype(np.float32)/127.5-1;nx,ny=q[...,0]*k,-q[...,1]*k
    if i>=6:sh=1+.55*(nx*-.4+ny*.35)
    else:sh=np.clip((nx*L[0]+ny*L[1]+np.sqrt(np.clip(1-nx*nx-ny*ny,.05,1))*L[2])/L[2],.2,2)
    a=l*sh;s=N/m/ppm*.55;r=a/np.maximum(G(a,s,mode='wrap'),1e-3)
    if n=='old_planks_02':r=np.clip(r,.75,1.3)
    r=1+(r-1)*1.15;y,x=divmod(i,3);S[y*N:(y+1)*N,x*N:(x+1)*N]=np.clip(r*.5,0,1);print(n,'px/m',round(N/m),'sigma',round(s,2),'contrast',round(float(r.std()),3))
im=Image.fromarray((S*255+.5).astype(np.uint8));im.save(OUT+'det.webp',quality=62,method=6);im.resize((1536,1536),Image.LANCZOS).save(OUT+'det_s.webp',quality=60,method=6);print(os.path.getsize(OUT+'det.webp')/1e6,os.path.getsize(OUT+'det_s.webp')/1e6)
# ground weights: the same sums as the shader in Unreal
O='/mnt/user-data/outputs/studio/';noi=np.asarray(Image.open(O+'noise.png')).astype(np.float32)/255;gm=np.asarray(Image.open(O+'gmask.png')).astype(np.float32)/255;hh=np.asarray(Image.open(D+'cobblestone_large_01/h.jpg').convert('L')).astype(np.float32)/255
W=2048;X0,X1,Z0,Z1=-44,28,-66,18;x=X0+(np.arange(W)+.5)/W*(X1-X0);z=Z0+(np.arange(W)+.5)/W*(Z1-Z0);X,Z=np.meshgrid(x,z)
def sa(t,u,v):
    h,w=t.shape[:2];return cv2.remap(t,((u%1)*w-.5).astype(np.float32),((v%1)*h-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
n1=sa(noi,X*.11,Z*.11);n2=sa(noi,X*.63+.2,Z*.63+.2);n3=sa(noi,X*2.3,Z*2.3);hc=sa(hh,X*.25,Z*.25);sat=lambda a:np.clip(a,0,1);ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(sat((v-a)/(b-a)))
pv=ss(.35,.62,sat((gm[...,0]-.43)*2.2+(n2[...,0]-.5)*1.4+(hc-.45)*1.7));sd=ss(.42,.72,sat(gm[...,1]*1.15+(n1[...,0]-.5)*1.5+(n3[...,2]-.5)*.5-(hc-.5)*.9*pv));c=pv*(1-sd*.92);s=sd*.92
im=Image.fromarray((np.stack([c,s,c*0],-1)*255).astype(np.uint8));im.save(OUT+'gw.webp',quality=70,method=6);im.resize((1024,1024),Image.LANCZOS).save(OUT+'gw_s.webp',quality=66,method=6);print('ground: paving',c.mean().round(2),'sand',s.mean().round(2),os.path.getsize(OUT+'gw.webp')/1e6)
