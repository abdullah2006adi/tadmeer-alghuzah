import bpy,numpy as np,math,sys,json
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt,gaussian_filter
from PIL import Image
import rig
R=1024
bpy.ops.wm.open_mainfile(filepath='/home/claude/vm/glove.blend')
def arrays(o):
    me=o.data;me.calc_loop_triangles();n=len(me.vertices);P=np.zeros(n*3);me.vertices.foreach_get('co',P);P=P.reshape(-1,3)
    N=np.zeros(n*3);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3);T=np.zeros(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',T);T=T.reshape(-1,3)
    L=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',L);U=np.zeros(len(me.loops)*2);me.uv_layers.active.data.foreach_get('uv',U);U=U.reshape(-1,2)
    pi=np.zeros(len(me.loop_triangles),int);me.loop_triangles.foreach_get('polygon_index',pi);part=np.zeros(len(me.polygons),int)
    if 'part' in me.attributes:me.attributes['part'].data.foreach_get('value',part)
    return P,N,T,L,U,part[pi]
def raster(o,R):
    P,N,T,L,U,part=arrays(o);pos=np.zeros((R,R,3));nrm=np.zeros((R,R,3));tan=np.zeros((R,R,3));bit=np.zeros((R,R,3));pid=-np.ones((R,R),int)
    for k,t in enumerate(T):
        uv=U[t]*R;p=P[L[t]];n=N[L[t]];x0,y0=np.floor(uv.min(0)-1).astype(int);x1,y1=np.ceil(uv.max(0)+1).astype(int);x0=max(0,x0);y0=max(0,y0);x1=min(R,x1);y1=min(R,y1)
        if x1<=x0 or y1<=y0:continue
        gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);a,b,c=uv;d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9:continue
        w0=((b[1]-c[1])*(gx-c[0])+(c[0]-b[0])*(gy-c[1]))/d;w1=((c[1]-a[1])*(gx-c[0])+(a[0]-c[0])*(gy-c[1]))/d;w2=1-w0-w1;e=-.02;m=(w0>=e)&(w1>=e)&(w2>=e)
        if not m.any():continue
        W=np.stack([w0[m],w1[m],w2[m]],1);yy=gy[m].astype(int);xx=gx[m].astype(int);pos[yy,xx]=W@p;q=W@n;nrm[yy,xx]=q/np.linalg.norm(q,axis=1,keepdims=True)
        e1=p[1]-p[0];e2=p[2]-p[0];u1=(uv[1]-uv[0])/R;u2=(uv[2]-uv[0])/R;D=u1[0]*u2[1]-u1[1]*u2[0]
        if abs(D)<1e-14:continue
        tt=(e1*u2[1]-e2*u1[1])/D;bb=(e2*u1[0]-e1*u2[0])/D;tan[yy,xx]=tt/np.linalg.norm(tt);bit[yy,xx]=bb/np.linalg.norm(bb);pid[yy,xx]=part[k]
    return pos,nrm,tan,bit,pid
def noise(p,s,seed,nw=18):
    rng=np.random.default_rng(seed);k=rng.normal(0,1,(nw,3));k/=np.linalg.norm(k,axis=1,keepdims=True);k*=rng.uniform(.6,1.5,(nw,1));ph=rng.uniform(0,6.28,nw);out=np.zeros(len(p))
    for i in range(nw):out+=np.sin(p@k[i]*6.2832/s+ph[i])
    return out/math.sqrt(nw)*1.1
def seg(p,a,b):
    d=b-a;L=np.linalg.norm(d);u=np.clip((p-a)@d/L/L,0,1);q=a+u[:,None]*d;return np.linalg.norm(p-q,axis=1),u*L
