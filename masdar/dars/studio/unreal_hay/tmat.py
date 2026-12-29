"""Materials of the old quarter: real photo textures blended in the shader. Runs inside Unreal."""
import json
import os

import unreal
from film import *  # noqa: F401,F403

SRC = "D:/UnrealProjects/StrikeStudio/Studio/src"
TX, MT = G + "/Town/Tex", G + "/Town/Mat"
P = unreal.MaterialProperty
CM = unreal.CustomMaterialOutputType


def import_textures(items):
    """items: (file, asset name, srgb)"""
    tasks = []
    for f, n, s in items:
        if EAL.does_asset_exist(TX + "/" + n):
            continue
        t = unreal.AssetImportTask()
        t.filename, t.destination_path, t.destination_name = f, TX, n
        t.automated, t.replace_existing, t.save = True, True, False
        tasks.append(t)
    if tasks:
        AT.import_asset_tasks(tasks)
    k = 0
    for f, n, s in items:
        t = unreal.load_asset(TX + "/" + n)
        if not t:
            print("missing", n)
            continue
        if t.get_editor_property("srgb") != s or t.get_editor_property("compression_settings") != unreal.TextureCompressionSettings.TC_BC7:
            t.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_BC7)
            t.set_editor_property("srgb", s)
            t.set_editor_property("mip_gen_settings", unreal.TextureMipGenSettings.TMGS_FROM_TEXTURE_GROUP)
            t.set_editor_property("never_stream", True)
            k += 1
        EAL.save_loaded_asset(t, False)
    print("textures", len(items), "imported", len(tasks), "changed", k)


COMMON = """#define SMP View.MaterialTextureBilinearWrapedSampler
#define S0(T,u) T.SampleLevel(SMP,(u),0)
"""

WALL = COMMON + """float2 M=UV0; float z=WP.z/100.0; float3 m=S0(Msk,UV1).rgb; float2 ua=M*SA, ub=M*SB; float3 nz=S0(Noi,M*.23).rgb, nz2=S0(Noi,M*1.7+.3).rgb;
float3 avA=Ad.SampleLevel(SMP,ua,12).rgb, avB=Bd.SampleLevel(SMP,ub,12).rgb;
float3 a=S0(Ad,ua).rgb/avA; float3 a2=S0(Ad,ua*.37+.21).rgb/avA; a=lerp(a,a*a2,AM); a=pow(max(a,.001),AC)*TA.rgb;
float3 b=pow(max(S0(Bd,ub).rgb/avB,.001),BC)*TB.rgb; float hb=S0(Ba,ub).r;
#define DMG(uv1,mm) (S0(Msk,uv1).r+(S0(Noi,(mm)*.23).r-.5)*.24+(S0(Noi,(mm)*1.7+.3).g-.5)*.20+DB)
float dm=DMG(UV1,M)+(hb-.8)*.06; float dU=DMG(UV1-float2(0,.022*36.0/1536.0),M-float2(0,.022)); float dmg=smoothstep(.58,.605,dm), lip=smoothstep(.50,.58,dm)*(1-dmg);
float3 c=lerp(a*(1+.12*lip),b,dmg); c*=1-.6*dmg*(1-smoothstep(.58,.605,dU));
c*=lerp(.78,1.2,saturate(m.b))*lerp(.93,1.07,nz.g);
float pl=(1-smoothstep(PT.x-.012,PT.x+.012,z+(nz2.r-.5)*.03))*step(.01,PT.x)*(1-dmg)*smoothstep(.36,.43,nz.b*.75+nz2.r*.25); c=lerp(c,PC.rgb*dot(a/TA.rgb,.3333),pl*.85);
float g=saturate(m.g*(.75+.5*nz2.b)); c*=lerp(float3(1,1,1),float3(.44,.38,.31),saturate(g*GK));
float du=saturate(exp(-max(z,0)/.20)*(nz.g+.4)); c=lerp(c,float3(.43,.35,.25),du*.55);
float3 ra=S0(Aa,ua).rgb, rb=S0(Ba,ub).rgb; c*=lerp(1,lerp(ra.r,rb.r,dmg),.75);
float2 n=lerp((S0(An,ua).rg*2-1)*NA,(S0(Bn,ub).rg*2-1)*NB,dmg); n.y+=lip*.25; ONrm=normalize(float3(n,sqrt(saturate(1-dot(n,n)))+.02));
ORgh=lerp(lerp(ra.g,rb.g,dmg),1,.4); return saturate(c);"""

