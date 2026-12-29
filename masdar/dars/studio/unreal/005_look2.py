import importlib, os, sys, unreal
sys.path_importer_cache.clear()
import film as F
importlib.reload(F)
rel = keep()
P = "/NiagaraFluids/Templates/Gas/3D/Systems/"
P2 = "/NiagaraFluids/Templates/Gas/2D/Systems/"
o = os.path.join(OUT, "look2")
# defaults of the exposed settings
tmp = F.spawn(unreal.NiagaraActor, label="Probe")
c = tmp.get_component_by_class(unreal.NiagaraComponent)
for k in ("Grid3D_Gas_Explosion", "Grid3D_Gas_DivergenceExplosion", "Grid3D_Gas_DustExplosion", "Grid3D_Gas_Fire", "Grid3D_Gas_Smoke", "Grid3D_Gas_SimpleParticleSource"):
    c.set_asset(unreal.load_asset(P + k))
    r = [k]
    for n in ("WorldSpaceSize", "SourceOffset"):
        try:
            r.append((n, str(c.get_variable_vec3(n))))
        except Exception as e:
            r.append(repr(e)[:80])
    r.append(str(c.get_variable_int("ResolutionMaxAxis")))
    print(r)
F.eas().destroy_actor(tmp)
fill = None
kw = dict(out=o, w=512, h=512, fps=24, exposure=-1.0)
J = [
    F.shot("A1", P + "Grid3D_Gas_DivergenceExplosion", {"ResolutionMaxAxis": 256}, cam=(-520, 0, 118), hfov=22, frames=64, **kw),
    F.shot("B1", P + "Grid3D_Gas_Explosion", {"ResolutionMaxAxis": 256, "WorldSpaceSize": (340.0, 340.0, 520.0)}, cam=(-900, 0, 170), hfov=36, frames=64, **kw),
    F.shot("C1", P + "Grid3D_Gas_Fire", {}, cam=(-1200, 0, 100), hfov=40, frames=64, **kw),
    F.shot("D1", P + "Grid3D_Gas_Smoke", {}, cam=(-1200, 0, 100), hfov=40, frames=64, **kw),
    F.shot("E1", P + "Grid3D_Gas_SimpleParticleSource", {}, cam=(-1200, 0, 100), hfov=40, frames=64, **kw),
    F.shot("F1", P + "Grid3D_Gas_DustExplosion", {"ResolutionMaxAxis": 256}, cam=(-520, 0, 40), hfov=26, frames=48, **kw),
]


def done(ok):
    F.pack(o, 9)
    rel("render ok=%s" % ok)


F.render(J, done)
# END
