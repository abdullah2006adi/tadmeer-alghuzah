import bpy
bpy.ops.wm.open_mainfile(filepath='world.blend')
for n in('near','far'):
    o=bpy.data.objects[n];o.data.materials.clear();m=bpy.data.materials.new(n);o.data.materials.append(m);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    # nobody walks behind these: drop faces that look straight down onto the ground
    bpy.ops.export_scene.gltf(filepath=f'{n}.glb',use_selection=True,export_yup=True,export_texcoords=True,export_normals=True,export_materials='PLACEHOLDER',export_animations=False,export_skins=False,export_morph=False,export_attributes=False);print(n,[u.name for u in o.data.uv_layers])