PROP = COMMON + """float2 uv=UV0*SC; float3 d=S0(D,uv).rgb, av=D.SampleLevel(SMP,uv,12).rgb; float3 r=pow(max(d/max(av,.01),.001),CT); float3 c=lerp(d*T.rgb,r*T.rgb,KN);
float3 a=S0(Ar,uv).rgb; float3 w=WP/100.0; float up=saturate(VN.z); float3 q=S0(Noi,(w.xy+w.z*.37)*.35).rgb, q2=S0(Noi,w.xy*1.3+w.z*1.1).rgb; c*=lerp(1,a.r,.6); c*=lerp(1,.62+.76*q2.g,VR);
float du=saturate(DU*(up*up*.95+.10)*smoothstep(.22,.78,q.r+.25*(q2.b-.5))+DU*.7*exp(-max(w.z,0)/.12)); c=lerp(c,float3(.45,.37,.265),du);
float2 n=(S0(Nm,uv).rg*2-1)*NK*(1-du*.7); n.y*=FL; ONrm=normalize(float3(n,sqrt(saturate(1-dot(n,n)))+.02)); ORgh=lerp(saturate(a.g*RM),1,du); OMet=ME*(1-du); return saturate(c);"""

CLOTH = COMMON + """float2 uv=UV0*SC; float3 d=S0(D,uv).rgb/max(D.SampleLevel(SMP,uv,12).rgb,.01); float s=smoothstep(.47,.53,abs(frac(UV0.x*ST)-.5)*2.0); float3 c=lerp(T.rgb,T2.rgb,s*step(.01,ST)); float3 w=WP/100.0; float3 q=S0(Noi,(w.xy+w.z*.6)*.5).rgb, q2=S0(Noi,(w.xy+w.z)*2.1).rgb;
c*=pow(d,.8); c=lerp(c,dot(c,.333)*float3(1.05,1,.9),.18); c*=lerp(.72,1.12,q.r); c=lerp(c,float3(.42,.35,.26),saturate(DU*(q2.g*.6+q.b*.5))); float2 n=(S0(Nm,uv).rg*2-1)*.8; ONrm=normalize(float3(n,1)); OSub=c*SS; return saturate(c);"""

DECAL = COMMON + """float4 d=D.SampleLevel(SMP,UV0,0); float3 w=WP/100.0; float2 m=float2(w.x+w.y,w.z); float3 q=S0(Noi,m*.8).rgb, q2=S0(Noi,m*3.1).rgb; float3 b=S0(Bs,m*.33).rgb/Bs.SampleLevel(SMP,m,12).rgb; float3 c=d.rgb*lerp(1,b,.35)*lerp(.8,1.12,q.r); c=lerp(c,float3(.42,.35,.26),.10+.12*q2.g);
OMsk=d.a*lerp(1.35,.55,smoothstep(.45,.85,q2.r)*step(d.a,.985)); float2 n=(S0(Nm,m*.33).rg*2-1)*.6; ONrm=normalize(float3(n,1)); return saturate(c);"""

