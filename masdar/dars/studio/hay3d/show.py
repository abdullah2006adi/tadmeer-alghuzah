import sys,glob;sys.path.insert(0,'/home/claude/town')
from exr import read;import numpy as np
from PIL import Image
def aces(c):
    c=c@np.array([[.59719,.35458,.04823],[.07600,.90834,.01566],[.02840,.13383,.83777]]).T;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return np.clip(c@np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]]).T,0,1)
def tm(a,e=.84):return (aces(a[...,:3]*e/.6)**(1/2.2)*255).astype(np.uint8)
if __name__=='__main__':
    d,out,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);F=sorted(glob.glob('/mnt/user-data/uploads/UnrealProjects/StrikeStudio/Studio/out/'+d));I=[]
    for f in F:a=read(f);I.append(np.asarray(Image.fromarray(tm(a)).resize((w,int(w*a.shape[0]/a.shape[1])),Image.LANCZOS)));print(f[-8:],a[...,:3].mean((0,1)).round(3),a.max())
    while len(I)%cols:I.append(np.zeros_like(I[0]))
    Image.fromarray(np.concatenate([np.concatenate(I[i:i+cols],1) for i in range(0,len(I),cols)],0)).save(out,quality=88)
