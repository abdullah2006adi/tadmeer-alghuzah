import bpy,bmesh,numpy as np,json,math,sys,time
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt
Q=sys.argv[1] if len(sys.argv)>1 else 'lo';LM=2048 if Q=='hi' else 1024;SPP=48 if Q=='hi' else 24
SUN=np.array([-.479,.742,.469]);SUN/=np.linalg.norm(SUN)
# ---- sky turned so that its sun stands at SUN
sky=np.load('sky8.npy').astype(np.float32);H,W=sky.shape[:2];lum=sky.mean(-1);el=(0.5-(np.arange(H)+.5)/H)*math.pi;dw=(2*math.pi/W)*(math.pi/H)*np.cos(el)[:,None]
m=lum>12;print('sun irradiance in photo',float((lum*dw*m)[:H//2].sum()),'sky',float((np.minimum(lum,12)*dw*np.sin(np.clip(el,0,None))[:,None])[:H//2].sum()))
i=np.unravel_index(np.where(m,lum,0).argmax(),lum.shape);us=(i[1]+.5)/W;ut=math.atan2(SUN[2],SUN[0])/2/math.pi+.5;sky=np.roll(sky,int(round((ut-us)*W)),1);np.save('sky_r.npy',sky.astype(np.float16))
s=sky[:,:,:];s=s.reshape(512,8,1024,8,3).mean((1,3)) if H==4096 else s;l=s.max(-1,keepdims=True);s=s*np.minimum(1,2.2/np.maximum(l,1e-6));sand=np.array([.50,.385,.255])
s[256:]=sand*1.9;np.save('env_small.npy',s.astype(np.float32))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=4;sc.cycles.use_adaptive_sampling=False;sc.render.bake.margin=8;sc.view_settings.view_transform='Raw'
im=bpy.data.images.new('sky',1024,512,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(np.concatenate([s[::-1],np.ones((512,1024,1),np.float32)],-1).astype(np.float32).ravel())
w=bpy.data.worlds.new('w');sc.world=w;nt=w.node_tree;bg=[n for n in nt.nodes if n.type=='BACKGROUND'][0];tx=nt.nodes.new('ShaderNodeTexEnvironment');tx.image=im;nt.links.new(tx.outputs[0],bg.inputs[0])
ld=bpy.data.lights.new('sun','SUN');ld.angle=math.radians(.75);lo=bpy.data.objects.new('sun',ld);sc.collection.objects.link(lo);from mathutils import Vector
lo.rotation_euler=Vector((-SUN[0],SUN[2],-SUN[1])).to_track_quat('-Z','Y').to_euler();ESUN=6.0;SUNC=np.array([1.0,.93,.80])
B=lambda p:np.stack([p[:,0],-p[:,2],p[:,1]],1)
def mesh(name,file):
    d=np.load(file);v=B(d['v']);fl=d['fl'];me=bpy.data.meshes.new(name);st=np.r_[0,np.cumsum(fl)[:-1]];me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());me.loops.add(len(d['f']));me.loops.foreach_set('vertex_index',d['f']);me.polygons.add(len(fl));me.polygons.foreach_set('loop_start',st);me.update(calc_edges=True);me.validate()
    u=me.uv_layers.new(name='uv');u.data.foreach_set('uv',d['uv'].astype(np.float32).ravel());o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return o
near=mesh('near','near.npz');far=mesh('far','far.npz')
for o in(near,far):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0004);bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    lm=o.data.uv_layers.new(name='lm');o.data.uv_layers.active=lm;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');t=time.time();bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=.0016,area_weight=0,margin_method='FRACTION');bpy.ops.object.mode_set(mode='OBJECT');print(o.name,'lm uv',round(time.time()-t,1),'s',len(o.data.vertices),len(o.data.polygons))
# near gets the upper 3/4 of the sheet, far the lower quarter in four strips
u=np.zeros(len(near.data.loops)*2,np.float32);L=near.data.uv_layers['lm'].data;L.foreach_get('uv',u);u=u.reshape(-1,2);u[:,1]=.25+u[:,1]*.75;L.foreach_set('uv',u.ravel())
u=np.zeros(len(far.data.loops)*2,np.float32);L=far.data.uv_layers['lm'].data;L.foreach_get('uv',u);u=u.reshape(-1,2);u[:,1]*=.246;L.foreach_set('uv',u.ravel())
at=bpy.data.images.load('/home/claude/world/atlas_c.png')
def mat(name,img=None,col=None):
    m=bpy.data.materials.new(name);nt=m.node_tree;[nt.nodes.remove(n) for n in list(nt.nodes) if n.type!='OUTPUT_MATERIAL'];out=nt.nodes[0];d=nt.nodes.new('ShaderNodeBsdfDiffuse');nt.links.new(d.outputs[0],out.inputs[0])
    if img:t=nt.nodes.new('ShaderNodeTexImage');t.image=img;uv=nt.nodes.new('ShaderNodeUVMap');uv.uv_map='uv';nt.links.new(uv.outputs[0],t.inputs[0]);nt.links.new(t.outputs[0],d.inputs[0])
    else:d.inputs[0].default_value=(*col,1)
    tgt=nt.nodes.new('ShaderNodeTexImage');tgt.name='bake';nt.nodes.active=tgt;return m
mp=mat('props',at);mg=mat('ground',col=sand)
for o in(near,far):o.data.materials.append(mp)
# ground: baked square 88 m, and a wide plain that only gives bounce light
GX0,GX1,GZ0,GZ1=-44.,44.,-60.,28.
me=bpy.data.meshes.new('ground');me.from_pydata([(GX0,-GZ1,0),(GX1,-GZ1,0),(GX1,-GZ0,0),(GX0,-GZ0,0)],[],[(0,1,2,3)]);uvl=me.uv_layers.new(name='lm');uvl.data.foreach_set('uv',[0,0,1,0,1,1,0,1]);gr=bpy.data.objects.new('ground',me);sc.collection.objects.link(gr);gr.data.materials.append(mg)
me=bpy.data.meshes.new('plain');me.from_pydata([(-400,-400,-.02),(400,-400,-.02),(400,400,-.02),(-400,400,-.02)],[],[(0,1,2,3)]);pl=bpy.data.objects.new('plain',me);sc.collection.objects.link(pl);pl.data.materials.append(mat('plain',col=sand))
def bake(objs,size,typ,flt,spp,env,sun):
    img=bpy.data.images.new('t',size,size,float_buffer=True);img.colorspace_settings.name='Non-Color'
    for m_ in(mp,mg):m_.node_tree.nodes['bake'].image=img
    bg.inputs[1].default_value=env;ld.energy=sun;ld.color=SUNC;sc.cycles.samples=spp;bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True);o.data.uv_layers.active=o.data.uv_layers['lm']
    bpy.context.view_layer.objects.active=objs[0];t=time.time();kw=dict(pass_filter=flt) if typ=='DIFFUSE' else dict(normal_space='OBJECT');bpy.ops.object.bake(type=typ,margin=0 if typ!='NORMAL' else 0,use_clear=True,**kw);a=np.empty(size*size*4,np.float32);img.pixels.foreach_get(a);bpy.data.images.remove(img);print('bake',objs[0].name,typ,flt,round(time.time()-t,1),'s',flush=True);return a.reshape(size,size,4)
def finish(objs,size,out):
    N=bake(objs,size,'NORMAL',None,1,0,0);nr=N[...,:3]*2-1;cov=N[...,:3].sum(-1)>.02
    A=bake(objs,size,'DIFFUSE',{'DIRECT','INDIRECT'},SPP,1,0)[...,:3];C=bake(objs,size,'DIFFUSE',{'INDIRECT'},SPP//2,0,ESUN)[...,:3];D=bake(objs,size,'DIFFUSE',{'DIRECT'},16,0,ESUN)[...,:3]
    sb=np.array([SUN[0],-SUN[2],SUN[1]]);cs=np.clip((nr/np.maximum(np.linalg.norm(nr,axis=-1,keepdims=True),1e-6))@sb,0,1);vis=np.where(cs>.03,D[...,1]/np.maximum(cs,.03)/(ESUN*SUNC[1]/math.pi),1);print('vis p50 p99',np.percentile(vis[cov&(cs>.3)],[50,99]));vis=np.clip(vis/np.percentile(vis[cov&(cs>.3)],90),0,1)
    I=A+C;k=cov.astype(np.float32);w=gaussian_filter(k,1.3)+1e-6
    I=np.stack([gaussian_filter(I[...,c]*k,1.3)/w for c in range(3)],-1);vis=gaussian_filter(vis*k,.55)/(gaussian_filter(k,.55)+1e-6)
    ix=distance_transform_edt(~cov,return_distances=False,return_indices=True);I=np.where(cov[...,None],I,I[ix[0],ix[1]]);vis=np.where(cov,vis,vis[ix[0],ix[1]])
    np.savez(out,I=I.astype(np.float16),vis=vis.astype(np.float16),cov=cov);print(out,'indirect mean',I[cov].mean(0).round(3),'max',np.percentile(I[cov],99.8).round(2),'coverage',cov.mean().round(2),flush=True)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/world/world.blend')
if Q=='none':sys.exit()
finish([near,far],LM,'lm_props.npz');finish([gr],LM,'lm_ground.npz')
