import importlib, os, time, sys, json, shutil
for m in ("film", "town", "tmat", "tlevel"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tlevel import *
t0 = time.time(); IN = os.path.join(ROOT, "in"); O = os.path.join(OUT, "shoot")
if os.path.isdir(O): shutil.rmtree(O)
V = json.load(open(os.path.join(IN, "views.json"))) + json.load(open(os.path.join(IN, "views2.json")))
ONLY = globals().get("ONLY") or None
RES = dict(H=(3072, 1536, 64), M=(2048, 1152, 48), G=(4096, 4096, 64), B=(1024, 1536, 96), C=(1600, 900, 96))
import tmat
tmat.inst("ph_covered_car_covered_car", "M_Prop", None, dict(DU=.5), dict(T=(2.6, 2.45, 2.2)))
tmat.inst("palm_leaf", "M_Leaf", None, dict(KN=1, DU=.28, SS=.55), dict(T=(.098, .125, .056))); tmat.inst("palm_leaf2", "M_Leaf", None, dict(KN=1, DU=.3, SS=.55), dict(T=(.122, .145, .064)))
m, act = build()
jobs = []
for c in ("H", "M", "G", "B", "C"):
    v = [x for x in V if x["cls"] == c]
    if not v: continue
    cam = camera(U(v[0]["pos"]), look_rot(v[0]["dir"]), v[0].get("fov", 60), RES[c][0] / float(RES[c][1]), "Cam" + c); cc = cam.camera_component
    if c != "C": cc.set_projection_mode(unreal.CameraProjectionMode.ORTHOGRAPHIC); cc.set_ortho_width(v[0]["width"] * 100)
    seq = photo_seq("Shoot_" + c, cam, v, act); w, h, spp = RES[c]
    jobs.append(dict(name=c, seq=seq, map=m, out=O, w=w, h=h, alpha=True, path=True, spp=spp, fmt="exr", linear=True, warm=6, rwarm=0, cvars={"r.PathTracing.Denoiser": 1}))
les().save_current_level(); log("ready", round(time.time() - t0, 1)); rel = keep()
render(jobs, lambda ok: (open(os.path.join(ROOT, "log", "140_done.txt"), "w").write("%s %.0f s" % (ok, time.time() - t0)), rel("shoot")))
# END
