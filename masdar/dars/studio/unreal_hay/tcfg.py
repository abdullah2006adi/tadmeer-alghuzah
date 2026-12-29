"""Which photo materials make which surface. T = average colour (linear), textures are normalised to it."""
A3 = lambda s: dict(D=s + "_d", Nm=s + "_n", Ar=s + "_a")
W2 = lambda a, b: dict(Ad=a + "_d", An=a + "_n", Aa=a + "_a", Bd=b + "_d", Bn=b + "_n", Ba=b + "_a")
WALLS = {
    "stone_a": (W2("sandstone_blocks_05", "yellow_stone_wall"), dict(SA=1 / 3.0, SB=.5, AM=0, AC=1.0, BC=1.1, NA=1.15, NB=1.2, DB=-.07, GK=1.5), dict(TA=(.50, .395, .258), TB=(.42, .32, .205), PT=(0, 0, 0), PC=(0, 0, 0))),
    "stone_b": (W2("yellow_stone_wall", "rough_plaster_brick_02"), dict(SA=.5, SB=1 / 1.5, AM=0, AC=1.05, BC=1.0, NA=1.2, NB=1.2, DB=-.06, GK=1.5), dict(TA=(.455, .345, .215), TB=(.30, .22, .14), PT=(0, 0, 0), PC=(0, 0, 0))),
    "wall_b": (W2("rough_plaster_broken", "rough_plaster_brick_02"), dict(SA=1 / 2.2, SB=1 / 1.5, AM=.5, AC=.75, BC=1.0, NA=1.1, NB=1.2, DB=.13, GK=1.6), dict(TA=(.52, .40, .255), TB=(.33, .235, .15), PT=(0, 0, 0), PC=(0, 0, 0))),
    "wall_e": (W2("rough_plasterbrick_05", "yellow_stone_wall"), dict(SA=1 / 1.9, SB=.5, AM=.45, AC=.7, BC=1.0, NA=1.1, NB=1.2, DB=.10, GK=1.5), dict(TA=(.55, .475, .36), TB=(.40, .30, .19), PT=(1.05, 0, 0), PC=(.13, .22, .25))),
    "wall_f": (W2("plastered_wall_03", "rough_plaster_brick_02"), dict(SA=1 / 4.0, SB=1 / 1.5, AM=.3, AC=.95, BC=1.0, NA=1.6, NB=1.2, DB=.12, GK=1.6), dict(TA=(.53, .362, .22), TB=(.34, .235, .15), PT=(1.0, 0, 0), PC=(.20, .105, .06))),
    "wall_g": (W2("rough_plasterbrick_05", "white_sandstone_blocks_02"), dict(SA=1 / 1.7, SB=.5, AM=.5, AC=.65, BC=1.0, NA=1.2, NB=1.2, DB=.11, GK=1.6), dict(TA=(.60, .505, .36), TB=(.46, .37, .26), PT=(0, 0, 0), PC=(0, 0, 0))),
    "wall_n": (W2("plastered_wall_03", "sandstone_blocks_05"), dict(SA=1 / 4.0, SB=1 / 3.0, AM=.3, AC=.8, BC=1.0, NA=1.5, NB=1.2, DB=.11, GK=1.6), dict(TA=(.62, .56, .46), TB=(.46, .36, .25), PT=(0, 0, 0), PC=(0, 0, 0))),
}


def p(s, T, SC=.5, KN=1, CT=1.0, NK=1.0, RM=1.0, DU=.25, VR=.4, ME=0.0, FL=1):
    return (A3(s) if isinstance(s, str) else s, dict(SC=SC, KN=KN, CT=CT, NK=NK, RM=RM, DU=DU, VR=VR, ME=ME, FL=FL), dict(T=T))


