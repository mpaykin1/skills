import pathlib,json,hashlib,base64,zstandard
r=pathlib.Path('recipes');rows=[]
for n in ['Ironback','Needlewing','Crownback','Reedclaw']:
 a=json.loads((r/(n+'.receipt.json')).read_text());a['payloadSHA']={}
 for ext in ['morph16.deflate','morph16-map.zst']:
  f=r/(n+'.'+ext);b=f.read_bytes();a['payloadSHA'][ext]=hashlib.sha256(b).hexdigest();s=base64.b64encode(b).decode()
  for i in range(0,len(s),52000):f.with_name(f.name+f'.b64.part{i//52000:02d}').write_text(s[i:i+52000])
  if ext.endswith('.zst'):
   raw=zstandard.ZstdDecompressor().decompress(b);assert hashlib.sha256(raw).hexdigest()==a['newRawSHA']
 assert a['payloadSHA']['morph16.deflate']==a['newSpecSHA'] and a['payloadSHA']['morph16-map.zst']==a['mapZstdSHA'];rows.append(a)
(r/'receipt.json').write_text(json.dumps(rows,indent=2))
