import importlib, sys, os, json, time, zipfile
for m in ("film", "tmat", "tcfg"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tmat import *
import tcfg
t0 = time.time(); IN = os.path.join(ROOT, "in"); F1, F3 = CM.CMOT_FLOAT1, CM.CMOT_FLOAT3
LEAF = COMMON + """float2 uv=UV0; float3 d=S0(D,uv).rgb; float3 w=WP/100.0; float3 q=S0(Noi,(w.xy+w.z*.6)*.9).rgb; float3 c=lerp(d*T.rgb,T.rgb*lerp(.72,1.28,q.r),KN); c=lerp(c,float3(.40,.34,.24),DU*q.g); float2 n=(S0(Nm,uv).rg*2-1)*(1-KN); n.y*=-1; ONrm=normalize(float3(n,1)); OSub=c*SS*float3(1.15,1.1,.55); return saturate(c);"""
master("M_Leaf", LEAF, dict(D="ph_shrub_01_diff_1k", Nm="ph_shrub_01_nor_gl_1k", Noi="noise"), dict(KN=0, DU=.18, SS=.9), dict(T=(1, 1, 1)), [("ONrm", F3), ("OSub", F3)], shading=unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
inst("palm_leaf", "M_Leaf", None, dict(KN=1, DU=.22, SS=.8), dict(T=(.105, .145, .052))); inst("palm_leaf2", "M_Leaf", None, dict(KN=1, DU=.25, SS=.8), dict(T=(.135, .165, .062))); inst("palm_dry", "M_Leaf", None, dict(KN=1, DU=.2, SS=.5), dict(T=(.33, .235, .12)))
P_ = tcfg.p; t, a, v = P_("palm_bark", (.27, .205, .14), 1.4, CT=.9, NK=1.2, DU=.25, VR=.7); inst("palm_trunk", "M_Prop", t, a, v); t, a, v = P_("palm_bark", (.24, .23, .09), 1.0, CT=.3, DU=.1); inst("palm_rib", "M_Prop", t, a, v); t, a, v = P_("palm_bark", (.36, .15, .035), 1.0, CT=.2, RM=.5, DU=.1); inst("dates", "M_Prop", t, a, v)
for mo in ("shrub_01", "shrub_04", "nettle_plant", "weed_plant_02"): inst("ph_%s_%s" % (mo, mo), "M_Leaf", dict(D="ph_%s_diff_1k" % mo, Nm="ph_%s_nor_gl_1k" % mo), dict(KN=0, DU=.25, SS=.85), dict(T=(1.05, 1.0, .85)))
MS = G + "/Town/Mesh"
def opt():
    p = unreal.InterchangeGenericAssetsPipeline(); p.mesh_pipeline.set_editor_property("build_nanite", False); p.material_pipeline.set_editor_property("import_materials", False); o = unreal.InterchangePipelineStackOverride(); o.add_pipeline(p); return o
for n in ("palms", "weeds", "far"):
    if EAL.does_directory_exist(MS + "/" + n): EAL.delete_directory(MS + "/" + n)
    zipfile.ZipFile(os.path.join(IN, n + ".zip")).extractall(IN); t = unreal.AssetImportTask(); t.filename = os.path.join(IN, n + ".glb"); t.destination_path = MS; t.automated = True; t.replace_existing = True; t.save = False; t.options = opt(); AT.import_asset_tasks([t]); log(n, len(t.imported_object_paths), round(time.time() - t0, 1), "s")
bad = set()
for n in ("town_a", "town_b", "palms", "weeds", "far"):
    for a in EAL.list_assets(MS + "/" + n, recursive=True):
        o = unreal.load_asset(a)
        if isinstance(o, unreal.StaticMesh):
            for i, s_ in enumerate(o.static_materials):
                k = str(s_.material_slot_name).replace(":", "_"); m = unreal.load_asset(MT + "/" + k) if EAL.does_asset_exist(MT + "/" + k) else None
                if m: o.set_material(i, m)
                else: bad.add(k)
            EAL.save_loaded_asset(o, False)
log("missing", bad, round(time.time() - t0, 1), "s")
# END