GROUND = COMMON + """float2 p=WP.xy/100.0; float2 mu=float2((p.x+44.0)/72.0,(p.y+66.0)/84.0); float4 m=S0(Msk,mu); float3 n1=S0(Noi,p*.11).rgb, n2=S0(Noi,p*.63+.2).rgb, n3=S0(Noi,p*2.3).rgb;
#define NR(T,uv) (S0(T,uv).rgb/T.SampleLevel(SMP,uv,12).rgb)
float2 r1=mul(float2x2(.83,-.56,.56,.83),p); float3 dirt=lerp(NR(Dd,p*.48),NR(Dd,r1*.31),smoothstep(.35,.65,n1.g))*float3(.355,.272,.18); float3 sand=lerp(NR(Sd,p*.40),NR(Sd,r1*.23),smoothstep(.35,.65,n1.b))*float3(.415,.332,.23);
float2 pc=p*.25; float3 st=S0(Cd,pc).rgb; float gr=saturate((st.g-max(st.r,st.b))*9.0); st=lerp(st,dot(st,.333)*float3(1.1,1,.8),gr*.55); st=st/float3(.30,.22,.13)*float3(.36,.29,.205); float hc=S0(Ch,pc).r;
float pv=saturate((m.r-.43)*2.2+(n2.r-.5)*1.4+(hc-.45)*1.7); pv=smoothstep(.35,.62,pv); float sd=saturate(m.g*1.15+(n1.r-.5)*1.5+(n3.b-.5)*.5-(hc-.5)*.9*pv); sd=smoothstep(.42,.72,sd);
float3 c=lerp(dirt,st,pv); c=lerp(c,sand,sd*.92); c*=lerp(1.12,.80,smoothstep(.35,.7,n1.r))*lerp(.9,1.1,n2.g); c*=lerp(1,.45,saturate(m.b*(.6+.8*n2.b)));
float2 nr=lerp(lerp((S0(Dn,p*.48).rg*2-1),(S0(Cn,pc).rg*2-1)*1.25,pv),(S0(Sn,p*.40).rg*2-1)*.8,sd*.85); ONrm=normalize(float3(nr,sqrt(saturate(1-dot(nr,nr)))+.03)); c*=lerp(1,S0(Ca,pc).r,pv*(1-sd)*.8); ORgh=.95; return saturate(c);"""


def custom(mat, code, outs, x=-300, y=0):
    c = MEL.create_material_expression(mat, unreal.MaterialExpressionCustom, x, y)
    c.set_editor_property("code", code)
    c.set_editor_property("output_type", CM.CMOT_FLOAT3)
    ao = []
    for n, t in outs:
        o = unreal.CustomOutput()
        o.set_editor_property("output_name", n)
        o.set_editor_property("output_type", t)
        ao.append(o)
    c.set_editor_property("additional_outputs", ao)
    return c