C1, M1, W1 = "concrete_floor_worn_001", "rusty_metal_04", "old_planks_02"
PROPS = {
    "cap": p("rough_plasterbrick_05", (.50, .425, .305), .6, CT=.7, DU=.35, VR=.5), "conc": p(C1, (.36, .33, .28), .4, DU=.4), "kerb": p("rough_plasterbrick_05", (.40, .345, .26), .7, CT=.8, DU=.45, VR=.7),
    "pave": p("rectangular_paving", (.36, .29, .205), .5, CT=1.2, NK=1.3, DU=.5, VR=.7), "roof": p("dirt_floor", (.38, .32, .24), .4), "plaster_in": p("plastered_wall_03", (.46, .42, .34), .25, DU=0), "rubble": p("rough_plasterbrick_05", (.42, .355, .26), .9, DU=.4),
    "wood_frame": p("weathered_peeling_timber", (.47, .43, .35), .7, CT=.55, DU=.15), "wood_blue": p("blue_painted_planks", (.085, .20, .27), .6, CT=.8, DU=.12), "wood_green": p("green_rough_planks", (.06, .165, .105), .6, CT=.8, DU=.12), "wood_brown": p(W1, (.17, .098, .055), .6, CT=.9, DU=.12),
    "wood_dark": p("weathered_planks", (.10, .064, .042), .55, DU=.25), "wood_crate": p(W1, (.41, .27, .145), .65, CT=.85, NK=1.2, DU=.2, VR=.7), "plank_old": p("weathered_planks", (.27, .21, .145), .6, DU=.35, VR=.6), "wood_pole": p("weathered_planks", (.155, .115, .08), .6, DU=.15),
    "iron": p(M1, (.040, .036, .034), .8, CT=.5, RM=.8, DU=.10, ME=.4), "metal_dark": p(M1, (.075, .068, .062), .7, CT=.5, RM=.8, DU=.12, ME=.4), "metal_white": p("green_metal_rust", (.50, .49, .45), .8, CT=.35, DU=.25), "pipe": p(M1, (.27, .24, .20), .6, CT=.45, DU=.15, ME=.2),
    "sh_blue": p("green_metal_rust", (.055, .145, .25), .45, CT=.6, DU=.22, VR=.6), "sh_green": p("green_metal_rust", (.05, .155, .10), .45, CT=.7, DU=.22, VR=.6), "sh_grey": p("green_metal_rust", (.27, .265, .25), .45, CT=.5, DU=.25, VR=.6), "sh_beige": p("green_metal_rust", (.40, .335, .23), .45, CT=.5, DU=.22, VR=.6),
    "sh_rust": p(M1, (1.6, 1.5, 1.4), .5, KN=0, DU=.18), "tank_w": p("green_metal_rust", (.52, .50, .45), .4, CT=.35, DU=.35), "tank_b": p("green_metal_rust", (.035, .036, .04), .4, CT=.4, DU=.35), "dark": p(C1, (.018, .016, .014), .5, CT=.3, DU=0), "bread": p(C1, (.46, .25, .095), 1.6, CT=1.0, DU=0),
    "bag": p("hessian_230", (.37, .285, .175), 1.6, CT=.9, NK=1.4, DU=.35, VR=.7), "rope": p("hessian_230", (.35, .28, .19), 2, DU=0), "cable": p(M1, (.022, .021, .021), .7, CT=.2, DU=.1), "cable_w": p(M1, (.42, .40, .36), .7, CT=.2, DU=.15), "insul": p("green_metal_rust", (.22, .11, .06), .7, CT=.2, RM=.4, DU=.05),
    "rug_a": p(dict(D="rug_a", Nm="hessian_230_n", Ar="hessian_230_a"), (1, 1, 1), 1, KN=0, DU=.05, VR=.3), "rug_b": p(dict(D="rug_b", Nm="hessian_230_n", Ar="hessian_230_a"), (1, 1, 1), 1, KN=0, DU=.05, VR=.3),
}
for k, c in dict(r=(.30, .045, .035), b=(.05, .10, .24), g=(.05, .17, .09), k=(.07, .055, .045), y=(.50, .33, .09), w=(.55, .50, .40)).items():
    PROPS["book_" + k] = p("rough_linen", c, 2.5, CT=.6, DU=.04, VR=.3)
for k, c in dict(r=(.42, .04, .03), b=(.04, .14, .36), g=(.05, .26, .08), y=(.62, .40, .05), w=(.60, .57, .50)).items():
    PROPS["tin_" + k] = p("green_metal_rust", c, 1.0, CT=.2, RM=.6, DU=.04, VR=.2)
CL = dict(D="rough_linen_d", Nm="rough_linen_n", Ar="rough_linen_a")
CLOTHS = {"curt_w": (.55, .52, .45, 0, .05), "curt_c": (.46, .38, .27, 0, .05), "curt_r": (.30, .10, .07, 0, .05), "awn_g": (.045, .21, .125, 2.4, .25), "awn_r": (.40, .055, .04, 2.2, .25), "cloth_w": (.62, .59, .52, 0, .05), "cloth_b": (.07, .16, .34, 0, .05), "cloth_c": (.55, .42, .27, 0, .05), "cloth_r": (.42, .07, .05, 0, .05), "cloth_g": (.10, .24, .15, 0, .05)}
