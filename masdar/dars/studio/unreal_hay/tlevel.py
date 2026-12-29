"""Builds the old quarter level from the imported meshes."""
import math
import os

import unreal
from film import *  # noqa: F401,F403
from town import *  # noqa: F401,F403
from tmat import MT, TX, SRC

MS = G + "/Town/Mesh"
SUN = (-.479, .742, .469)
SUNC = (1.0, .93, .80)


def import_sky(name="sky_env"):
    p = TX + "/" + name
    if not EAL.does_asset_exist(p):
        t = unreal.AssetImportTask()
        t.filename, t.destination_path, t.destination_name = "D:/UnrealProjects/StrikeStudio/Studio/in/%s.hdr" % name, TX, name
        t.automated, t.replace_existing, t.save = True, True, True
        AT.import_asset_tasks([t])
    o = unreal.load_asset(p)
    print("sky", o)
    return o


def meshes():
    d = {}
    for a in EAL.list_assets(MS, recursive=True):
        o = unreal.load_asset(a)
        if isinstance(o, unreal.StaticMesh):
            d[o.get_name().replace("T_", "", 1).split("_")[0] if o.get_name().startswith("T_") else o.get_name()] = o
    return d


def quiet():
    """the editor window does not need to draw the scene while the films are made"""
    try:
        les().editor_set_viewport_realtime(False)
    except Exception as e:  # noqa: BLE001
        print("realtime", repr(e))
    for c in ("r.Lumen.DiffuseIndirect.Allow 0", "r.Lumen.Reflections.Allow 0", "r.Shadow.Virtual.Enable 0", "r.Streaming.PoolSize 2500"):
        cvar(c)


def build(name="Town", sky_angle=0.0, sky_k=1.0, sun_k=6.0, bounces=6):
    m = new_level(name)
    quiet()
    post(0.0, extra=dict(path_tracing_max_bounces=bounces, path_tracing_samples_per_pixel=64, path_tracing_enable_denoiser=True))
    s = sun(0, 0, lux=sun_k, rgb=SUNC, angle=.55)
    s.set_actor_rotation(look_rot(tuple(-x for x in SUN)), False)
    k = spawn(unreal.SkyLight, label="Sky")
    c = k.light_component
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    c.set_editor_property("source_type", unreal.SkyLightSourceType.SLS_SPECIFIED_CUBEMAP)
    c.set_editor_property("cubemap", import_sky())
    c.set_editor_property("source_cubemap_angle", sky_angle)
    c.set_editor_property("cubemap_resolution", 1024)
    c.set_editor_property("lower_hemisphere_is_black", False)
    c.set_intensity(sky_k)
    act = {}
    g = mesh("/Engine/BasicShapes/Plane", V(-800, -2400, 0), scale=V(260, 260, 1), mat=unreal.load_asset(MT + "/ground"), label="gnd")
    act["gnd"] = [g]
    for n, o in meshes().items():
        a = mesh(o, V(0, 0, 0), label="T_" + n)
        act[n] = [a]
    for l in act.values():
        for a in l:
            light_only(a)
    return m, act


def fwd(yaw, pitch=0.0):
    return (-math.sin(yaw) * math.cos(pitch), math.sin(pitch), -math.cos(yaw) * math.cos(pitch))
