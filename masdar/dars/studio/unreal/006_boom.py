import importlib, os, sys, unreal
sys.path_importer_cache.clear()
import film as F
importlib.reload(F)
rel = keep()
P = "/NiagaraFluids/Templates/Gas/3D/Systems/"
P2 = "/NiagaraFluids/Templates/Gas/2D/Systems/"
o = os.path.join(OUT, "boom")
L = dict(pitch=-48, yaw=42, lux=9.0, rgb=(1.0, 0.93, 0.82))
FL = [dict(pitch=-25, yaw=-70, lux=2.2, rgb=(0.62, 0.78, 1.0)), dict(pitch=60, yaw=10, lux=1.2, rgb=(1.0, 0.85, 0.65))]
kw = dict(out=o, w=768, h=768, exposure=-1.6, light=L, fills=FL)
J = [
    F.shot("A", P + "Grid3D_Gas_DivergenceExplosion", {"ResolutionMaxAxis": 320}, cam=(-520, 0, 122), hfov=25, frames=64, fps=24, **kw),
    F.shot("A2", P + "Grid3D_Gas_DivergenceExplosion", {"ResolutionMaxAxis": 320}, cam=(0, -520, 122), look=(0, 90), hfov=25, frames=64, fps=24, **dict(kw, light=dict(L, yaw=132), fills=[dict(FL[0], yaw=20), dict(FL[1], yaw=100)])),
    F.shot("B", P + "Grid3D_Gas_Explosion", {"ResolutionMaxAxis": 400, "WorldSpaceSize": (380.0, 380.0, 640.0)}, cam=(-900, 0, 262), hfov=37, frames=64, fps=20, **kw),
    F.shot("D", P + "Grid3D_Gas_Smoke", {}, cam=(-1200, 0, 260), hfov=42, frames=168, fps=24, **dict(kw, w=512, h=512, exposure=-3.0)),
    F.shot("F", P + "Grid3D_Gas_DustExplosion", {"ResolutionMaxAxis": 320}, cam=(-520, 0, 60), hfov=30, frames=48, fps=24, **dict(kw, w=512, h=512, exposure=-0.6)),
    F.shot("M", P2 + "Grid2D_Gas_Explosion", {}, cam=(-520, 0, 170), hfov=40, frames=20, fps=120, **dict(kw, w=512, h=512)),
    F.shot("M3", P + "Grid3D_Gas_DivergenceExplosion", {"ResolutionMaxAxis": 320}, cam=(-520, 0, 100), hfov=14, frames=20, fps=120, **dict(kw, w=512, h=512, exposure=-2.4)),
    F.shot("G", P2 + "Grid2D_Gas_SmokeFire", {}, cam=(-520, 0, 60), hfov=40, frames=120, fps=24, **dict(kw, w=512, h=512, exposure=-2.0)),
]


def done(ok):
    F.pack(o)
    rel("render ok=%s" % ok)


F.render(J, done)
# END
