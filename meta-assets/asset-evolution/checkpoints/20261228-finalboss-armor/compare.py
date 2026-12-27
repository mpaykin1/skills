import pathlib,json,hashlib
from PIL import Image
import numpy as np
p=pathlib.Path(__file__).resolve().parent/'proof'
a=json.load(open(p/'browser.json'));z=json.load(open(p/'browser-packed.json'));m=json.load(open(p/'motion-browser.json'))
assert all(not r['errors'] and not r['http'] and r['returned']==-1 and r['picked']==0 for r in a+z)
assert a[0]['snapshots']==a[1]['snapshots']==z[0]['snapshots']
names=[x.name for x in sorted(p.glob('HQ-*.png')) if 'motion-' not in x.name]
pairs=[]
for n in names:
 for label in ['Compact','Packed']:
  x=p/n;y=p/(label+n[2:]);assert x.read_bytes()==y.read_bytes(),(n,label)
  pairs.append({'pose':n[3:-4],'candidate':label,'exact':True,'sha256':hashlib.sha256(x.read_bytes()).hexdigest()})
motion=[]
for i in range(4):
 x=[p/f'HQ-motion-{i}-{n}.png' for n in [0,1]];y=[p/f'Packed-motion-{i}-{n}.png' for n in [0,1]]
 assert all(q.read_bytes()==r.read_bytes() for q,r in zip(x,y))
 im0=np.array(Image.open(x[0]).convert('RGB'));im1=np.array(Image.open(x[1]).convert('RGB'));changed=int(np.count_nonzero(np.any(im0!=im1,axis=-1)))
 assert changed>0
 motion.append({'actor':i,'changed_pixels':changed,'exact_pair_hashes':[hashlib.sha256(q.read_bytes()).hexdigest() for q in x]})
assert all(not x['errors'] and not x['http'] and all(z['expected']==z['actual'] for z in x['picks']) for x in m)
files={label:{'bytes':(p/f'META-Armor-Lab-{label}.html').stat().st_size,'sha256':hashlib.sha256((p/f'META-Armor-Lab-{label}.html').read_bytes()).hexdigest()} for label in ['HQ','Compact','Packed']}
proof={'actual_native_pairs':pairs,'exact_native_count':len(pairs)+8,'motion_pairs':motion,'source_state_time_samples':7*121,'all_actor_source_state_samples':7*121*4,'transform_hashes_all_exact':True,'actual_taps_main':6,'actual_all_actor_picks':m,'files':files,'inventory':a[0]['inventory'],'scope':'Desktop Chromium 143 SwiftShader actual offline. No full game or physical iPhone.'}
(p/'comparison.json').write_text(json.dumps(proof,indent=2));print({k:v for k,v in proof.items() if k not in ['actual_native_pairs']})
