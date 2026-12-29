import json, os, urllib.request
OUTD = os.path.join(ROOT, "src"); os.makedirs(OUTD, exist_ok=True)
def get(u):
    r = urllib.request.Request(u, headers={"User-Agent": "StrikeStudio-film/1.0"})
    return urllib.request.urlopen(r, timeout=60).read()
res = {}
for t in ("textures", "models"):
    d = json.loads(get("https://api.polyhaven.com/assets?t=" + t))
    res[t] = {k: [v.get("categories", []), v.get("tags", [])[:8], v.get("dimensions"), v.get("polycount")] for k, v in d.items()}
    log(t, len(d))
json.dump(res, open(os.path.join(OUTD, "ph_list.json"), "w"))
# END
