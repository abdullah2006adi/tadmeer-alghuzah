"""places every chart in the picture sheets: 0 and 1 walls and houses, 2 what stands near the player (sharper)"""
import pickle,numpy as np,rectpack,time
D=pickle.load(open('/home/claude/town/town.pkl','rb'));CH=D['CH'];S=4096;PAD=3;t=time.time();used={l[0] for l in D['LO']};NEAR=('pr','cb');out=np.full((len(CH),5),-1.);K=np.zeros(len(CH))
def go(ids,bins,first,k,cap):
    while 1:
        R=[(max(int(np.ceil(CH[i]['w']*min(CH[i]['dens']*k,cap)))+1,3)+2*PAD,max(int(np.ceil(CH[i]['h']*min(CH[i]['dens']*k,cap)))+1,3)+2*PAD,i) for i in ids];fill=sum(w*h for w,h,_ in R)/bins/S/S
        if fill<.97:
            p=rectpack.newPacker(mode=rectpack.PackingMode.Offline,bin_algo=rectpack.PackingBin.BFF,pack_algo=rectpack.SkylineBlWm,sort_algo=rectpack.SORT_SSIDE,rotation=False);[p.add_rect(*r) for r in R];[p.add_bin(S,S) for _ in range(bins)];p.pack();L=p.rect_list();print('k',round(k,3),len(L),'/',len(R),'fill',round(fill,3),round(time.time()-t,1))
            if len(L)==len(R):break
        k*=.975
    for b,x,y,w,h,i in L:out[i]=(b+first,x+PAD,y+PAD,w-2*PAD,h-2*PAD);K[i]=min(CH[i]['dens']*k,cap)/CH[i]['dens']
go([i for i in sorted(used) if CH[i]['group'] not in NEAR],2,0,1.10,170);go([i for i in sorted(used) if CH[i]['group'] in NEAR],1,2,2.4,250)
np.save('/home/claude/town/pack.npy',out);np.save('/home/claude/town/packk.npy',K)
