import json,pathlib as p,sys
src=p.Path(sys.argv[1] if len(sys.argv)>1 else 'quant85');dst=p.Path(sys.argv[2] if len(sys.argv)>2 else 'final-proc');dst.mkdir(exist_ok=True)
link=dst/'geometry'
if not link.exists():link.symlink_to(src.resolve()/'geometry',target_is_directory=True)
for f in src.glob('*.gltf'):
 j=json.loads(f.read_text())
 for m in j['materials']:
  m.pop('normalTexture',None);pbr=m.get('pbrMetallicRoughness',{});pbr.pop('baseColorTexture',None);pbr.pop('metallicRoughnessTexture',None)
 for k in ('images','textures','samplers'):j.pop(k,None)
 for k in ('extensionsUsed','extensionsRequired'):j[k]=[v for v in j[k] if v!='EXT_texture_webp']
 (dst/f.name).write_text(json.dumps(j,separators=(',',':')))
