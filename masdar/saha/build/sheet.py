import json, sys
from PIL import Image
files = json.load(open('/tmp/vm_files.json')); cols = int(sys.argv[1]) if len(sys.argv) > 1 else 2
ims = [Image.open(f) for f in files]; w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
crop = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else [0, 0, 1, 1]
cw, ch = int(w * (crop[2] - crop[0])), int(h * (crop[3] - crop[1]))
S = Image.new('RGB', (cw * cols, ch * rows))
for i, im in enumerate(ims): S.paste(im.crop((int(w * crop[0]), int(h * crop[1]), int(w * crop[0]) + cw, int(h * crop[1]) + ch)), ((i % cols) * cw, (i // cols) * ch))
S.save(sys.argv[2] if len(sys.argv) > 2 else '/home/claude/arena/shots/sheet.jpg', quality=85); print(S.size)
