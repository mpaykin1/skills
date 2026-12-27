import pathlib as p,base64,hashlib,json
root=p.Path(__file__).resolve().parent
for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
 for role in ['recipe','map']:
  dst=root/(name+'.'+role+'.deflate');data=base64.b64decode((root/(dst.name+'.b64')).read_text(),validate=False);dst.write_bytes(data)
  print(dst.name,len(data),hashlib.sha256(data).hexdigest())
