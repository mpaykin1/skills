import hashlib,json,pathlib,sys
root=pathlib.Path(__file__).resolve().parents[1];three=(root.parent/'source-derived/payload-0.bin').read_text();core=(root/'src/forest-core.js').read_text();view=(root/'src/viewer.js').read_text();data=(root/'src/source-forest.json').read_text()
raw=json.loads(data)
def rounded(v):
 if isinstance(v,float):return round(v,4)
 if isinstance(v,list):return [rounded(x) for x in v]
 if isinstance(v,dict):return {k:rounded(x) for k,x in v.items()}
 return v
compact_data=json.dumps(rounded(raw),separators=(',',':'))
assert '</script' not in three.lower();assert '</script' not in core.lower();assert '</script' not in view.lower()
for mode in ('HQ','Compact'):
 payload=data if mode=='HQ' else compact_data
 page=f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><title>Violet SOL-05 — {mode}</title><style>html,body{{margin:0;width:100%;height:100%;overflow:hidden;background:#121c1c;color:#dfddc4;font:12px system-ui}}#stage{{position:absolute;inset:0}}aside{{position:absolute;left:12px;bottom:12px;padding:10px;background:#14201bd9;border:1px solid #84958166;max-width:220px}}nav{{display:flex;gap:3px;margin-top:7px}}button{{background:#31443b;color:#ede5c9;border:1px solid #789080;padding:5px 7px;cursor:pointer}}small{{opacity:.8}}</style><div id="stage"></div><aside><b>VIOLET / ЛЕС • SOL-05</b><br><small>6 форм · исходная геометрия Violet5<br>Мышь: вращение · колесо: масштаб</small><nav><button data-view="0">С</button><button data-view="1">В</button><button data-view="2">Ю</button><button data-view="3">З</button><button data-view="4">↑</button><button data-view="5">↓</button><button id="pause">Ⅱ</button></nav><small>seed: 42871 · {mode}</small></aside><script>{three}</script><script>window.VIOLET_FOREST_DATA={payload};</script><script>{core}</script><script>{view}</script></html>'''
 path=root/f'Violet-Forest-SOL05-{mode}.html';path.write_text(page);print(path.name,len(page.encode()),hashlib.sha256(page.encode()).hexdigest())
