import importlib, sys, os, json, time, zipfile
for m in ("film", "tmat", "tcfg"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tmat import *
import tcfg
t0 = time.time(); IN = os.path.join(ROOT, "in"); F1, F3 = CM.CMOT_FLOAT1, CM.CMOT_FLOAT3; s = "sandstone_blocks_05"; c = "cobblestone_large_01"
# refreshed dirt sheet, wall and ground recipes
t = unreal.AssetImportTask(); t.filename = os.path.join(IN, "masks.png"); t.destination_path = TX; t.destination_name = "masks"; t.automated = True; t.replace_existing = True; t.save = True; AT.import_asset_tasks([t]); import_textures([(os.path.join(IN, "masks.png"), "masks", False)])
master("M_Wall", WALL, dict(Ad=s + "_d", An=s + "_n", Aa=s + "_a", Bd="yellow_stone_wall_d", Bn="yellow_stone_wall_n", Ba="yellow_stone_wall_a", Msk="masks", Noi="noise"), dict(SA=.33, SB=.5, AM=0, AC=1, BC=1, NA=1, NB=1, DB=0, GK=1), dict(TA=(.5, .4, .3), TB=(.4, .3, .2), PT=(0, 0, 0), PC=(0, 0, 0)), [("ONrm", F3), ("ORgh", F1)], uv1=True)
master("M_Ground", GROUND, dict(Msk="gmask", Noi="noise", Dd="dirt_floor_d", Dn="dirt_floor_n", Sd="gravelly_sand_d", Sn="gravelly_sand_n", Cd=c + "_d", Cn=c + "_n", Ca=c + "_a", Ch=c + "_h"), {}, {}, [("ONrm", F3), ("ORgh", F1)])
for k, (t_, a, v) in tcfg.WALLS.items(): inst(k, "M_Wall", t_, a, v)
for k in ("pave", "wood_crate", "wood_dark"): t_, a, v = tcfg.PROPS[k]; inst(k, "M_Prop", t_, a, v)
for k, v in tcfg.CLOTHS.items(): inst(k, "M_Cloth", None, dict(ST=v[3], DU=v[4]), dict(T=v[:3]))
inst("ground", "M_Ground"); inst("ph_covered_car_covered_car", "M_Prop", None, dict(DU=.55)); log("mats", round(time.time() - t0, 1))
MS = G + "/Town/Mesh"
def opt():
    try:
        p = unreal.InterchangeGenericAssetsPipeline(); p.mesh_pipeline.set_editor_property("build_nanite", False)
        try: p.material_pipeline.set_editor_property("import_materials", False)
        except Exception as e: log("mat opt", repr(e))
        o = unreal.InterchangePipelineStackOverride(); o.add_pipeline(p); return o
    except Exception as e: log("opt", repr(e)); return None
if EAL.does_directory_exist(MS): EAL.delete_directory(MS)
for n in ("town_a", "town_b", "far"):
    zipfile.ZipFile(os.path.join(IN, n + ".zip")).extractall(IN); t = unreal.AssetImportTask(); t.filename = os.path.join(IN, n + ".glb"); t.destination_path = MS; t.automated = True; t.replace_existing = True; t.save = False; t.options = opt(); AT.import_asset_tasks([t]); log(n, round(time.time() - t0, 1), "s")
bad = set(); ss = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
for a in EAL.list_assets(MS, recursive=True):
    o = unreal.load_asset(a)
    if isinstance(o, unreal.StaticMesh):
        ns = o.get_editor_property("nanite_settings"); en = ns.get_editor_property("enabled")
        if en: ns.set_editor_property("enabled", False); o.set_editor_property("nanite_settings", ns)
        for i, s_ in enumerate(o.static_materials):
            k = str(s_.imported_material_slot_name).replace(":", "_"); k = k if EAL.does_asset_exist(MT + "/" + k) else str(s_.material_slot_name).replace(":", "_"); m = unreal.load_asset(MT + "/" + k) if EAL.does_asset_exist(MT + "/" + k) else None
            if m: o.set_material(i, m)
            else: bad.add(k)
        EAL.save_loaded_asset(o, False)
log("missing", bad, "nanite was", en, round(time.time() - t0, 1), "s")
# END
