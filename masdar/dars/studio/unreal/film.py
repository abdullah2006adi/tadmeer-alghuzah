"""Shared helpers of the film studio (runs inside Unreal's Python). Units: centimetres, X forward, Y right, Z up."""
import math
import os

import unreal

G = "/Game/Film"
EAL = unreal.EditorAssetLibrary
MEL = unreal.MaterialEditingLibrary
AT = unreal.AssetToolsHelpers.get_asset_tools()
V = unreal.Vector


def rot(pitch=0.0, yaw=0.0, roll=0.0):
    r = unreal.Rotator()
    r.pitch, r.yaw, r.roll = pitch, yaw, roll
    return r


def eas():
    return unreal.get_editor_subsystem(unreal.EditorActorSubsystem)


def les():
    return unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)


def world():
    return unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()


def cvar(cmd):
    unreal.SystemLibrary.execute_console_command(world(), cmd)


def new_level(name):
    path = f"{G}/Maps/{name}"
    if EAL.does_asset_exist(path):
        assert les().load_level(path)
        for a in eas().get_all_level_actors():
            if not isinstance(a, (unreal.WorldSettings, unreal.Brush)):
                eas().destroy_actor(a)
    else:
        assert les().new_level(path)
    return path


def spawn(cls, loc=None, r=None, label=None):
    a = eas().spawn_actor_from_class(cls, loc or V(0, 0, 0), r or rot())
    if label:
        a.set_actor_label(label)
    return a


def mesh(path, loc, r=None, scale=1.0, mat=None, label=None):
    a = spawn(unreal.StaticMeshActor, loc, r, label)
    c = a.static_mesh_component
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    c.set_static_mesh(unreal.load_asset(path) if isinstance(path, str) else path)
    a.set_actor_scale3d(scale if isinstance(scale, V) else V(scale, scale, scale))
    if mat:
        for i in range(max(1, c.get_num_materials())):
            c.set_material(i, mat)
    return a


def camera(loc, r, hfov, aspect, label="FilmCam"):
    cam = spawn(unreal.CameraActor, loc, r, label)
    c = cam.camera_component
    c.set_editor_property("field_of_view", hfov)
    c.set_editor_property("aspect_ratio", aspect)
    c.set_editor_property("constrain_aspect_ratio", False)
    c.set_editor_property("post_process_blend_weight", 0.0)
    return cam


def post(exposure=0.0, tone=0.0, bloom=0.0, extra=None):
    pv = spawn(unreal.PostProcessVolume, label="FilmPost")
    pv.set_editor_property("unbound", True)
    s = pv.get_editor_property("settings")
    vals = dict(auto_exposure_method=unreal.AutoExposureMethod.AEM_MANUAL, auto_exposure_apply_physical_camera_exposure=False, auto_exposure_bias=exposure,
                blue_correction=0.0, expand_gamut=0.0, tone_curve_amount=tone, bloom_intensity=bloom, vignette_intensity=0.0, motion_blur_amount=0.0,
                lens_flare_intensity=0.0, local_exposure_highlight_contrast_scale=1.0, local_exposure_shadow_contrast_scale=1.0)
    vals.update(extra or {})
    for k, v in vals.items():
        s.set_editor_property("override_" + k, True)
        s.set_editor_property(k, v)
    pv.set_editor_property("settings", s)
    return pv


def sun(pitch, yaw, lux=6.0, rgb=(1.0, 0.95, 0.88), angle=0.6):
    a = spawn(unreal.DirectionalLight, V(0, 0, 1000), rot(pitch, yaw), "Sun")
    c = a.light_component
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    c.set_intensity(lux)
    c.set_light_color(unreal.LinearColor(*rgb, 1), False)
    c.set_editor_property("light_source_angle", angle)
    c.set_editor_property("atmosphere_sun_light", False)
    c.set_editor_property("cast_volumetric_shadow", True)
    return a


def sky(cube, k=1.0):
    a = spawn(unreal.SkyLight, label="Sky")
    c = a.light_component
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    c.set_editor_property("source_type", unreal.SkyLightSourceType.SLS_SPECIFIED_CUBEMAP)
    c.set_editor_property("cubemap", unreal.load_asset(cube) if isinstance(cube, str) else cube)
    c.set_editor_property("lower_hemisphere_is_black", False)
    c.set_intensity(k)
    return a