J={b:rig.piv[rig.bi[b]] for b in rig.BONES};TIP=rig.TIP
def glove_h(p,n,pid,cells):
    """height in metres, plus masks"""
    h=np.zeros(len(p));lea=pid<3
    d,_=cells.query(p,k=2);g=np.clip((d[:,1]-d[:,0])/.0011,0,1);h+=np.where(lea,.00007*g**.6,0)
    h+=np.where(lea,.00005*noise(p,.0045,1)+.00012*noise(p,.013,2),0)
    wear=np.zeros(len(p));thr=np.zeros(len(p));gro=np.zeros(len(p))
    hand=(pid==0)
    # creases over the joints
    for f in rig.FING:
        for k in(1,2,3):
            j=J[f'{f}_0{k}'];e=J[f'{f}_0{k+1}'] if k<3 else TIP[f];ax=(e-j)/np.linalg.norm(e-j);v=p-j;s=v@ax+.0012*noise(p,.012,5+k);r=np.linalg.norm(v,axis=1);w=np.exp(-(r/(.0135 if k>1 else .016))**2)
            h+=np.where(hand,w*(.00022 if k>1 else .00016)*np.sin(s*6.2832/.0040)*np.clip(.4+noise(p,.02,9),0,1.4),0)
    # pin-tucked seams with chain stitching on the back
    bk=hand&(n[:,2]>.15)
    for a,b in(((.016,.074),(.007,.022)),((-.009,.073),(-.006,.020)),((-.033,.064),(-.019,.018))):
        u=np.array(b)-np.array(a);L=np.linalg.norm(u);u/=L;q=p[:,:2]-np.array(a);s=q@u;t=q@np.array([-u[1],u[0]])+.0006*np.sin(s*300);inn=(s>0)&(s<L)&bk
        h+=np.where(inn,.00055*np.exp(-(t/.0011)**2)-.00018*np.exp(-((np.abs(t)-.0026)/.0009)**2),0)
        ph=(s/.0050)%1;x=np.abs(t)/.0024;cr=np.minimum(np.abs(ph-.5-.30*t/.0024),np.abs(ph-.5+.30*t/.0024))*.0050;th=inn&(x<1)&(cr<.00042);chain=inn&(np.abs(t)<.00045);thr=np.maximum(thr,np.where(th,1,np.where(chain,.75,0)));h+=np.where(th|chain,.00022,0)
    # thumb seam: a ring round its base
    d1=J['thumb_02']-J['thumb_01'];d1/=np.linalg.norm(d1);c=J['thumb_01']+d1*.026;v=p-c;s=v@d1+.0022*np.sin(v[:,1]*90);m=hand&(np.linalg.norm(v,axis=1)<.040)
    G=np.where(m,np.exp(-(s/.00055)**2),0);h+=-.00045*G+np.where(m,.00016*np.exp(-((np.abs(s)-.0016)/.0009)**2),0);gro=np.maximum(gro,G)
    # seams along the sides of the fingers
    for f in rig.FING[1:]:
        a,b=J[f+'_01'],TIP[f];dd,al=seg(p,a+(b-a)*.12,b);ax=(b-a)/np.linalg.norm(b-a);v=p-a;v=v-np.outer(v@ax,ax);sd=np.cross(ax,[0,0,1.]);sd/=np.linalg.norm(sd);up=np.cross(sd,ax);an=np.degrees(np.arctan2(v@sd,v@up));rr=np.linalg.norm(v,axis=1);m=hand&(dd<.0145)&(al>.004)
        for a0 in(62,-62):s=np.radians(an-a0)*rr;G=np.where(m,np.exp(-(s/.0005)**2),0);h+=-.00032*G;gro=np.maximum(gro,G*.8)
    # stitched edges: cuff and strap
    def dash(m,off,s,l=.0034,g=.0012,wd=.00034):
        ph=(s%(l+g));t=m&(np.abs(off)<wd)&(ph<l);return t
    ang=np.arctan2(p[:,2],p[:,0])*.036
    for yy in(-.0425,-.0305):t=dash(hand,p[:,1]-yy,ang);thr=np.maximum(thr,t*.9);h+=np.where(t,.0002,0)-np.where(hand,.00022*np.exp(-((p[:,1]-yy)/.0009)**2),0)
    for k,wd in((1,.0215),(2,.0195)):
        for sg in(1,-1):off=p[:,1]-(-.012+sg*(wd/2-.0021));t=dash(pid==k,off,ang);thr=np.maximum(thr,t*.95);h+=np.where(t,.0002,0)-np.where(pid==k,.0002*np.exp(-(off/.0008)**2),0)
    # crease where the cuff meets the hand
    h+=np.where(hand,-.0003*np.exp(-((p[:,1]+.001+.0015*noise(p,.03,30))/.0016)**2),0)
    return h,thr,gro
def skin_h(p,n,pid,cells):
    d,_=cells.query(p,k=2);g=np.clip((d[:,1]-d[:,0])/.0007,0,1);return .000028*g+.00005*noise(p,.006,41)+.00012*noise(p,.03,42),np.zeros(len(p)),np.zeros(len(p))
