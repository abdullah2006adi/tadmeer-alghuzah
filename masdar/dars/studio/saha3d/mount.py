"""far backdrop: desert ridges rendered as a 360° strip and laid under the photo sky"""
import bpy,numpy as np,math,time
from PIL import Image
from mathutils import Vector
exec(open('tex.py').read().split("S=4096;ALB")[0].split("rng=np.random.default_rng(3)")[0]);rng=np.random.default_rng(3)
src=open('tex.py').read();exec(src[src.index("def fn("):src.index("def nrm(")])
from scipy.ndimage import map_coordinates
N=2048;KM=11000.
wx,wz=fn(N,N,4.4,3,60,seed=15)*14,fn(N,N,4.4,3,60,seed=16)*14;gy,gx=np.mgrid[0:N,0:N];W_=lambda a:map_coordinates(a,[(gy+wz)%N,(gx+wx)%N],order=1,mode='wrap')
r1=W_(1-np.abs(fn(N,N,4.3,4,500,seed=5)/1.9));r2=W_(1-np.abs(fn(N,N,4.0,16,700,seed=6)/1.9));r3=W_(1-np.abs(fn(N,N,3.8,50,900,seed=26)/1.9));big=fn(N,N,4.2,1,10,seed=7);fine=fn(N,N,3.6,60,1000,seed=8)
q1,q2,q3=[np.clip(k,0,1) for k in(r1,r2,r3)];from scipy.ndimage import gaussian_filter
Hm=gaussian_filter(q1,7,mode='wrap')**1.5*.66+gaussian_filter(q1**1.2*q2**1.6,3.5,mode='wrap')*.22+gaussian_filter(q1*q2*q3**1.6,1.3,mode='wrap')*.10+fine*.003
def H(x,z):
    s=lambda a:map_coordinates(a,[(z/KM*N)%N,(x/KM*N)%N],order=1,mode='wrap');r=np.hypot(x,z);th=np.degrees(np.arctan2(x,-z));north=.55+.45*np.cos(np.radians(th-12));wavy=.62+.38*np.sin(np.radians(th*3+40))*np.sin(np.radians(th*1+10));env=np.clip((r-1300)/900,0,1);env=env*env*(3-2*env);far=np.clip((r-3000)/1500,0,1)
    base=np.clip(s(Hm)-.34+.10*s(big),0,None);base=base**1.12;return base*env*(300*north*wavy+80)+base*far*300*(.4+.6*north)+6*np.clip(s(fine)*.4+s(big),0,None)*np.clip((r-500)/500,0,1)
na,nr=4096,190;a=np.arange(na)/na*2*np.pi;r=np.geomspace(500,6200,nr);X=np.sin(a)[None]*r[:,None];Z=-np.cos(a)[None]*r[:,None];Y=H(X.ravel(),Z.ravel()).reshape(X.shape)
v=np.stack([X.ravel(),-Z.ravel(),Y.ravel()],1);i,j=np.meshgrid(np.arange(nr-1),np.arange(na),indexing='ij');k=(j+1)%na;f=np.stack([i*na+j,i*na+k,(i+1)*na+k,(i+1)*na+j],-1).reshape(-1,4)
bpy.ops.wm.open_mainfile(filepath='world.blend');sc=bpy.context.scene
for o in list(bpy.data.objects):
    if o.type=='MESH':bpy.data.objects.remove(o)
me=bpy.data.meshes.new('m');me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(len(f))*4);me.update(calc_edges=True);o=bpy.data.objects.new('m',me);sc.collection.objects.link(o)
me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
HZ=(.60,.63,.70);m=bpy.data.materials.new('rock');t=m.node_tree;nd=t.nodes;lk=t.links;[nd.remove(n) for n in list(nd) if n.type!='OUTPUT_MATERIAL'];out=[n for n in nd if n.type=='OUTPUT_MATERIAL'][0]
def N_(ty,**k):
    n=nd.new(ty)
    for a_,b_ in k.items():setattr(n,a_,b_)
    return n
