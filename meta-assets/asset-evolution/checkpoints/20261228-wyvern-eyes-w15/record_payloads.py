import pathlib,base64,json,hashlib
r=pathlib.Path('recipes');j=json.loads((r/'receipt.json').read_text())
for a in j:
 k=a['name']+'-'+a['mesh'];a['payloadSHA']={}
 for ext in ['spec.deflate','map.zst']:
  f=r/(k+'.'+ext);b=f.read_bytes();a['payloadSHA'][ext]=hashlib.sha256(b).hexdigest();s=base64.b64encode(b).decode()
  for i in range(0,len(s),52000):f.with_name(f.name+f'.b64.part{i//52000:02d}').write_text(s[i:i+52000])
(r/'receipt.json').write_text(json.dumps(j,indent=2))
