import importlib, sys, os, json, time, zipfile
for m in ("film", "tmat"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tmat import *
t0 = time.time(); IN = os.path.join(ROOT, "in"); os.makedirs(IN, exist_ok=True)
SETS = "sandstone_blocks_05 yellow_stone_wall white_sandstone_blocks_02 plastered_wall_03 rough_plaster_broken rough_plasterbrick_05 rough_plaster_brick_02 concrete_floor_worn_001 rectangular_paving blue_painted_planks green_rough_planks old_planks_02 weathered_planks rusty_metal_04 green_metal_rust rough_linen hessian_230 dirt_floor gravelly_sand cobblestone_large_01 palm_bark weathered_peeling_timber".split()
it = []
for s in SETS:
    for k in "dna": it.append((SRC + "/tex/%s/%s.jpg" % (s, k), "%s_%s" % (s, k), k == "d"))
it.append((SRC + "/tex/cobblestone_large_01/h.jpg", "cobblestone_large_01_h", False))
for n, s in (("noise", False), ("masks", False), ("gmask", False), ("decals", True), ("rug_a", True), ("rug_b", True)): it.append((os.path.join(IN, n + ".png").replace("\\", "/"), n, s))
MODS = "covered_car large_castle_door concrete_road_barrier concrete_road_barrier_02 barrel_03 Barrel_01 Barrel_02 exterior_aircon_unit utility_box_02 power_box_01 industrial_wall_sconce metal_trash_can trashbag old_tyre plastic_crate_02 plastic_crate_03 cardboard_box_01 plastic_monobloc_chair_01 wooden_ladder planter_pot_clay potted_plant_02 wicker_basket_01 painted_wooden_bench small_lpg_tank brass_pot_01 ceramic_vase_01 wooden_stool_01 small_wooden_table_01 shrub_01 shrub_04 nettle_plant weed_plant_02".split()
for mo in MODS:
    d = SRC + "/mod/%s/textures" % mo
    for f in os.listdir(d): it.append((d + "/" + f, "ph_" + f.rsplit(".", 1)[0], "diff" in f))
import_textures(it); log("total", len(it), round(time.time() - t0, 1), "s")
# END