geo=N_('ShaderNodeNewGeometry');sep=N_('ShaderNodeSeparateXYZ');lk.new(geo.outputs['Normal'],sep.inputs[0]);ps=N_('ShaderNodeSeparateXYZ');lk.new(geo.outputs['Position'],ps.inputs[0])
nz=N_('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=.006;nz.inputs['Detail'].default_value=9;lk.new(geo.outputs['Position'],nz.inputs['Vector'])
st=N_('ShaderNodeMath',operation='MULTIPLY_ADD');lk.new(ps.outputs[2],st.inputs[0]);st.inputs[1].default_value=.021;lk.new(nz.outputs[0],st.inputs[2]);wv=N_('ShaderNodeMath',operation='SINE');ml=N_('ShaderNodeMath',operation='MULTIPLY');ml.inputs[1].default_value=6.0;lk.new(st.outputs[0],ml.inputs[0]);lk.new(ml.outputs[0],wv.inputs[0])
rk=N_('ShaderNodeMixRGB');rk.inputs[1].default_value=(.235,.155,.103,1);rk.inputs[2].default_value=(.31,.212,.138,1);mr=N_('ShaderNodeMapRange');mr.inputs[1].default_value=-1;mr.inputs[2].default_value=1;lk.new(wv.outputs[0],mr.inputs[0]);lk.new(mr.outputs[0],rk.inputs[0])
sl=N_('ShaderNodeMapRange');sl.inputs[1].default_value=.86;sl.inputs[2].default_value=.965;lk.new(sep.outputs[2],sl.inputs[0]);mx=N_('ShaderNodeMixRGB');lk.new(sl.outputs[0],mx.inputs[0]);lk.new(rk.outputs[0],mx.inputs[1]);mx.inputs[2].default_value=(.46,.345,.225,1)
bp=N_('ShaderNodeBump');bp.inputs['Strength'].default_value=1.0;bp.inputs['Distance'].default_value=16;n2=N_('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=.03;n2.inputs['Detail'].default_value=12;n2.inputs['Roughness'].default_value=.62;lk.new(geo.outputs['Position'],n2.inputs['Vector']);lk.new(n2.outputs[0],bp.inputs['Height'])
df=N_('ShaderNodeBsdfDiffuse');lk.new(mx.outputs[0],df.inputs[0]);lk.new(bp.outputs[0],df.inputs['Normal']);em=N_('ShaderNodeEmission');em.inputs[0].default_value=(*HZ,1);lp=N_('ShaderNodeLightPath');q=N_('ShaderNodeMath',operation='DIVIDE');lk.new(lp.outputs['Ray Length'],q.inputs[0]);q.inputs[1].default_value=-6200.;ex=N_('ShaderNodeMath',operation='EXPONENT');lk.new(q.outputs[0],ex.inputs[0]);ms=N_('ShaderNodeMixShader');lk.new(ex.outputs[0],ms.inputs[0]);lk.new(em.outputs[0],ms.inputs[1]);lk.new(df.outputs[0],ms.inputs[2]);lk.new(df.outputs[0],out.inputs[0]);me.materials.append(m)
s=np.load('env_small.npy');im=bpy.data.images.new('sky2',1024,512,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(np.concatenate([s[::-1],np.ones((512,1024,1),np.float32)],-1).astype(np.float32).ravel());[n for n in sc.world.node_tree.nodes if n.type=='TEX_ENVIRONMENT'][0].image=im;[n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND'][0].inputs[1].default_value=1
l=bpy.data.objects['sun'].data;l.energy=6;l.color=(1,.93,.8);c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;c.type='PANO';c.panorama_type='EQUIRECTANGULAR';c.latitude_min=math.radians(-2);c.latitude_max=math.radians(12);c.clip_end=20000;co.location=(0,0,1.62);co.rotation_euler=(math.pi/2,0,0)
W=8192;hh=round(W*14/360);sc.render.resolution_x=W;sc.render.resolution_y=hh;sc.cycles.samples=40;sc.cycles.use_denoising=True;sc.render.film_transparent=True;sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_depth='32';sc.render.image_settings.color_mode='RGBA';sc.render.filepath='/home/claude/world/mount.exr';t0=time.time();bpy.ops.render.render(write_still=True);print('render',round(time.time()-t0),'s')
def rd(f):
    im=bpy.data.images.load(f);a=np.empty(W*hh*4,np.float32);im.pixels.foreach_get(a);return a.reshape(hh,W,4)[::-1].copy()
a=rd('/home/claude/world/mount.exr');dv=N_('ShaderNodeMath',operation='DIVIDE');lk.new(lp.outputs['Ray Length'],dv.inputs[0]);dv.inputs[1].default_value=10000.;em.inputs[0].default_value=(1,1,1,1);lk.new(dv.outputs[0],em.inputs[1]);lk.new(em.outputs[0],out.inputs[0]);sc.cycles.samples=6;sc.cycles.use_denoising=False;sc.render.filepath='/home/claude/world/mountz.exr';bpy.ops.render.render(write_still=True);z=rd('/home/claude/world/mountz.exr');a=np.concatenate([a,(z[...,:1]/np.maximum(z[...,3:],1e-3))*10000],-1);np.save('mount.npy',a);print(a[...,3].mean(),np.percentile(a[...,4][a[...,3]>.9],[1,50,99]))
