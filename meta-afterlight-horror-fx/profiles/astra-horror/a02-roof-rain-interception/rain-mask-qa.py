import json,sys,pathlib
sys.path.insert(0,'../drowned-city-reference-round7/qa')
from art_acceptance import source_differential,sha
f=json.load(open('../drowned-city-reference-round7/frozen-art-contract-r7.json'))
def ev(p):return {'path':p,'sha256':sha(p)}
out=[]
for q in f['source_pairs']+f['optics_pairs']:
 n=q['source_id'];a=source_differential('.',dict(q,fixed_camera_time_exposure=True,on=ev('compact-on.png'),off=ev('compact-'+n+'-off.png')));a['reonExact']=sha('compact-'+n+'-reon.png')==sha('compact-on.png');out.append(a)
assert all(not q['flags'] and q['reonExact'] for q in out)
pathlib.Path('rain-inherited-source-masks.json').write_text(json.dumps(out,indent=2))
