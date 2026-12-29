import json, os, urllib.request
S = os.path.join(ROOT, "src", "hdri"); os.makedirs(S, exist_ok=True); UA = {"User-Agent": "StrikeStudio-film/1.0"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()
n = "kloofendal_48d_partly_cloudy_puresky"; f = json.loads(get("https://api.polyhaven.com/files/" + n)); log(list(f.keys()))
open(os.path.join(S, n + "_4k.hdr"), "wb").write(get(f["hdri"]["4k"]["hdr"]["url"])); open(os.path.join(S, n + ".jpg"), "wb").write(get(f["tonemapped"]["url"]))
for x in os.listdir(S): log(x, os.path.getsize(os.path.join(S, x)))
# END
