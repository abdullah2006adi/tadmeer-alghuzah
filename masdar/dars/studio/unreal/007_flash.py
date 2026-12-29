import importlib, os, sys, unreal
sys.path_importer_cache.clear()
import film as F
importlib.reload(F)
rel = keep()
P = "/NiagaraFluids/Templates/Gas/3D/Systems/"
P2 = "/NiagaraFluids/Templates/Gas/2D/Systems/"
o = os.path.join(OUT, "flash")
L = dict(pitch=-48, yaw=42, lux=4.0, rgb=(1.0, 0.93, 0.82))
FL = [dict(pitch=-25, yaw=-70, lux=1.0, rgb=(0.62, 0.78, 1.0))]
kw = dict(out=o, w=1024, h=1024, light=L, fills=FL)
J = []
for i in range(3):
    J.append(F.shot("M%d" % i, P2 + "Grid2D_Gas_Explosion", {}, cam=(-520, 0, 150), hfov=36, frames=14, fps=60, exposure=-4.0, **kw))
J.append(F.shot("B2", P + "Grid3D_Gas_Explosion", {"ResolutionMaxAxis": 400, "WorldSpaceSize": (380.0, 380.0, 640.0)}, cam=(0, -900, 262), look=(0, 90), hfov=37, frames=64, fps=20, exposure=-1.6,
                **dict(kw, w=768, h=768, light=dict(L, yaw=132), fills=[dict(FL[0], yaw=20)])))
J.append(F.shot("S", P + "Grid3D_Gas_Smoke", {}, cam=(-1200, 0, 420), hfov=52, frames=260, fps=24, exposure=-3.0, **dict(kw, w=640, h=640, light=dict(L, lux=16.0))))


def done(ok):
    F.pack(o)
    rel("render ok=%s" % ok)


F.render(J, done)
# END
