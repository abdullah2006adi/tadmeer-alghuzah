import os, zipfile, glob, time
O = os.path.join(OUT, "shoot"); t0 = time.time(); f = sorted(glob.glob(os.path.join(O, "K_PathTracer_*.exr"))); p = os.path.join(OUT, "shoot_k.zip")
with zipfile.ZipFile(p, "w", zipfile.ZIP_STORED) as z:
    for x in f: z.write(x, os.path.basename(x))
log("k", len(f), round(os.path.getsize(p) / 1e6, 1)); open(os.path.join(ROOT, "log", "160_done.txt"), "w").write("%.0f s" % (time.time() - t0))
# END
