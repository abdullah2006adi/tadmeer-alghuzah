import importlib, os, time, sys, json
for m in ("film", "town", "tmat", "tlevel"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tlevel import *
t0 = time.time(); IN = os.path.join(ROOT, "in"); O = os.path.join(OUT, "shoot"); v = json.load(open(os.path.join(IN, "views3.json"))); w, h, spp = 3072, 1536, 48
m, act = build()
cam = camera(U(v[0]["pos"]), look_rot(v[0]["dir"]), 60, w / float(h), "CamK"); cc = cam.camera_component
cc.set_projection_mode(unreal.CameraProjectionMode.ORTHOGRAPHIC); cc.set_ortho_width(v[0]["width"] * 100)
seq = photo_seq("Shoot_K", cam, v, act)
les().save_current_level(); log("ready", len(v), round(time.time() - t0, 1)); rel = keep()
render([dict(name="K", seq=seq, map=m, out=O, w=w, h=h, alpha=True, path=True, spp=spp, fmt="exr", linear=True, warm=6, rwarm=0, cvars={"r.PathTracing.Denoiser": 1})], lambda ok: (open(os.path.join(ROOT, "log", "150_done.txt"), "w").write("%s %.0f s" % (ok, time.time() - t0)), rel("close")))
# END