def master(name, code, tex, scalars, vectors, outs, uv1=False, wp=True, vn=False, blend=None, shading=None):
    """tex: name -> default texture asset; creates /Mat/<name>"""
    p = MT + "/" + name
    if EAL.does_asset_exist(p):
        EAL.delete_asset(p)
    m = AT.create_asset(name, MT, unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("two_sided", True)
    if blend:
        m.set_editor_property("blend_mode", blend)
    if shading:
        m.set_editor_property("shading_model", shading)
    c = custom(m, code, outs)
    src = []
    y = -700
    n = MEL.create_material_expression(m, unreal.MaterialExpressionTextureCoordinate, -900, y)
    src.append(("UV0", n, ""))
    if uv1:
        n = MEL.create_material_expression(m, unreal.MaterialExpressionTextureCoordinate, -900, y + 80)
        n.set_editor_property("coordinate_index", 1)
        src.append(("UV1", n, ""))
    if wp:
        src.append(("WP", MEL.create_material_expression(m, unreal.MaterialExpressionWorldPosition, -900, y + 160), ""))
    if vn:
        src.append(("VN", MEL.create_material_expression(m, unreal.MaterialExpressionVertexNormalWS, -900, y + 240), ""))
    for k, d in tex.items():
        n = MEL.create_material_expression(m, unreal.MaterialExpressionTextureObjectParameter, -900, y)
        t = unreal.load_asset(TX + "/" + d)
        n.set_editor_property("parameter_name", k)
        n.set_editor_property("texture", t)
        n.set_editor_property("sampler_type", unreal.MaterialSamplerType.SAMPLERTYPE_COLOR if t.get_editor_property("srgb") else unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
        src.append((k, n, ""))
        y += 60
    for k, d in scalars.items():
        n = MEL.create_material_expression(m, unreal.MaterialExpressionScalarParameter, -900, y)
        n.set_editor_property("parameter_name", k)
        n.set_editor_property("default_value", float(d))
        src.append((k, n, ""))
        y += 60
    for k, d in vectors.items():
        n = MEL.create_material_expression(m, unreal.MaterialExpressionVectorParameter, -900, y)
        n.set_editor_property("parameter_name", k)
        n.set_editor_property("default_value", unreal.LinearColor(*d, 1))
        src.append((k, n, ""))
        y += 60
    ins = []
    for k, _, _ in src:
        i = unreal.CustomInput()
        i.set_editor_property("input_name", k)
        ins.append(i)
    c.set_editor_property("inputs", ins)
    for k, n, o in src:
        if not MEL.connect_material_expressions(n, o, c, k):
            print("connect failed", name, k)
    MEL.connect_material_property(c, "", P.MP_BASE_COLOR) or MEL.connect_material_property(c, "return", P.MP_BASE_COLOR) or print("base color not connected", name)
    for o, t in outs:
        pr = dict(ONrm=P.MP_NORMAL, ORgh=P.MP_ROUGHNESS, OMet=P.MP_METALLIC, OMsk=P.MP_OPACITY_MASK, OSub=P.MP_SUBSURFACE_COLOR)[o]
        MEL.connect_material_property(c, o, pr) or print("out not connected", name, o)
    MEL.recompile_material(m)
    EAL.save_loaded_asset(m)
    return m


def inst(name, parent, tex=None, sc=None, vec=None):
    p = MT + "/" + name
    i = unreal.load_asset(p) if EAL.does_asset_exist(p) else AT.create_asset(name, MT, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
    MEL.set_material_instance_parent(i, unreal.load_asset(MT + "/" + parent))
    for k, v in (tex or {}).items():
        t = unreal.load_asset(TX + "/" + v)
        MEL.set_material_instance_texture_parameter_value(i, k, t) or print("tex param", name, k, v, bool(t))
    for k, v in (sc or {}).items():
        MEL.set_material_instance_scalar_parameter_value(i, k, float(v))
    for k, v in (vec or {}).items():
        MEL.set_material_instance_vector_parameter_value(i, k, unreal.LinearColor(*v, 1))
    MEL.update_material_instance(i)
    EAL.save_loaded_asset(i)
    return i


def simple(name, rgb, rough=0.5, metal=0.0, spec=0.5, emit=None, opacity=None):
    p = MT + "/" + name
    if EAL.does_asset_exist(p):
        EAL.delete_asset(p)
    m = AT.create_asset(name, MT, unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("two_sided", True)

    def con(v, pr, y):
        e = MEL.create_material_expression(m, unreal.MaterialExpressionConstant3Vector if isinstance(v, tuple) else unreal.MaterialExpressionConstant, -300, y)
        e.set_editor_property("constant" if isinstance(v, tuple) else "r", unreal.LinearColor(*v, 1) if isinstance(v, tuple) else float(v))
        MEL.connect_material_property(e, "", pr)
    if opacity is not None:
        m.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
        try:
            m.set_editor_property("translucency_lighting_mode", unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
        except Exception as e:  # noqa: BLE001
            print(repr(e))
        con(opacity, P.MP_OPACITY, 500)
    con(tuple(rgb), P.MP_BASE_COLOR, 0)
    con(rough, P.MP_ROUGHNESS, 100)
    con(metal, P.MP_METALLIC, 200)
    con(spec, P.MP_SPECULAR, 300)
    if emit:
        con(tuple(emit), P.MP_EMISSIVE_COLOR, 400)
    MEL.recompile_material(m)
    EAL.save_loaded_asset(m)
    return m
