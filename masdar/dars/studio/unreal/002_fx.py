import importlib, os, sys, unreal
importlib.invalidate_caches(); sys.path_importer_cache.clear()
import film as F
importlib.reload(F)
rel = keep()
m = F.new_level("Fx01")
F.post(0.0, tone=0.0)
F.sun(-40, 150, 6.0)
fx = F.spawn(unreal.NiagaraActor, F.V(0, 0, 0), label="Fx")
c = fx.get_component_by_class(unreal.NiagaraComponent)
c.set_asset(unreal.load_asset("/NiagaraFluids/Templates/Gas/3D/Systems/Grid3D_Gas_Explosion"))
c.set_auto_activate(False)
s = unreal.load_asset("/NiagaraFluids/Templates/Gas/3D/Systems/Grid3D_Gas_Explosion")
try:
    for p in unreal.NiagaraFunctionLibrary.get_all_user_parameters(s) if hasattr(unreal.NiagaraFunctionLibrary, "get_all_user_parameters") else []:
        print("param", p)
except Exception as e:
    print(repr(e))
print([x for x in dir(unreal) if "Niagara" in x and ("Edit" in x or "Library" in x or "Sequencer" in x or "Section" in x or "Track" in x)])
print([x for x in dir(c) if "variable" in x or "param" in x or "asset" in x][:60])
o, e = fx.get_actor_bounds(False)
print("bounds", o, e)
cam = F.camera(F.V(-900, 0, 200), F.rot(0, 0), 60, 1.0)
seq = F.sequence("Fx01S", cam, 48, 24)
F.play_fx(seq, fx, 0, 48)
F.EAL.save_loaded_asset(seq)
F.les().save_current_level()
out = os.path.join(OUT, "fx01")
F.render([dict(name="exp", seq=seq, map=m, out=out, w=512, h=512, alpha=True, warm=0, rwarm=0)], lambda ok: rel("render ok=%s" % ok))
# END
