import importlib, os, sys, unreal
sys.path_importer_cache.clear(); importlib.invalidate_caches()
import film as F
importlib.reload(F)
rel = keep()
P = "/NiagaraFluids/Templates/Gas/3D/Systems/"
P2 = "/NiagaraFluids/Templates/Gas/2D/Systems/"
jobs = []
for k in ("Grid3D_Gas_Explosion", "Grid3D_Gas_DivergenceExplosion", "Grid3D_Gas_DustExplosion", "Grid3D_Gas_Fire", "Grid3D_Gas_Smoke", "Grid3D_MovingGridFire", "Grid3D_Gas_SimpleParticleSource"):
    print(k, F.fx_params(P + k))
    jobs.append(F.shot("L_" + k.replace("Grid3D_", ""), P + k, {"ResolutionMaxAxis": 200} if "Explosion" in k else {}, out=os.path.join(OUT, "look")))
for k in ("Grid2D_Gas_Explosion", "Grid2D_Gas_SmokeFire"):
    print(k, F.fx_params(P2 + k))
    jobs.append(F.shot("L_" + k, P2 + k, {}, out=os.path.join(OUT, "look")))
F.render(jobs, lambda ok: rel("render ok=%s" % ok))
# END