def sequence(name, cam, frames, fps=30, folder=G + "/Seq"):
    p = f"{folder}/{name}"
    if EAL.does_asset_exist(p):
        EAL.delete_asset(p)
    seq = AT.create_asset(name, folder, unreal.LevelSequence, unreal.LevelSequenceFactoryNew())
    seq.set_display_rate(unreal.FrameRate(fps, 1))
    seq.set_playback_start(0)
    seq.set_playback_end(frames)
    b = seq.add_possessable(cam)
    t = seq.add_track(unreal.MovieSceneCameraCutTrack)
    s = t.add_section()
    s.set_range(0, frames)
    bid = unreal.MovieSceneObjectBindingID()
    bid.set_editor_property("guid", b.get_id())
    s.set_camera_binding_id(bid)
    return seq


def play_fx(seq, actor, start, end):
    """Start a Niagara system exactly at a sequence frame."""
    b = seq.add_possessable(actor)
    comp = actor.get_component_by_class(unreal.NiagaraComponent)
    cb = seq.add_possessable(comp)
    t = cb.add_track(unreal.MovieSceneNiagaraSystemTrack)
    s = t.add_section()
    s.set_range(start, end)
    for k, v in (("section_start_behavior", "ACTIVATE"), ("section_evaluate_behavior", "ACTIVATE_IF_INACTIVE"), ("section_end_behavior", "SET_SYSTEM_INACTIVE")):
        try:
            s.set_editor_property(k, getattr(type(s.get_editor_property(k)), v))
        except Exception as e:  # noqa: BLE001
            print("section property", k, repr(e))
    return s


_ex = None


def render(jobs, done):
    """jobs: name, seq, map, out, w, h, alpha, path (path tracer), spp, tspp, fmt (png/exr), mats (post process passes), cvars, warm"""
    global _ex
    qs = unreal.get_editor_subsystem(unreal.MoviePipelineQueueSubsystem)
    q = qs.get_queue()
    for j in list(q.get_jobs()):
        q.delete_job(j)
    for d in jobs:
        j = q.allocate_new_job(unreal.MoviePipelineExecutorJob)
        j.job_name = d["name"]
        j.map = unreal.SoftObjectPath(d["map"] + "." + d["map"].split("/")[-1])
        j.sequence = unreal.SoftObjectPath(d["seq"].get_path_name())
        cfg = j.get_configuration()
        o = cfg.find_or_add_setting_by_class(unreal.MoviePipelineOutputSetting)
        o.output_directory = unreal.DirectoryPath(d["out"])
        o.file_name_format = d["name"] + "_{render_pass}_{frame_number}"
        o.output_resolution = unreal.IntPoint(d["w"], d["h"])
        o.use_custom_frame_rate = False
        o.override_existing_output = True
        o.zero_pad_frame_numbers = 4
        if d.get("range"):
            o.use_custom_playback_range = True
            o.custom_start_frame, o.custom_end_frame = d["range"]
        rp = cfg.find_or_add_setting_by_class(unreal.MoviePipelineDeferredPass_PathTracer if d.get("path") else unreal.MoviePipelineDeferredPassBase)
        rp.set_editor_property("accumulator_includes_alpha", bool(d.get("alpha", True)))
        if d.get("mats"):
            arr = []
            for m in d["mats"]:
                pp = unreal.MoviePipelinePostProcessPass()
                pp.set_editor_property("enabled", True)
                pp.set_editor_property("material", unreal.load_asset(m))
                arr.append(pp)
            rp.set_editor_property("additional_post_process_materials", arr)
        if d.get("fmt", "png") == "exr":
            ex = cfg.find_or_add_setting_by_class(unreal.MoviePipelineImageSequenceOutput_EXR)
            ex.set_editor_property("compression", unreal.EXRCompressionFormat.ZIP)
            ex.set_editor_property("multilayer", False)
        else:
            cfg.find_or_add_setting_by_class(unreal.MoviePipelineImageSequenceOutput_PNG).set_editor_property("write_alpha", bool(d.get("alpha", True)))
        aa = cfg.find_or_add_setting_by_class(unreal.MoviePipelineAntiAliasingSetting)
        aa.spatial_sample_count = int(d.get("spp", 1))
        aa.temporal_sample_count = int(d.get("tspp", 1))
        aa.override_anti_aliasing = True
        aa.anti_aliasing_method = unreal.AntiAliasingMethod.AAM_NONE
        aa.engine_warm_up_count = int(d.get("warm", 24))
        aa.render_warm_up_count = int(d.get("rwarm", 4))
        aa.use_camera_cut_for_warm_up = False
        aa.render_warm_up_frames = True
        if d.get("linear", False):
            cfg.find_or_add_setting_by_class(unreal.MoviePipelineColorSetting).disable_tone_curve = True
        cv = cfg.find_or_add_setting_by_class(unreal.MoviePipelineConsoleVariableSetting)
        cvs = {"r.Tonemapper.Sharpen": 0, "r.PathTracing.ProgressDisplay": 0}
        cvs.update(d.get("cvars", {}))
        for k, val in cvs.items():
            cv.add_or_update_console_variable(k, float(val))
    _ex = unreal.MoviePipelinePIEExecutor()
    try:
        _ex.set_is_rendering_offscreen(True)
    except Exception as e:  # noqa: BLE001
        print("offscreen", repr(e))
    _ex.on_executor_finished_delegate.add_callable_unique(lambda ex, ok: done(ok))
    _ex.on_executor_errored_delegate.add_callable_unique(lambda ex, pipe, fatal, text: print("RENDER ERROR", fatal, text))
    qs.render_queue_with_executor_instance(_ex)


