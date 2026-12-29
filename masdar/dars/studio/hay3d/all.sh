#!/bin/bash
# photos -> browser files -> game.   bash all.sh [folder of the photos]
set -e
S=${1:-/mnt/user-data/uploads/UnrealProjects/StrikeStudio/Studio/out/shoot}; cd "$(dirname "$0")"
python3 bake.py "$S" | grep -v texels; python3 finish.py "$S" sheets city bills; python3 logame.py | tail -1
