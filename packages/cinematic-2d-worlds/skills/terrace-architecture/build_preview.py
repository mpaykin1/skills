from pathlib import Path
import json,base64
p=Path(__file__).parent
paths=list((p.parent/'cinematic-2d-worlds/environment/assets').glob('*.png'))+[p/'assets/balcony-foliage.png']
art={f.stem:'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode() for f in sorted(paths)}
html='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Terrace</title><style>html,body{margin:0;background:#071018;width:100%;height:100%;overflow:hidden}canvas{width:100%;height:100dvh;display:block;touch-action:none}#error{position:absolute;inset:35% 10%;color:#b9c8cb;font:16px system-ui}</style><canvas id="scene"></canvas><div id="error" hidden>Не удалось загрузить встроенные текстуры.</div><script>const ART='+json.dumps(art,separators=(',',':'))+';\nconst BALCONY='+(p/'assets/balcony-geometry.json').read_text()+';\n'+(p/'balcony.js').read_text()+'\n'+(p/'scene.js').read_text()+'</script></html>'
(p/'demo.html').write_text(html)
