import json, os, urllib.request, threading, zipfile
from concurrent.futures import ThreadPoolExecutor
N = """large_sandstone_blocks_01 sandstone_brick_wall_01 white_sandstone_bricks_03 white_sandstone_blocks_02 sandstone_blocks_05 sandstone_blocks_08 old_sandstone_02 yellow_stone_wall coral_stone_wall coral_fort_wall_01 coral_fort_wall_02 coral_fort_wall_03 byzantine_stone_wall old_stone_wall_02 rough_plaster_broken damaged_plaster worn_cracked_plaster worn_plaster_wall plastered_stone_wall plaster_stone_wall_01 plaster_stone_wall_02 plastered_wall_02 plastered_wall_03 plastered_wall_04 plastered_wall_05 beige_wall_001 beige_wall_002 clay_plaster yellow_plaster yellow_plaster_02 white_plaster_rough_01 white_plaster_rough_02 rough_plaster_brick_02 rough_plasterbrick_05 patterned_clay_plaster blue_plaster_weathered broken_brick_wall broken_wall concrete_block_wall_02
sandy_gravel sandy_gravel_02 gravelly_sand sand_03 park_sand dirt_floor dry_ground_01 cobblestone_floor_08 cobblestone_large_01 patterned_cobblestone cobblestone_04 stone_pathway_02 worn_brick_path embedded_rock_floor road_damaged stone_tiles_03 seaworn_stone_tiles large_floor_tiles_02 rectangular_paving patterned_paving stone_embedded_concrete stone_floor concrete_floor_worn_001
weathered_planks wood_peeling_paint_weathered blue_painted_planks green_rough_planks distressed_painted_planks weathered_peeling_timber old_planks_02 worn_planks wood_shutter wooden_gate medieval_wood rough_pine_door painted_metal_shutter worn_shutter rusty_metal_shutter rusted_shutter corrugated_iron_02 corrugated_iron_03 rusty_painted_metal green_metal_rust blue_metal_plate rusty_metal_04 hessian_230 rough_linen fabric_pattern_05 fabric_pattern_07 palm_bark palm_tree_bark
Barrel_01 Barrel_02 barrel_03 wooden_crate_01 wooden_crate_02 old_military_crate wooden_military_crate exterior_aircon_unit modular_electricity_poles modular_electric_cables rollershutter_door rollershutter_window_01 rollershutter_window_02 rollershutter_window_03 covered_car large_iron_gate large_castle_door power_box_01 utility_box_01 utility_box_02 industrial_wall_lamp industrial_wall_sconce security_light street_lamp_01 metal_trash_can trashbag old_tyre plastic_crate_01 plastic_crate_02 plastic_crate_03 cardboard_box_01 cement_bag plastic_monobloc_chair_01 wooden_ladder hand_truck planter_pot_clay potted_plant_01 potted_plant_02 potted_plant_04 shrub_01 shrub_02 shrub_03 shrub_04 weed_plant_02 grass_medium_01 nettle_plant modular_pipes modular_pipes_plastic_01 modular_metal_gutter concrete_road_barrier concrete_road_barrier_02 island_tree_01 island_tree_02 island_tree_03 tree_small_02 modular_fort_01 modular_urban_apartments_facade antique_ceramic_vase_01 wicker_basket_01 wooden_bookshelf_worn wooden_display_shelves_01 CoffeeCart_01 painted_wooden_bench rubble""".split()
D = os.path.join(ROOT, "src", "thumbs"); os.makedirs(D, exist_ok=True)
def one(n):
    f = os.path.join(D, n + ".png")
    try:
        r = urllib.request.Request("https://cdn.polyhaven.com/asset_img/thumbs/%s.png?width=200&height=200" % n, headers={"User-Agent": "StrikeStudio-film/1.0"})
        open(f, "wb").write(urllib.request.urlopen(r, timeout=60).read()); return None
    except Exception as e:
        return n + " " + repr(e)
with ThreadPoolExecutor(12) as ex:
    bad = [x for x in ex.map(one, N) if x]
log("bad", bad)
z = zipfile.ZipFile(os.path.join(ROOT, "src", "thumbs.zip"), "w")
for n in N:
    f = os.path.join(D, n + ".png")
    if os.path.exists(f): z.write(f, n + ".png")
z.close(); json.dump(N, open(os.path.join(ROOT, "src", "thumbs.json"), "w"))
# END
