from pathlib import Path
import json,base64
p=Path(__file__).parent
clip=json.loads((p/'walk.json').read_text());pages=clip.pop('pages')
art={n:'data:image/'+('jpeg' if n.endswith('.jpg') else 'png')+';base64,'+base64.b64encode((p.parent/n).read_bytes()).decode() for n in ['street.jpg','pillar.png','awning.png','depth.png']}
art.update({f'npc-{i}':v for i,v in enumerate(pages)})
scene=(p.parent/'scene.js').read_text()
assert 'const key=new Set();' in scene and '// Low, sagging cable' in scene
scene=scene.replace('const key=new Set();','const key=new Set();const pedestrians=createPedestrians(im,WALK);',1).replace('// Low, sagging cable','pedestrians.draw(g,t);\n// Low, sagging cable',1)
html='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Noir — Night Shift</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#101416}canvas{display:block;width:100dvw;height:100dvh;touch-action:none}#err{position:fixed;inset:0;display:grid;place-items:center;color:#e4d9c7;font:16px system-ui}#err[hidden]{display:none}</style><canvas id="view" aria-label="Живой ночной переулок"></canvas><div id="err" hidden>Не удалось загрузить сцену</div><script>const ART='+json.dumps(art,separators=(',',':'))+';\nconst WALK='+json.dumps(clip,separators=(',',':'))+';\n'+(p/'pedestrians.js').read_text()+'\n'+scene+'</script></html>'
(p/'demo.html').write_text(html)
