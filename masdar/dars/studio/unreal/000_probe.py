import unreal, os
log(unreal.SystemLibrary.get_engine_version())
reg = unreal.AssetRegistryHelpers.get_asset_registry()
for root in ("/NiagaraFluids", "/Niagara"):
    n = 0
    for a in reg.get_assets_by_path(root, recursive=True):
        c = str(a.asset_class_path.asset_name)
        if c in ("NiagaraSystem", "NiagaraEmitter", "Material", "MaterialInstanceConstant", "World", "StaticMesh"):
            if root == "/Niagara" and c not in ("NiagaraSystem",):
                continue
            log(c, str(a.package_name)); n += 1
    log(root, n)
# END
