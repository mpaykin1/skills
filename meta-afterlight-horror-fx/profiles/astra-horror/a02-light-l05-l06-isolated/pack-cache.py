import json,base64,hashlib,pathlib
r=pathlib.Path(__file__).resolve().parent;p=json.loads((r/'local-visibility-cache.json').read_text());mat=['RF rolled black wrought flange','RF oxidised iron web and clips','RF burnished fixing and puddle weld'];data=b''.join(base64.b64decode(x['encoded']) for x in p['cache']);assert len(data)==6710*3
h=2166136261
for b in data:h=((h^b)*16777619)&0xffffffff
obj={'schema':1,'parts':len(p['cache']),'vertices':sum(x['vertices'] for x in p['cache']),'directions':p['directions'],'materials':mat,'table':[[x['vertices'],*x['bind'],mat.index(x['material'])] for x in p['cache']],'data':base64.b64encode(data).decode(),'checksum':h,'sourceGeometrySHA':p['sourceGeometrySHA'],'transferSHA256':hashlib.sha256(data).hexdigest()}
(r/'canopy-transfer-cache.mjs').write_text('export const CANOPY_TRANSFER='+json.dumps(obj,separators=(',',':'))+';\n')
assert obj['sourceGeometrySHA']=='7fab12d61dfa599749b8e9a800a0ae398e3f45fa692c60a77c2d19c841335079' and obj['transferSHA256']=='25d031bc40ac0301b6dc7a04abe1e93a6be0e2d94a907d3bc445aa0db1286686'
