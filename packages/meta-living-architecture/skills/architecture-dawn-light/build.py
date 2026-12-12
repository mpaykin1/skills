from pathlib import Path
import json
p=Path(__file__).resolve().parent
parts=json.loads((p/'house-parts.json').read_text());entrance=json.loads((p/'entrance.json').read_text())
script=(p/'construction.js').read_text()+'\n'+(p/'dawn-light-strokes.js').read_text()+'\n'+(p/'dawn-architecture.js').read_text()+f'''\nconst parts={json.dumps(parts,separators=(',',':'))}.map(p=>({{stage:p.stage,vertices:new Float32Array(Uint8Array.from(atob(p.xyz),x=>x.charCodeAt(0)).buffer)}}));const durations={{foundation:1,walls:2,facade:4,roof:3,finish:1.5}};const stages=Object.entries(durations).map(([id,seconds])=>({{id,seconds,parts:parts.filter(p=>p.stage===id).length}}));const scene=MetaDawnArchitecture.create({{canvas:document.querySelector('canvas'),parts,center:[.2,2.70,-8.3],stages,entrance:{json.dumps(entrance)}}});globalThis.dawnArchitectureState=scene.state;'''
html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Dawn Architecture</title><style>html,body{margin:0;width:100%;height:100%;background:#000;overflow:hidden}canvas{display:block;width:100vw;height:100dvh}</style></head><body><canvas aria-label="Геометрия рассвета — строительство дома"></canvas><script>'+script+'</script></body></html>'
(p/'demo.html').write_text(html)
