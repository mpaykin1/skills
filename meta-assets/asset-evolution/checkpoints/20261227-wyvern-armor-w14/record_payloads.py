import pathlib as p,json,hashlib,base64
r=p.Path('recipes');j=json.loads((r/'receipt.json').read_text())
for a in j:
 a['payloadSHA']={}
 for ext in ['extras.deflate','scute14.zst','scuteSpec.zst']:
  f=r/(a['name']+'.'+ext);b=f.read_bytes();a['payloadSHA'][ext]=hashlib.sha256(b).hexdigest()
  s=base64.b64encode(b).decode()
  for stale in f.parent.glob(f.name+'.b64.part*'):stale.unlink()
  for i in range(0,len(s),52000):f.with_name(f.name+f'.b64.part{i//52000:02d}').write_text(s[i:i+52000])
 a['newMapRawSHA']=hashlib.sha256((r/(a['name']+'.scute14.raw')).read_bytes()).hexdigest()
(r/'receipt.json').write_text(json.dumps(j,indent=2))
