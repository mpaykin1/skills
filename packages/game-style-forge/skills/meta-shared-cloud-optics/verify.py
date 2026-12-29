from pathlib import Path
from PIL import Image
import hashlib,json,numpy as np
p=Path(__file__).parent
r=json.loads((p/'native/receipt.json').read_text())
checks=[]
def ck(s,ok):
 assert ok,s
 checks.append(s)
for x in r:
 o=x['orientation'];read=lambda n:np.asarray(Image.open(p/'native'/f'{o}-{n}.png').convert('RGB')).astype('int16')
 for n,f in x['frames'].items():
  ck(o+' hash '+n,hashlib.sha256((p/'native'/f'{o}-{n}.png').read_bytes()).hexdigest()==f['sha256'])
  ck(o+' renderer '+n,f['state']['gl']==0 and f['state']['renderTarget'])
 a,b=read('off'),read('on');d=np.max(abs(a-b),axis=2)
 ck(o+' off exact',np.array_equal(a,read('off-return')))
 ck(o+' on exact',np.array_equal(b,read('reon')))
 ck(o+' fixed camera',len(set(tuple(f['state']['camera']) for f in x['frames'].values()))==1)
 ck(o+' top sky exact',np.count_nonzero(d[:max(1,d.shape[0]//12)])==0)
 for key in ('water','floor','pbr'):
  n=int(np.count_nonzero(np.max(abs(read(key+'-only')-a),axis=2)>=3))
  ck(o+' observed '+key,n==x['scopeSignificant'][key] and n>100)
 atlas=np.asarray(Image.open(p/'native'/f'{o}-atlas.png'))
 ck(o+' atlas format and shadows',atlas.shape==(128,128) and atlas.min()==51 and atlas.max()==255 and atlas.std()>20)
 ck(o+' moving and clear atlas',x['atlasMovedPixels']>0 and x['clearAtlasMin']==255)
 ck(o+' real input',x['inputMotion']>1)
 ck(o+' no runtime errors',not x['errors'] and not x['network'])
 ck(o+' shared moving clock',all(f['state']['waterTime']==f['state']['cloudTime'] for f in x['frames'].values()))
print(json.dumps({"status":"PASS_SCOPED","checks":checks,"count":len(checks)},indent=2))
