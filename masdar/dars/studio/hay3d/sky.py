import numpy as np,math,cv2,os
os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
from PIL import Image;Image.MAX_IMAGE_PIXELS=None
D='/mnt/user-data/uploads/UnrealProjects/StrikeStudio/Studio/src/hdri/';n='kloofendal_48d_partly_cloudy_puresky'
a=cv2.imread(D+n+'_4k.hdr',cv2.IMREAD_UNCHANGED)[...,::-1].astype(np.float32);H,W=a.shape[:2];L=a.max(-1);i=np.unravel_index(cv2.GaussianBlur(L,(0,0),3).argmax(),L.shape);el=90-(i[0]+.5)/H*180;print('hdr',a.shape,'max',L.max(),'sun el',el,'az col',i[1]/W)
S=np.array([-.479,.742,.469]);S/=np.linalg.norm(S);print('want el',math.degrees(math.asin(S[1])))
j=Image.open(D+n+'.jpg');print('jpg',j.size)
# game convention: u = atan2(z,x)/2pi + .5
ut=math.atan2(S[2],S[0])/2/math.pi+.5;sh=int(round((ut-(i[1]+.5)/W)*W));a=np.roll(a,sh,1);np.save('sky_shift.npy',np.array([sh]))
elv=(90-(np.arange(H)+.5)/H*180)*math.pi/180;dw=(2*math.pi/W)*(math.pi/H)*np.cos(elv)[:,None];u=(np.arange(W)+.5)/W;az=(u-.5)*2*math.pi;d=np.stack([np.cos(elv)[:,None]*np.cos(az)[None],np.repeat(np.sin(elv)[:,None],W,1),np.cos(elv)[:,None]*np.sin(az)[None]],-1);cs=d@S;ang=np.degrees(np.arccos(np.clip(cs,-1,1)))
m=ang<1.6;print('sun E in photo',(a*dw[...,None])[m].sum(0),'sky E',(a*dw[...,None]*np.clip(d[...,1:2],0,None))[~m&(d[...,1]>0)].sum(0))
np.save('sky4k.npy',a.astype(np.float16));Image.fromarray((np.clip(a[:H//2+60]/ (np.percentile(a[:H//2],97)),0,1)**(1/2.2)*255).astype(np.uint8)).resize((1600,424)).save('/tmp/sky.jpg',quality=88)
# lighting picture for Unreal: sun taken out, ground half neutral, scaled to the game's sun (6)
K=6/4.4;b=a.copy();ring=(ang>1.6)&(ang<3.2);b[ang<=1.6]=np.median(b[ring],0);b=np.minimum(b,40)*K;b[d[...,1]<0]=np.array([.62,.50,.36])*1.1
e=(b*dw[...,None]*np.clip(d[...,1:2],0,None))[d[...,1]>0].sum(0);print('sky E after',e,'rad',e/math.pi);s=cv2.resize(b,(2048,1024),interpolation=cv2.INTER_AREA);cv2.imwrite('/mnt/user-data/outputs/studio/sky_env.hdr',s[...,::-1]);np.save('env2k.npy',s)