def fx_params(path):
    s = unreal.load_asset(path)
    return [(str(p.get_editor_property("parameter_name")), str(p.get_editor_property("type_name"))) for p in unreal.NiagaraFunctionLibrary.get_all_user_parameters(s)]


def shot(name, system, params=None, cam=(-520, 0, 170), look=(0, 0), hfov=40, frames=36, fps=24, w=512, h=512, light=None, scale=1.0, at=(0, 0, 0), start=0, **kw):
    """One level with a single fluid system filmed on black with alpha."""
    m = new_level(name)
    post(kw.pop("exposure", 0.0), tone=kw.pop("tone", 0.0))
    l = dict(pitch=-42, yaw=150, lux=6.0)
    l.update(light or {})
    sun(**l)
    for i, f in enumerate(kw.pop("fills", [])):
        a = sun(**f)
        a.set_actor_label("Fill%d" % i)
    fx = spawn(unreal.NiagaraActor, V(*at), label="Fx")
    fx.set_actor_scale3d(V(scale, scale, scale))
    c = fx.get_component_by_class(unreal.NiagaraComponent)
    c.set_asset(unreal.load_asset(system))
    c.set_auto_activate(False)
    for k, v in (params or {}).items():
        if isinstance(v, bool):
            c.set_variable_bool(k, v)
        elif isinstance(v, int):
            c.set_variable_int(k, v)
        elif isinstance(v, float):
            c.set_variable_float(k, v)
        elif len(v) == 3:
            c.set_variable_vec3(k, V(*v))
        else:
            c.set_variable_linear_color(k, unreal.LinearColor(*v))
    cm = camera(V(*cam), rot(*look), hfov, w / float(h))
    seq = sequence(name + "_S", cm, frames, fps)
    play_fx(seq, fx, start, frames)
    EAL.save_loaded_asset(seq)
    les().save_current_level()
    d = dict(name=name, seq=seq, map=m, w=w, h=h, alpha=True, warm=0, rwarm=0)
    d.update(kw)
    return d


def pack(folder, every=1, prefix=None):
    """Put a shot's frames in one zip next to the folder."""
    import zipfile
    n = 0
    z = zipfile.ZipFile(folder + (("_" + prefix) if prefix else "") + ".zip", "w", zipfile.ZIP_STORED)
    for f in sorted(os.listdir(folder)):
        if prefix and not f.startswith(prefix):
            continue
        num = f.rsplit(".", 1)[0].rsplit("_", 1)[-1]
        if num.isdigit() and int(num) % every:
            continue
        z.write(os.path.join(folder, f), f)
        n += 1
    z.close()
    print("packed", folder, n)
