import importlib, os, sys
sys.path_importer_cache.clear()
import film as F
importlib.reload(F)
F.pack(os.path.join(OUT, "look"), 5)
# END
