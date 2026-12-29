from retarget import *
from scipy.ndimage import convolve1d
OLD=pickle.load(open('old/anim.pkl','rb'));RT=pickle.load(open('/tmp/rt.pkl','rb'));A={};RH={}
def smooth_(x,k):return convolve1d(x,k,axis=0,mode='nearest')
def quats(ps):
    q=rig.local(ps);return np.array([q[n].as_quat() for n in rig.BONES])
def seqout(r,mirror=False,k=(1,2,1)):
    X=r['x'].copy();H=r['h'];n=len(X);X[:,6:]=np.clip(X[:,6:],LO,HI);k=np.array(k,float);k/=k.sum()
    Rq=[(Rot.from_quat(H[i,3:])*Rot.from_rotvec(X[i,3:6])).as_quat() for i in range(n)];Rq=np.array(Rq)
    for i in range(1,n):
        if Rq[i]@Rq[i-1]<0:Rq[i]*=-1
    if n>3:X[:,6:]=smooth_(X[:,6:],k)
    h=[];b=[]
    for i in range(n):
        bb=quats(pose(X[i]));p=X[i,:3].copy();q=Rq[i]
        if mirror:S=np.diag([-1.,1,1]);p=p*[-1,1,1];q=Rot.from_matrix(S@Rot.from_quat(q).as_matrix()@S).as_quat();bb=bb*np.array([1,-1,-1,1])
        h.append(np.r_[p,q]);b.append(bb)
    h=np.array(h);b=np.array(b)
    for i in range(1,n):
        if h[i,3:]@h[i-1,3:]<0:h[i,3:]*=-1
        s=np.sign((b[i]*b[i-1]).sum(-1));s[s==0]=1;b[i]*=s[:,None]
    return h,b
def build():
    for w in('ak','deagle'):
        a=dict(OLD['A'][w]);a['lh'],a['lb']=seqout(RT[w])
        if w+'_r' in RT:a['rh'],a['rb']=seqout(RT[w+'_r'],True)
        A[w]=a;h,b=seqout(RT[w+'_r0'],True);RH[w]=(h[0],b[0])
    pickle.dump(dict(A=A,ID=OLD['ID'],RH=RH),open('anim.pkl','wb'))
def mul(A,B):return A[0]*B[0],A[0].apply(B[1])+A[1]
def skinq(b,mirror=False):
    if mirror:b=b*np.array([1,-1,-1,1])
    Rm=[None]*NB;P=[None]*NB
    for i in [bi['hand'],bi['fore']]+[bi[f'{g}_0{k}'] for g in FING for k in(1,2,3)]:
        n=rig.BONES[i]
        if n=='hand':Rm[i]=Rot.identity();P[i]=np.zeros(3);continue
        p=rig.par[i];P[i]=P[p]+Rm[p].apply(PV[i]-PV[p]);Rm[i]=Rm[p]*Rot.from_quat(b[i])
    o=np.zeros_like(rig.V)
    for i in range(NB):
        w=rig.Wb[:,i];s=w>1e-4
        if s.any():o[s]+=w[s,None]*(Rm[i].apply(rig.V[s]-PV[i])+P[i])
    return o*(np.array([-1.,1,1]) if mirror else 1)
def sheet(w,frames,out,crop,cols=4,cw=500,al=.62):
    from ov import glb,draw
    from PIL import Image,ImageDraw
    f0=3 if w=='ak' else 8;vid='r' if w=='ak' else 'p';g=glb(w+'.glb');a=A[w];idle=OLD['ID'][w];ims=[]
    for k in frames:
        i=k-f0;d=a['gun'][i];g_=mul((Rot.from_quat(d[3:]),d[:3]),idle);it=[]
        for kk,v in g.items():
            for P,F,_ in v:
                P=P.copy()
                if kk=='mag':m=a['mag'][i];P=Rot.from_quat(m[3:]).apply(P)+m[:3]
                if kk=='slide':P[:,2]+=a['aux'][i]
                it.append((g_[0].apply(P)+g_[1],F,{'body':(150,150,160),'slide':(120,150,190),'mag':(200,170,100)}[kk]))
        h=a['lh'][i];v=Rot.from_quat(h[3:]).apply(skinq(a['lb'][i]))+h[:3];it.append((g_[0].apply(v)+g_[1],rig.F,(230,140,90)))
        rh,rb=(a['rh'][i],a['rb'][i]) if 'rh' in a else RH[w];v=Rot.from_quat(rh[3:]).apply(skinq(rb,True))+rh[:3];it.append((g_[0].apply(v)+g_[1],rig.F[:,::-1],(120,200,140)))
        im=draw(it,.5,f'/home/claude/ref/{vid}/{k:03d}.png',al).crop(crop);im=im.resize((cw,int(cw*im.height/im.width)));ImageDraw.Draw(im).text((4,4),str(k),fill=(255,0,0));ims.append(im)
    r=(len(ims)+cols-1)//cols;S=Image.new('RGB',(cw*cols,ims[0].height*r))
    for q,m in enumerate(ims):S.paste(m,((q%cols)*cw,(q//cols)*ims[0].height))
    S.save(out,quality=86);print(out,S.size)
if __name__=='__main__':
    build()
    if 'ak' in sys.argv:sheet('ak',[3,5,7,9,12,16,18,21,31,33,35,38,41,43,45,47],'/tmp/rk1.jpg',(200,60,960,540));sheet('ak',[49,51,53,55,57,59,61,63,64,65,66,67,68,69,70,72],'/tmp/rk2.jpg',(200,60,960,540))
    if 'de' in sys.argv:sheet('deagle',[8,10,12,16,21,25,27,30,33,35,36,37,39,41,43,45],'/tmp/rd1.jpg',(320,60,960,540));sheet('deagle',[46,47,49,50,51,52,53,54,55,57,59,61,64,67,70,73],'/tmp/rd2.jpg',(320,60,960,540))
