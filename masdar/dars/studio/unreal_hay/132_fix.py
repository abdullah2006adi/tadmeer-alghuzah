import importlib, sys, os, json, time
for m in ("film", "tmat"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tmat import *
t0 = time.time(); MS = G + "/Town/Mesh"; n = 0; bad = set()
for a in EAL.list_assets(MS, recursive=True):
    o = unreal.load_asset(a)
    if not isinstance(o, unreal.StaticMesh): continue
    n += 1; ns = o.get_editor_property("nanite_settings")
    if n in (1, 2, 30, 40): log(a, "nanite", ns.get_editor_property("enabled"), [(str(s.material_slot_name), str(s.material_interface.get_name()) if s.material_interface else None) for s in o.static_materials][:6])
    if ns.get_editor_property("enabled"): ns.set_editor_property("enabled", False); o.set_editor_property("nanite_settings", ns)
    L = o.static_materials; ch = 0
    for i, s_ in enumerate(L):
        k = str(s_.material_slot_name).replace(":", "_")
        if not EAL.does_asset_exist(MT + "/" + k): bad.add(k); continue
        o.set_material(i, unreal.load_asset(MT + "/" + k))
    if n in (1, 2, 30, 40): log("  now", [str(s.material_interface.get_name()) for s in o.static_materials][:6])
    EAL.save_loaded_asset(o, False)
log("meshes", n, "missing", sorted(bad)[:40], len(bad), round(time.time() - t0, 1))
# END
