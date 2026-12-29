"""Reuse unchanged earlier frozen metrics and masks; private references supplied explicitly."""
from pathlib import Path as P
import json,sys,argparse
p=argparse.ArgumentParser();p.add_argument('--metric-code',type=P,required=True);p.add_argument('--contract',type=P,required=True);p.add_argument('--reference',type=P,required=True);p.add_argument('--previous-metrics',type=P,required=True);p.add_argument('--native',type=P,required=True);p.add_argument('--out',type=P,required=True);q=p.parse_args()
sys.path.insert(0,str(q.metric_code.resolve().parent))
from visual_diagnostics import compare
contract=json.loads(q.contract.read_text());ref=q.reference
r0=compare(str(ref),str(q.native/'hero-off.png'),contract['water_regions']);r1=compare(str(ref),str(q.native/'hero-on.png'),contract['water_regions'])
original=json.loads(q.previous_metrics.read_text())['detail']
assert r0['candidate_render_sha256']==original['candidate_render_sha256'] and r0['semantic']==original['semantic']
out={'scope':'actual same frozen owner/reference ROI diagnostics; no thresholds changed; not art parity or full criteria acceptance','sourceHeroOff':r0['candidate_render_sha256'],'sourceHeroOn':r1['candidate_render_sha256'],'originalExactDiagnostic':True,'waterRegions':[]}
for v,w in zip(r0['semantic'],r1['semantic']):
 assert v['id']==w['id'] and v['reference']==w['reference']
 out['waterRegions'].append({'id':v['id'],'reference':v['reference'],'off':v['candidate'],'on':w['candidate'],'edgeDelta':w['candidate']['edge_density_0p045']-v['candidate']['edge_density_0p045'],'edgeDeficitBefore':v['reference']['edge_density_0p045']-v['candidate']['edge_density_0p045'],'edgeDeficitAfter':v['reference']['edge_density_0p045']-w['candidate']['edge_density_0p045']})
out['globalOff']=r0['global']['candidate'];out['globalOn']=r1['global']['candidate']
q.out.write_text(json.dumps(out,indent=2))
