import json
from pathlib import Path
d=Path('probe-data.json').read_text();f=json.dumps(Path('probe.frag').read_text());js=Path('probe.js').read_text()
html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VCT local source cache probe</title><style>html,body{margin:0;background:#000}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script>window.DATA='+d+';window.FRAG='+f+';</script><script>'+js+'</script>'
Path('private-probe.html').write_text(html)
