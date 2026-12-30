from pathlib import Path
import json,hashlib
def split(size,chosen):
 raw=Path(f'maps-{size}.bin').read_bytes();pred=Path(f'maps-{size}-pred.bin').read_bytes();m=json.load(open(f'maps-{size}-pred.json'))['modes'];N=size*size*3;ids=chosen+[i+10 for i in chosen];assert len(raw)==len(pred)==N*20 and len(m)==20
 return b''.join(raw[i*N:(i+1)*N]for i in ids),b''.join(pred[i*N:(i+1)*N]for i in ids),[m[i]for i in ids]
a,ap,am=split(128,list(range(6)));b,bp,bm=split(256,list(range(6,10)));raw=a+b;pred=ap+bp;Path('maps-hybrid.bin').write_bytes(raw);Path('maps-hybrid-pred.bin').write_bytes(pred);Path('maps-hybrid.json').write_text(json.dumps({'resolution':128,'largeResolution':256,'layers':6,'largeLayers':4,'rawBytes':len(raw),'smallBytes':len(a),'sha':hashlib.sha256(raw).hexdigest()},indent=2));Path('maps-hybrid-pred.json').write_text(json.dumps({'modes':am,'largeModes':bm,'sha':hashlib.sha256(pred).hexdigest(),'rawSHA':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)},indent=2))
