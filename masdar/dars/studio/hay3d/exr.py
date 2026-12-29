import OpenEXR,numpy as np
def read(p):
    with OpenEXR.File(p) as f:
        c=f.channels();k=list(c)
        if 'RGBA' in c:return c['RGBA'].pixels.astype(np.float32)
        if 'RGB' in c:return c['RGB'].pixels.astype(np.float32)
        return {n:c[n].pixels for n in k}
