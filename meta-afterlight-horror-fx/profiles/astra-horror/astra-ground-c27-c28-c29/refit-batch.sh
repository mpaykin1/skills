set -e
blender -b -t 1 --factory-startup -P carve-fittings.py > carve.log 2>&1
blender -b -t 1 --factory-startup -P repair-cut-surface.py > fixture-clean.log 2>&1
python stitch-fittings.py
python pack-fittings.py > fixture-pack.log
python build.py > build-fitted.log 2>&1
