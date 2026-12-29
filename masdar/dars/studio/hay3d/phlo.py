"""low triangle versions of the ready models (Blender decimate, original UVs kept)"""
import bpy,bmesh,numpy as np,sys
from phlib import load
W={'large_castle_door':0,'covered_car':(None,2600),'exterior_aircon_unit':(['exterior_aircon_unit'],700),'exterior_aircon_unit#r':(['exterior_aircon_unit_rusted'],700),'concrete_road_barrier':(None,420),'concrete_road_barrier_02':(None,420),'barrel_03':(None,420),'Barrel_01':(None,420),'Barrel_02':(None,420),'utility_box_02':(None,300),'industrial_wall_sconce':(None,500),'metal_trash_can':(['metal_trash_can','metal_trash_can_lid','metal_trash_can_handle_left','metal_trash_can_handle_right'],700),'metal_trash_can#r':(['metal_trash_can_rust','metal_trash_can_rust_lid'],600),'trashbag':(None,420),'old_tyre':(None,420),'plastic_crate_02':(None,900),'plastic_crate_03':(None,900),'cardboard_box_01':(None,260),'plastic_monobloc_chair_01':(None,800),'wooden_ladder':(None,500),'planter_pot_clay':(None,260),'potted_plant_01':(['potted_plant_01_pot'],220),'potted_plant_02':(['potted_plant_02_pot','potted_plant_02_leaves'],1400),'wicker_basket_01':(None,400),'painted_wooden_bench':(None,400),'small_lpg_tank':(None,600),'wooden_stool_01':(None,500),'small_wooden_table_01':(None,400),'brass_pot_01':(None,400),'ceramic_vase_01':(None,400),'power_box_01':(['power_box_01_box'],300)}
out={}
for k,v in W.items():
    if not v:continue
    nodes,tgt=v;o,MI=load(k.split('#')[0]);V=[];F=[];U=[];n=0;tile=[]
    mats=[]
    for name,pr in o:
        if nodes and name not in nodes:continue
        for p in pr:
            if p['mat'] not in mats:mats.append(p['mat'])
            mi=mats.index(p['mat']);V.append(p['P']);F+=[tuple(t+n) for t in p['T']];u=p['uv'].copy();u=u-np.floor(u.min(0)) if (u.min()<-.01 or u.max()>1.01) else u;U.append(np.stack([u[:,0]+mi*1.0,u[:,1]],1));n+=len(p['P'])
    V=np.concatenate(V);U=np.concatenate(U);me=bpy.data.meshes.new(k);me.from_pydata([(a,-c,b) for a,b,c in V],[],F);ul=me.uv_layers.new(name='u');li=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',li);ul.data.foreach_set('uv',U[li].astype(np.float32).ravel())
    ob=bpy.data.objects.new(k,me);bpy.context.scene.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005);bm.to_mesh(me);bm.free()
    nt=sum(len(p.vertices)-2 for p in me.polygons)
    if nt>tgt:
        md=ob.modifiers.new('d','DECIMATE');md.ratio=tgt/nt;md.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
    me=ob.data;bpy.ops.object.shade_smooth_by_angle(angle=.9) if hasattr(bpy.ops.object,'shade_smooth_by_angle') else None
    me.calc_loop_triangles();T=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',T);co=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);li=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',li);uv=np.empty(len(me.loops)*2);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);nn=np.empty(len(me.loops)*3)
    try:me.corner_normals.foreach_get('vector',nn)
    except Exception:me.loops.foreach_get('normal',nn)
    nn=nn.reshape(-1,3);g=lambda a:np.stack([a[...,0],a[...,2],-a[...,1]],-1)
    out[k+'|P']=g(co[li[T]]).reshape(-1,3,3);out[k+'|N']=g(nn[T]).reshape(-1,3,3);out[k+'|U']=uv[T].reshape(-1,3,2);out[k+'|m']=np.array([len(mats)]);print(k,nt,'->',len(T)//3,'uv',uv.min(0).round(2),uv.max(0).round(2),'mats',len(mats),flush=True);bpy.data.objects.remove(ob)
np.savez_compressed('phlo.npz',**out)
