#!/bin/sh
# Пересобрать модели владельца в assets/models (страница получает их base64 при сборке: scripts/models_data.mjs). Нужны: python3 + numpy, npm i gltfpack.
# sh scripts/pack_models.sh GiantMist_v42.html NightForest_ref_v9.html
set -e; D=$(dirname "$0"); A="$D/../assets"; T=$(mktemp -d)
python3 - "$1" "$2" "$T" <<'PY'
import sys,re,base64
gm,nf,t=sys.argv[1:4]
s=open(gm,encoding='utf8',errors='replace').read(); m=re.search(r'<script id="model"[^>]*>([A-Za-z0-9+/=\s]+)</script>',s); open(t+'/hand.glb','wb').write(base64.b64decode(m.group(1)))
s=open(nf,encoding='utf8',errors='replace').read(); m=re.search(r'<script id="asset"[^>]*>([A-Za-z0-9+/=\s]+)</script>',s); open(t+'/scene.glb','wb').write(base64.b64decode(m.group(1)))
PY
G=npx\ gltfpack
$G -i "$T/hand.glb" -o "$A/models/giant-hand.glb" -cc -kn -km -vpf -si 0.6
$G -i "$T/hand.glb" -o "$A/models/giant-hand-lo.glb" -cc -kn -km -vpf -si 0.15
python3 "$D/nf_kit.py" "$T/scene.glb" "$T/trees.glb" tree && $G -i "$T/trees.glb" -o "$A/models/nightforest-trees.glb" -cc -kn -km -vpf -si 0.2 -sa
python3 "$D/nf_kit.py" "$T/scene.glb" "$T/stone.glb" keep,rock && $G -i "$T/stone.glb" -o "$A/models/nightforest-stone.glb" -cc -kn -km
rm -rf "$T"; echo готово
