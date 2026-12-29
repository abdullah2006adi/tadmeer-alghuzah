"""Town studio helpers: orthographic / perspective photo sequences with the path tracer. Game axes in, Unreal axes out."""
import json
import math
import os

import unreal
from film import *  # noqa: F401,F403
import film

CONST = unreal.MovieSceneKeyInterpolation.CONSTANT
TU = unreal.MovieSceneTimeUnit.DISPLAY_RATE if hasattr(unreal, "MovieSceneTimeUnit") else unreal.SequenceTimeUnit.DISPLAY_RATE


def U(p):
    return V(p[0] * 100.0, p[2] * 100.0, p[1] * 100.0)


def look_rot(d):
    """rotation of a camera that looks along game direction d (roll 0)"""
    x, y, z = d[0], d[2], d[1]
    return rot(math.degrees(math.atan2(z, math.hypot(x, y))), math.degrees(math.atan2(y, x)), 0.0)


def keys(sec, idx, vals):
    ch = sec.get_all_channels()[idx]
    for f, v in enumerate(vals):
        ch.add_key(unreal.FrameNumber(f), v, 0.0, TU, CONST) if not isinstance(v, bool) else ch.add_key(unreal.FrameNumber(f), v, 0.0, TU)


def photo_seq(name, cam, views, groups=None):
    """views: list of dict(pos, dir, [width], [fov], [show]) ; one frame per view. groups: tag -> [actors] (hidden when not in view['show'])"""
    n = len(views)
    p = "%s/Seq/%s" % (G, name)
    if EAL.does_asset_exist(p):
        EAL.delete_asset(p)
    seq = AT.create_asset(name, G + "/Seq", unreal.LevelSequence, unreal.LevelSequenceFactoryNew())
    seq.set_display_rate(unreal.FrameRate(24, 1))
    seq.set_playback_start(0)
    seq.set_playback_end(n)
    b = seq.add_possessable(cam)
    t = seq.add_track(unreal.MovieSceneCameraCutTrack)
    s = t.add_section()
    s.set_range(0, n)
    bid = unreal.MovieSceneObjectBindingID()
    bid.set_editor_property("guid", b.get_id())
    s.set_camera_binding_id(bid)
    tr = b.add_track(unreal.MovieScene3DTransformTrack).add_section()
    tr.set_range(0, n)
    L = [U(v["pos"]) for v in views]
    R = [look_rot(v["dir"]) if "rot" not in v else rot(*v["rot"]) for v in views]
    for i, vals in enumerate(([l.x for l in L], [l.y for l in L], [l.z for l in L], [r.roll for r in R], [r.pitch for r in R], [r.yaw for r in R])):
        keys(tr, i, [float(x) for x in vals])
    comp = cam.camera_component
    for prop, path, key in (("OrthoWidth", "OrthoWidth", "width"), ("FieldOfView", "FieldOfView", "fov")):
        if any(key in v for v in views):
            cb = seq.add_possessable(comp)
            ft = cb.add_track(unreal.MovieSceneFloatTrack)
            ft.set_property_name_and_path(prop, path)
            fs = ft.add_section()
            fs.set_range(0, n)
            keys(fs, 0, [float(v.get(key, 1000.0) * (100.0 if key == "width" else 1.0)) for v in views])
    for tag, actors in (groups or {}).items():
        vis = [(v.get("show") is None or tag in v["show"]) for v in views]
        if all(vis):
            continue
        for a in actors:
            ab = seq.add_possessable(a)
            vt = ab.add_track(unreal.MovieSceneVisibilityTrack)
            try:
                vt.set_property_name_and_path("bHidden", "bHidden")
            except Exception as e:  # noqa: BLE001
                print("vis", repr(e))
            vs = vt.add_section()
            vs.set_range(0, n)
            keys(vs, 0, [bool(x) for x in vis])
    EAL.save_loaded_asset(seq)
    return seq


def light_only(a):
    """hidden from the camera but still throws shadows and bounces light"""
    for c in a.get_components_by_class(unreal.PrimitiveComponent):
        for k in ("cast_hidden_shadow", "affect_indirect_lighting_while_hidden"):
            try:
                c.set_editor_property(k, True)
            except Exception as e:  # noqa: BLE001
                print(k, repr(e))