def bake_ao(o,R):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=40;w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w');s.world=w;w.light_settings.distance=.03
    im=bpy.data.images.new('ao'+o.name,R//2,R//2,float_buffer=True);m=bpy.data.materials.new('m'+o.name);m.use_nodes=True;nd=m.node_tree.nodes.new('ShaderNodeTexImage');nd.image=im;m.node_tree.nodes.active=nd;o.data.materials.clear();o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO',margin=6)
    a=np.array(im.pixels[:]).reshape(R//2,R//2,4)[...,0];return np.asarray(Image.fromarray(np.clip(a,0,1).astype(np.float32)).resize((R,R),Image.BILINEAR))
def pad(img,mask):
    i=distance_transform_edt(~mask,return_distances=False,return_indices=True);return img[i[0],i[1]]
def srgb(l):l=np.clip(l,0,1);return np.where(l<=.0031308,l*12.92,1.055*l**(1/2.4)-.055)
def run(name,o,hf,cell,R,skin):
    pos,nrm,tan,bit,pid=raster(o,R);m=pid>=0;p=pos[m];n=nrm[m];t=tan[m];b=bit[m];k=pid[m];rng=np.random.default_rng(0)
    q=p[rng.choice(len(p),min(len(p),int(len(p)*cell)),replace=False)]+rng.normal(0,.0001,(min(len(p),int(len(p)*cell)),3));cells=cKDTree(q)
    e=.00022;h,thr,gro=hf(p,n,k,cells);dx=(hf(p+t*e,n,k,cells)[0]-hf(p-t*e,n,k,cells)[0])/(2*e);dy=(hf(p+b*e,n,k,cells)[0]-hf(p-b*e,n,k,cells)[0])/(2*e)
    lim=1.1;nx=-np.clip(dx,-lim,lim);ny=-np.clip(dy,-lim,lim);l=np.sqrt(nx*nx+ny*ny+1);NM=np.stack([nx/l,ny/l,1/l],1)*.5+.5
    ao=bake_ao(o,R)[::1][m]
    if skin:
        base=np.array([.50,.285,.185]);red=np.array([.56,.25,.17]);v=noise(p,.035,50);c=base[None]*(1+.07*noise(p,.012,51)[:,None]+.05*v[:,None]);c=c+(red-base)[None]*np.clip(.25+.35*noise(p,.05,52),0,1)[:,None]
        fr=noise(p,.0035,53)>2.35;c=np.where(fr[:,None],c*.72,c);ro=.52+.06*noise(p,.02,54);me=np.zeros(len(p));c*=(.55+.45*ao)[:,None]
    else:
        leather=np.array([.052,.0485,.0425]);c=leather[None]*(1+.16*noise(p,.03,60)+.10*noise(p,.008,61))[:,None]
        hh=h-gaussian_like(p,h);worn=np.clip((hh-.00012)/.0004,0,1)*np.clip(.55+.5*noise(p,.025,62),0,1);c+=np.array([.075,.068,.056])[None]*worn[:,None]
        c=c*(1-.55*gro)[:,None];c=np.where((thr>0)[:,None],np.array([.17,.155,.125])[None]*(.6+.5*thr)[:,None],c);dust=np.clip(noise(p,.018,63)-.6,0,1)*.035;c+=dust[:,None]*np.array([1,.86,.62])
        ro=np.clip(.60+.07*noise(p,.01,64)-.10*worn+.08*gro,.3,.95);me=np.zeros(len(p));mt=k>=3;c=np.where(mt[:,None],np.array([.16,.155,.15])[None],c);me=np.where(mt,1.,0);ro=np.where(mt,.34,ro);c*=(.35+.65*ao)[:,None]
    def out(x,ch):
        im=np.zeros((R,R,ch));im[m]=x;return pad(im,m)
    C=(srgb(out(c,3))*255+.5).astype(np.uint8);Nn=(out(NM,3)*255+.5).astype(np.uint8);O=(np.clip(out(np.stack([ao,ro,me],1),3),0,1)*255+.5).astype(np.uint8)
    for a,x,qv in(('c',C,86),('n',Nn,88),('o',O,82)):Image.fromarray(x[::-1]).save(f'tex_{name}_{a}.webp',quality=qv,method=6)
    Image.fromarray(np.concatenate([C[::-1],Nn[::-1],O[::-1]],1)).resize((1536,512)).save(f'/tmp/tex_{name}.jpg');print(name,m.mean().round(2))
def gaussian_like(p,h):
    t=cKDTree(p[::7]);d,i=t.query(p,k=12);return h[::7][i].mean(1)
run('glove',bpy.data.objects['glove'],glove_h,.030,R,False)
run('arm',bpy.data.objects['arm'],skin_h,.06,512,True)
