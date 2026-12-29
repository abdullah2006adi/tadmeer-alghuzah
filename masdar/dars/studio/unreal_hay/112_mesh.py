import importlib, sys, os, json, time, zipfile
for m in ("film", "tmat"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tmat import *
t0 = time.time(); IN = os.path.join(ROOT, "in"); MS = G + "/Town/Mesh"
if EAL.does_directory_exist(MS): EAL.delete_directory(MS)
for n in ("town_a", "town_b"):
    zipfile.ZipFile(os.path.join(IN, n + ".zip")).extractall(IN)
    t = unreal.AssetImportTask(); t.filename = os.path.join(IN, n + ".glb"); t.destination_path = MS; t.automated = True; t.replace_existing = True; t.save = False
    AT.import_asset_tasks([t]); log(n, len(t.imported_object_paths), round(time.time() - t0, 1), "s")
bad = set()
for a in EAL.list_assets(MS, recursive=True):
    o = unreal.load_asset(a)
    if isinstance(o, unreal.StaticMesh):
        ns = o.get_editor_property("nanite_settings"); ns.set_editor_property("enabled", False); o.set_editor_property("nanite_settings", ns)
        for i, s in enumerate(o.static_materials):
            k = str(s.material_slot_name).replace(":", "_"); k = str(s.imported_material_slot_name).replace(":", "_") if not EAL.does_asset_exist(MT + "/" + k) else k
            m = unreal.load_asset(MT + "/" + k) if EAL.does_asset_exist(MT + "/" + k) else None
            if m: o.set_material(i, m)
            else: bad.add(k)
        b = o.get_bounding_box(); log(o.get_name(), a, len(o.static_materials), [round(x) for x in (b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z)]); EAL.save_loaded_asset(o, False)
log("missing", bad, round(time.time() - t0, 1), "s")
# END
