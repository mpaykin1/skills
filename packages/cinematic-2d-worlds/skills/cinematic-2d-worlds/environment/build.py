import json, base64
from pathlib import Path
p=Path(__file__).parent
art={f.stem:'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode() for f in sorted((p/'assets').glob('*.png'))}
html='''<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Ember District</title><style>html,body{margin:0;background:#071018;width:100%;height:100%;overflow:hidden}canvas{width:100%;height:100dvh;display:block;touch-action:none}#error{position:absolute;inset:35% 10%;color:#b9c8cb;font:16px system-ui}</style><canvas id="scene"></canvas><div id="error" hidden>Не удалось загрузить встроенные текстуры.</div><script>const ART='''+json.dumps(art,separators=(',',':'))+';\n'+(p/'scene.js').read_text()+'</script></html>'
(p.parent/'environment-preview.html').write_text(html, encoding='utf-8')
