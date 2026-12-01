from pathlib import Path
p=Path(__file__).resolve().parent
s='''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Dawn Geometry — Feline World</title><style>html,body{margin:0;width:100%;height:100%;background:#000;overflow:hidden}canvas{display:block;width:100%;height:100dvh;touch-action:none}</style></head><body><canvas aria-label="Dawn Geometry: кот бежит по миру светящихся коробок"></canvas><script>'''+(p/'runtime/dawn-light-strokes.js').read_text()+'\n'+(p/'demo.js').read_text()+'''</script></body></html>'''
(p/'demo.html').write_text(s)
