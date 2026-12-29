import importlib, sys, os, json, time
for m in ("film", "tmat", "tcfg"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tmat import *
import tcfg
t0 = time.time(); F1, F3 = CM.CMOT_FLOAT1, CM.CMOT_FLOAT3
s = "sandstone_blocks_05"
master("M_Wall", WALL, dict(Ad=s + "_d", An=s + "_n", Aa=s + "_a", Bd="yellow_stone_wall_d", Bn="yellow_stone_wall_n", Ba="yellow_stone_wall_a", Msk="masks", Noi="noise"), dict(SA=.33, SB=.5, AM=0, AC=1, BC=1, NA=1, NB=1, DB=0, GK=1), dict(TA=(.5, .4, .3), TB=(.4, .3, .2), PT=(0, 0, 0), PC=(0, 0, 0)), [("ONrm", F3), ("ORgh", F1)], uv1=True)
master("M_Prop", PROP, dict(D="old_planks_02_d", Nm="old_planks_02_n", Ar="old_planks_02_a", Noi="noise"), dict(SC=1, KN=1, CT=1, NK=1, RM=1, DU=.2, VR=.4, ME=0, FL=1), dict(T=(1, 1, 1)), [("ONrm", F3), ("ORgh", F1), ("OMet", F1)], vn=True)
master("M_Cloth", CLOTH, dict(D="rough_linen_d", Nm="rough_linen_n", Noi="noise"), dict(SC=1.2, ST=0, DU=.2, SS=.55), dict(T=(1, 1, 1), T2=(.60, .55, .44)), [("ONrm", F3), ("OSub", F3)], shading=unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
master("M_Decal", DECAL, dict(D="decals", Nm="plastered_wall_03_n", Bs="plastered_wall_03_d", Noi="noise"), {}, {}, [("ONrm", F3), ("OMsk", F1)], blend=unreal.BlendMode.BLEND_MASKED)
c = "cobblestone_large_01"
master("M_Ground", GROUND, dict(Msk="gmask", Noi="noise", Dd="dirt_floor_d", Dn="dirt_floor_n", Sd="gravelly_sand_d", Sn="gravelly_sand_n", Cd=c + "_d", Cn=c + "_n", Ca=c + "_a", Ch=c + "_h"), {}, {}, [("ONrm", F3), ("ORgh", F1)])
for k, (t, a, v) in tcfg.WALLS.items(): inst(k, "M_Wall", t, a, v)
for k, (t, a, v) in tcfg.PROPS.items(): inst(k, "M_Prop", t, a, v)
for k, v in tcfg.CLOTHS.items(): inst(k, "M_Cloth", None, dict(ST=v[3], DU=v[4]), dict(T=v[:3]))
inst("decal", "M_Decal"); inst("ground", "M_Ground")
simple("glass", (.012, .014, .016), .06, 0, .6); simple("glass_shop", (.9, .95, .93), .03, 0, .5, opacity=.10); simple("emit", (0, 0, 0), 1, 0, 0, emit=(9.0, 6.6, 3.9)); simple("brass", (.62, .42, .16), .35, .9)
import glob
MI = {}
for g in glob.glob(SRC + "/mod/*/*.gltf"):
    J = json.load(open(g)); mo = os.path.basename(g)[:-5]
    img = lambda i: "ph_" + J["images"][J["textures"][i]["source"]]["uri"].split("/")[-1].rsplit(".", 1)[0]
    for q in J.get("materials", []):
        b = q.get("pbrMetallicRoughness", {}); d = img(b["baseColorTexture"]["index"]) if "baseColorTexture" in b else None
        if not d or not EAL.does_asset_exist(TX + "/" + d): continue
        t = dict(D=d)
        if "opacity" in d: t["D"] = d.replace("_opacity", "_arm") if False else [x for x in (d.replace("02_opacity", "01_diff"),) if EAL.does_asset_exist(TX + "/" + x)][0]
        if "normalTexture" in q: t["Nm"] = img(q["normalTexture"]["index"])
        if "metallicRoughnessTexture" in b: t["Ar"] = img(b["metallicRoughnessTexture"]["index"])
        n = "ph_%s_%s" % (mo, q["name"]); MI[n] = 1
        inst(n, "M_Prop", t, dict(SC=1, KN=0, CT=1, NK=1, RM=1, DU=.32, VR=.25, ME=.6 if "metal" in mo or "arrel_03" in mo else 0, FL=-1))
log("done", len(MI), round(time.time() - t0, 1), "s")
# END
