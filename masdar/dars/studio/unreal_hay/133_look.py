import importlib, os, time, sys
for m in ("film", "town", "tmat", "tlevel"):
    if m in sys.modules: importlib.reload(sys.modules[m])
from tlevel import *
t0 = time.time(); m, act = build(); log("groups", sorted(act), round(time.time() - t0, 1))
cam = camera(U((2.2, 1.7, 8.2)), look_rot(fwd(.24, .1)), 74, 16 / 9.)
V_ = [((2.2, 1.7, 8.2), .24, .12), ((-2, 1.7, 3), -.75, .16), ((3, 1.7, 1), 1.45, .08), ((0, 1.7, -4), 3.0, .14), ((-6, 1.7, 0), -1.5, .16), ((2, 1.7, -9), .02, .05), ((-14, 1.7, -1), 1.5, .12), ((9, 1.7, 9), .9, .16)]
seq = photo_seq("Look_S", cam, [dict(pos=p, dir=fwd(y, q), fov=74) for p, y, q in V_]); les().save_current_level(); rel = keep()
render([dict(name="lk", seq=seq, map=m, out=os.path.join(OUT, "look6"), w=1600, h=900, alpha=False, path=True, spp=96, fmt="exr", linear=True, warm=8, rwarm=0, cvars={"r.PathTracing.Denoiser": 1})], lambda ok: (print("done", ok, time.time() - t0), rel("look")))
# END
