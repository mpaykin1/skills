from pathlib import Path as P
from PIL import Image
from verified_decode import decode_batch_known,sha
import json,time,statistics,tempfile,io
base=P(__file__).resolve().parent;root=base.parent
rows=json.loads((base/'receipt.json').read_text())['rows'];reg=json.loads((base/'verified-registry.json').read_text());sources=[root/r['source'] for r in rows];expected=[Image.open(p).convert('RGBA').tobytes() for p in sources]
def basic():return [Image.open(p).convert('RGBA').tobytes() for p in sources]
def guarded():
 out=[]
 for p in sources:
  data=p.read_bytes();key=sha(data);r=reg[key];im=Image.open(io.BytesIO(data));raw=im.convert('RGBA').tobytes()
  assert list(im.size)==r['size'] and sha(raw)==r['rgbaSHA'] and sha(p.read_bytes())==key
  out.append(raw)
 return out
def blood():return [x[2] for x in decode_batch_known(sources,base/'decoder-batch',reg,copy_input=False)]
def blood_copy():return [x[2] for x in decode_batch_known(sources,base/'decoder-batch',reg,copy_input=True)]
fs={'blood_batch':blood,'blood_copy':blood_copy,'pillow_basic':basic,'pillow_guarded':guarded};tim={k:[] for k in fs}
for i in range(10):
 for k in (list(fs) if i%2==0 else list(reversed(fs))):
  t=time.perf_counter_ns();out=fs[k]();e=time.perf_counter_ns();assert out==expected;tim[k].append((e-t)/1e6)
with tempfile.TemporaryDirectory() as tmp:
 q=P(tmp)/'bad.png';q.write_bytes(sources[0].read_bytes()[:-1])
 try:decode_batch_known([sources[0],q],base/'decoder-batch',reg);raise AssertionError('unverified batch accepted')
 except ValueError: pass
med={k:statistics.median(x) for k,x in tim.items()}
r={'status':'SCOPED_PASS','sourceCount':len(sources),'totalRGBA':sum(len(x) for x in expected),'exactAll':True,'unregisteredBatchRejected':True,'mediansMs':med,'speedupBasic':med['pillow_basic']/med['blood_batch'],'speedupGuarded':med['pillow_guarded']/med['blood_batch'],'samplesMs':tim};(base/'batch-final-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
