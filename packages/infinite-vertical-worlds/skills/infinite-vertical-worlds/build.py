from pathlib import Path
import re
base=Path(__file__).parent
etalon=base.parents[1]/'ETALON'
css=(etalon/'controls.css').read_text()
markup=(etalon/'controls.html').read_text()
icons={"hook":"<path fill=\"#2b1608\" d=\"M6 1h4v7h4v5h-2v2H4v-2H2V8h4z\"/><path fill=\"#fff\" d=\"M7 2h2v8h4v3h-2v1H5v-1H3V9h2v3h2z\"/><path fill=\"#9aa8c0\" d=\"M9 8h1v4h1v1H7v-1h2z\"/>","ladder":"<path fill=\"#d9b179\" d=\"M3 1h2v14H3zM11 1h2v14h-2zM5 3h6v2H5zM5 7h6v2H5zM5 11h6v2H5z\"/>","bridge":"<path fill=\"#d9b179\" d=\"M1 5h2v9H1zM13 5h2v9h-2zM3 8h2v2H3zM5 10h6v2H5zM11 8h2v2h-2zM2 12h12v2H2zM7 9h2v3H7z\"/>","harbor":"<path fill=\"#d7e7f0\" d=\"M7 1h2v2h2v2H9v3h4v2h-2v2H9v2H7v-2H5v-2H3V8h4V5H5V3h2z\"/><path fill=\"#c59d63\" d=\"M1 14h14v1H1z\"/>","lift":"<path fill=\"#d9b179\" d=\"M2 1h2v14H2zM12 1h2v14h-2zM4 3h8v2H4zM4 12h8v2H4z\"/><path fill=\"#fff\" d=\"M7 5h2v2h2L8 10 5 7h2z\"/>","exit":"<path fill=\"#e9c587\" d=\"M2 2h8v2H4v8h6v2H2z\"/><path fill=\"#fff\" d=\"M8 6h3V4l4 4-4 4v-2H8z\"/>"}
svg=lambda s:'<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">'+s+'</svg>'
markup=re.sub(r'(<button class="tbtn atk" id="btnAtk" aria-label=")Удар(">)<svg[\s\S]*?</svg>',lambda m:m[1]+'Крюк-кошка'+m[2]+svg(icons['hook']),markup)
markup=re.sub(r'(<button class="tbtn swap" id="btnSwap" aria-label=")Сменить оружие(">)<i[^>]*></i>',lambda m:m[1]+'Действие'+m[2]+svg(icons['harbor']),markup)
assert 'Крюк-кошка' in markup and 'Сменить оружие' not in markup
html="<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover\"><title>Cascades</title><style>html,body{margin:0;overflow:hidden;background:#050607;width:100%;height:100%;overscroll-behavior:none}canvas{display:block;width:100vw;height:100dvh;touch-action:none}.tbtn:disabled,.icon-btn:disabled{opacity:.35;cursor:default}\n"+css+"</style></head><body><canvas aria-label=\"Многоуровневый мир\"></canvas>"+markup+'<script>'+'\n'.join((base/f).read_text() for f in ["world.js","traversal.js","ascii-assets.js","voyage.js","terrain.js","vertical-mechanics.js","grapple.js","architecture-construction.js","architecture-site.js","architecture-bridge.js","scene.js"])+'</script></body></html>'
(base/'demo.html').write_text(html)
(base/'play.html').write_text(html.replace('<body>','<body data-mode="play">'))
