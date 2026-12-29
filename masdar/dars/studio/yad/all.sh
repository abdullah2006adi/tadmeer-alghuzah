set -e
cd /home/claude/vm
[ "$1" = track ] || { python3 glove.py 2>&1 | grep -E "^(glove|arm) |Error" ; python3 glovetex.py 2>&1 | grep -E "^(glove|arm) |Error" || true; }
OMP_NUM_THREADS=2 python3 rt_track.py >/dev/null
python3 export.py 2>&1 | tail -1; python3 poses.py
cp vm.bin vm.json tex_*.webp /home/claude/qannas/masdar/dars/assets/
cd /home/claude/qannas/masdar/dars && python3 build.py | cut -c1-40
