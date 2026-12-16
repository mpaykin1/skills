from pathlib import Path
import base64
p=Path(__file__).parent
assets=p/'node_modules/@takram/three-atmosphere/assets'
html='<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block}</style><canvas></canvas>'
for n in ('transmittance','irradiance','scattering','higher_order_scattering'):
 html+='<script type="application/octet-stream" id="'+n+'">'+base64.b64encode((assets/(n+'.bin')).read_bytes()).decode()+'</script>'
html+='<script>'+(p/'bundle_cycle_bake.js').read_text(encoding='utf8').replace('</script','<\\/script')+'</script>'
(p/'takram_cycle_bake.html').write_text(html,encoding='utf8')
