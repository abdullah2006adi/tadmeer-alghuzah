import json, os, urllib.request, threading, time
from concurrent.futures import ThreadPoolExecutor
TEX = """sandstone_blocks_05 white_sandstone_blocks_02 large_sandstone_blocks_01 yellow_stone_wall sandstone_blocks_08
beige_wall_001 plastered_wall_03 patterned_clay_plaster clay_plaster rough_plaster_broken white_plaster_rough_01 rough_plaster_brick_02 rough_plasterbrick_05 worn_plaster_wall blue_plaster_weathered
sandy_gravel gravelly_sand dirt_floor cobblestone_large_01 stone_floor rectangular_paving embedded_rock_floor dry_ground_01 concrete_floor_worn_001
blue_painted_planks green_rough_planks weathered_planks old_planks_02 wood_shutter medieval_wood worn_planks weathered_peeling_timber
rusty_metal_shutter painted_metal_shutter corrugated_iron_02 rusty_metal_04 green_metal_rust
rough_linen hessian_230 fabric_pattern_05 fabric_pattern_07 palm_bark""".split()
MOD2 = "covered_car large_castle_door rollershutter_door concrete_road_barrier concrete_road_barrier_02 barrel_03 Barrel_01 Barrel_02 exterior_aircon_unit".split()
MOD1 = """modular_electricity_poles modular_electric_cables utility_box_02 power_box_01 industrial_wall_sconce metal_trash_can trashbag old_tyre plastic_crate_02 plastic_crate_03 cardboard_box_01 plastic_monobloc_chair_01 wooden_ladder planter_pot_clay potted_plant_01 potted_plant_02 shrub_01 shrub_04 weed_plant_02 nettle_plant island_tree_01 tree_small_02 wicker_basket_01 wooden_bookshelf_worn decorative_book_set_01 book_encyclopedia_set_01 painted_wooden_bench food_apple_01 food_pomegranate_01 lemon yellow_onion brass_pot_01 ceramic_vase_01 small_lpg_tank wooden_stool_01 small_wooden_table_01""".split()
S = os.path.join(ROOT, "src"); UA = {"User-Agent": "StrikeStudio-film/1.0"}
def get(u, n=3):
    for i in range(n):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()
        except Exception as e:
            err = e; time.sleep(1.5)
    raise err
st = {"bytes": 0, "bad": [], "n": 0}
def save(u, p):
    if os.path.exists(p) and os.path.getsize(p) > 100: return
    os.makedirs(os.path.dirname(p), exist_ok=True); b = get(u); open(p + ".part", "wb").write(b); os.replace(p + ".part", p); st["bytes"] += len(b); st["n"] += 1
def tex(n):
    try:
        f = json.loads(get("https://api.polyhaven.com/files/" + n)); m = {"d": ("Diffuse", "diff"), "n": ("nor_dx",), "a": ("arm", "AO/Rough/Metal"), "h": ("Displacement",)}
        for k, names in m.items():
            for q in names:
                if q in f: save(f[q]["2k"]["jpg"]["url"], os.path.join(S, "tex", n, k + ".jpg")); break
            else: st["bad"].append(n + ":" + k + ":" + ",".join(f.keys()))
    except Exception as e: st["bad"].append(n + " " + repr(e))
def mod(a):
    n, r = a
    try:
        f = json.loads(get("https://api.polyhaven.com/files/" + n))["gltf"][r]["gltf"]; d = os.path.join(S, "mod", n); save(f["url"], os.path.join(d, n + ".gltf"))
        for p, v in f["include"].items(): save(v["url"], os.path.join(d, *p.split("/")))
    except Exception as e: st["bad"].append(n + " " + repr(e))
rel = keep()
def work():
    t = time.time()
    with ThreadPoolExecutor(8) as ex: list(ex.map(tex, TEX)); list(ex.map(mod, [(n, "2k") for n in MOD2] + [(n, "1k") for n in MOD1]))
    open(os.path.join(ROOT, "log", "102_done.txt"), "w").write("files %d  MB %.1f  s %.0f\nbad %s\n" % (st["n"], st["bytes"] / 1e6, time.time() - t, st["bad"])); rel("fetch")
threading.Thread(target=work, daemon=True).start()
# END
