import pathlib,json,struct,zstandard as z,hashlib
p=pathlib.Path('scratch');out=pathlib.Path('recipes');out.mkdir(exist_ok=True)
C=z.ZstdCompressor(level=19);C7=z.ZstdCompressor(level=7);receipts=[]
for f in sorted(p.glob('*.json')):
 s=json.loads(f.read_text());n=s['name'];b=pathlib.Path('../w15/proc-models/geometry/'+n+'-Animated-Atlas.bin').read_bytes()
 def make(mask):
  ix=[x for i,x in enumerate(s['segments']) if mask>>i&1];parts=[struct.pack('<III',0x38315457,len(b),len(ix))]+[struct.pack('<6I',x['offset'],x['oldLen'],x['count'],x['stride'],x['triLen'],x['rotLen']) for x in ix];last=0
  for x in ix:
   off=x['offset'];parts.extend([b[last:off],(p/(n+'-'+x['name']+'.tri')).read_bytes(),(p/(n+'-'+x['name']+'.rot')).read_bytes()]);last=off+x['oldLen']
  parts.append(b[last:]);return b''.join(parts)
 ranked=sorted((len(C7.compress(make(m))),m) for m in range(64))[:12]
 best=min((len(C.compress(make(m))),m) for _,m in ranked);size,mask=best;raw=make(mask);c=C.compress(raw);old=len(C.compress(b));(out/(n+'.topology.zst')).write_bytes(c)
 rec={'name':n,'oldPackedBytes':old,'newPackedBytes':size,'oldGeometryBytes':len(b),'rawTransformedBytes':len(raw),'mask':mask,'selected':[x['name'] for i,x in enumerate(s['segments']) if mask>>i&1],'sourceSHA':hashlib.sha256(b).hexdigest(),'payloadSHA':hashlib.sha256(c).hexdigest(),'rankedLevel7':ranked};receipts.append(rec);print(rec,flush=True)
json.dump(receipts,open('topology-proof.json','w'),indent=2)
