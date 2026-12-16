from pathlib import Path
import base64
root=Path(__file__).parent
model=base64.b64encode((root/'giant_hand_v2.glb').read_bytes()).decode()
js=(root/'bundle_v38.js').read_text(encoding='utf-8').replace('</script','<\\/script')
licenses='\n'.join(p.read_text(encoding='utf-8') for p in (root/'vendor').glob('*LICENSE.txt'))
licenses+='\n'+(root/'mm_license.txt').read_text(encoding='utf-8')+'\nInigo Quilez, 2013, MIT (Voronoi node CPU adaptation)';licenses+='\n'+(root/'node_modules/three/LICENSE').read_text(encoding='utf-8')
licenses+='\n'+(root/'erosion-vendor/LICENSE').read_text(encoding='utf-8')
licenses+='\n'+(root/'Takram-LICENSE.txt').read_text(encoding='utf-8')
for module in ('n8ao','postprocessing','three-good-godrays'):
 for f in (root/'node_modules'/module).glob('LICENSE*'):licenses+='\n'+f.read_text(encoding='utf-8')
html='''<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Когти тумана</title><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#203537}canvas{display:block;width:100%;height:100dvh;touch-action:none}#status{position:fixed;top:48%;left:0;right:0;text-align:center;color:#b8d3ce;font:14px Georgia;letter-spacing:.2em;pointer-events:none}</style><canvas></canvas><div id="status">ПРОБУЖДЕНИЕ</div><script id="model" type="application/octet-stream">'''+model+'</script><script>'+js+'</script><!-- '+licenses.replace('--','—')+' --></html>'
(root/'GiantMist_v38.html').write_text(html,encoding='utf-8')
print('HTML_READY',len(html.encode()))
