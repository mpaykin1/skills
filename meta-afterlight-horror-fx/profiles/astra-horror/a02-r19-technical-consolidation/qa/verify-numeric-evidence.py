"""Verify exact recorded evidence, not a replacement for live GPU or owner art review."""
from pathlib import Path
import json,hashlib,gzip,base64
ROOT=Path(__file__).resolve().parents[1];E=ROOT/'evidence'
sha=lambda b:hashlib.sha256(b).hexdigest()
index=json.loads((E/'native-receipts-index.json').read_text());raw={}
for row in index['receipts']:
 z=base64.b64decode((E/row['packedPath']).read_bytes(),validate=True);assert sha(z)==row['gzipSHA256'];b=gzip.decompress(z)
 assert sha(b)==row['rawSHA256'] and len(b)==row['rawBytes'];q=json.loads(b);assert len(q['frames'])==row['frames'] and q['status']==row['status'] and not q['errors'] and not q['network']
 raw[row['originalPath']]=b
assert sum(len(json.loads(b)['frames']) for b in raw.values())==68
review=json.loads((E/'R19-85-STRICT-REVIEW.json').read_text())
assert review['artifact_sha256']==index['artifact'] and review['reviewed']==85 and review['reviewed_observed_pass']==10 and review['reviewed_needs_rework']==75 and not review['unreviewed_ids'] and not review['ownerAcceptance']
assert len({r['id'] for r in review['reviews']})==85
assert sum(r['status']=='observed-pass' for r in review['reviews'])==10
for row in review['evidenceRefs'].values():
 b=raw[row['path']] if row['path'] in raw else (E/row['path']).read_bytes();assert sha(b)==row['sha256'] and len(b)==row['bytes']
# Verify original 14-step chain exactly, independent matched cold selected native mask pairs.
chain=json.loads(raw['native-chain-compact-landscape/receipt.json']);assert chain['chainVerified'] and len(chain['frames'])==14
for name,pin in chain['chain']:assert chain['frames'][name]['png']==pin
for name,pin in chain['chain'][:-1]: assert chain['frames']['reverse-'+name]['png']==pin
assert chain['frames']['chain-reon']['png']==chain['chain'][-1][1]
masks=json.loads((E/'R19-FROZEN-NATIVE-MASKS-AGGREGATE.json').read_text());actual=[]
for i in (1,2,3):
 q=json.loads(raw[f'native-masks{i}/receipt.json']);assert q['frames']['hero']['png']==masks['hero'] and q['artifact']==masks['artifact']
 for r in q['sourceMasks']:assert not r['flags'] and r['exactReon'];actual.append(r)
assert actual==masks['maskResults'] and len(actual)==9 and len({x['source_id'] for x in actual})==9
assert masks['all8OriginalAndWarmPassed']
# The actual selected portrait component is only a one-object Q04 scope.
for n in ('native-portrait-inspect/receipt.json','native-hq-portrait-inspect/receipt.json'):
 q=json.loads(raw[n]);assert q['hero'][0]==1.15 and q['vp']=={'width':390,'height':844}
 for t in q['inspections']:assert t['stateReturn'] and t['pixelReturn'] and t['distinct']==6
p=json.loads((E/'R19-PORTRAIT-HQ-COMPACT-ACTUAL-REVIEW.json').read_text());assert len(p['HQCompactSevenIsolatedPixelsExact'])==7 and all(p['HQCompactSevenIsolatedPixelsExact'].values())
print('EXACT NUMERIC RECEIPTS: 7, actual frames 68, chain 14, masks 9; strict review 10 scoped / 75 open; no owner art acceptance.')
