import importlib, os, time, sys, json
for m in ("film", "town", "tmat", "tlevel"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tlevel import *
t0 = time.time(); IN = os.path.join(ROOT, "in"); O = os.path.join(OUT, "shoot"); v = json.load(open(os.path.join(IN, "views5.json"))); w, h = 1600, 900
m, act = build(); cam = camera(U(v[0]["pos"]), look_rot(v[0]["dir"]), v[0]["fov"], w / float(h), "CamD"); seq = photo_seq("Shoot_D", cam, v, act)
les().save_current_level(); log("ready", len(v), round(time.time() - t0, 1)); rel = keep()
render([dict(name="D", seq=seq, map=m, out=O, w=w, h=h, alpha=True, path=True, spp=48, fmt="exr", linear=True, warm=4, rwarm=0, cvars={"r.PathTracing.Denoiser": 1})], lambda ok: (open(os.path.join(ROOT, "log", "142_done.txt"), "w").write("%s %.0f s" % (ok, time.time() - t0)), rel("tall")))
# END
