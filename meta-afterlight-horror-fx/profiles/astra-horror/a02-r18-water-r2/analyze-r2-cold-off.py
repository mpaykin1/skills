"""Document actual all-OFF mismatch and confounds; do not label archived vs fresh environment as causal regression."""
from pathlib import Path
import json,zlib,hashlib,difflib
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
P=Path(__file__).resolve().parent;D=P/'proof-r2-r17off';R=P.parent/'a02-city-depth-r17'
p=json.load(open(D/'native-proof.json'));ref=json.load(open(R/'native-city-depth-on.json'));sha=lambda b:hashlib.sha256(b).hexdigest();blob=(D/'native-rgba.bin').read_bytes()
assert sha(blob)==p['archiveSHA256'];q=p['records'][0];raw=zlib.decompress(blob[q['offset']:q['offset']+q['bytes']]);assert sha(raw)==q['rgbaSHA256']
a=np.frombuffer(raw,np.uint8).reshape(q['shape'])[:,:,:3].astype(np.float64);b=np.asarray(Image.open(R/'on-hero.png').convert('RGB'),np.float64);assert sha((R/'on-hero.png').read_bytes())==ref['frames']['hero']
d=np.abs(a-b);m=d.max(2);x=gaussian_filter(a,(1.5,1.5,0));y=gaussian_filter(b,(1.5,1.5,0));v=gaussian_filter(a*a,(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,(1.5,1.5,0))-x*y
SSIM=float((((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))).mean())
fields=[('architecture','architecture'),('cityRelief','cityFacade'),('route','route'),('tramArt','tram'),('clockTerrain','clockTerrain'),('clockPier','clockPier'),('clockRubble','clockRubble'),('surfaceDigest','surface'),('asset','asset'),('windows','windows'),('legacyMaps','maps')]
protected={k:ref['state'].get(k)==p['state'].get(j)for k,j in fields}
files=['entry-head.mjs','entry-tail.mjs','water-optics.mjs','sol-vegetation.mjs','sol-collision-audit.mjs','roof-fabric.mjs','clock-forged-relief.mjs']
sources={}
for n in files:
 s=R/n;t=P/n;sources[n]={'R17_Sha256':sha(s.read_bytes())if s.exists()else None,'R2_Sha256':sha(t.read_bytes())if t.exists()else None}
old=(R/'entry-tail.mjs').read_text().splitlines();new=(P/'entry-tail.mjs').read_text().splitlines();(P/'R17-R2-entry-diff-forensics.patch').write_text('\n'.join(difflib.unified_diff(old,new,fromfile='R17/entry-tail.mjs',tofile='R2/entry-tail.mjs'))+'\n')
receipt={'status':'HOLD_ARCHIVED_BASELINE_DIFFERENCE_NOT_CAUSALLY_RESOLVED','scope':'actual R2 cold all-source OFF, compare archived R17 PNG; no claim of matching fresh renderer startup. The matched native rerun is prepared but not executed. No thresholds widened.',
 'r2Artifact':p['artifact'],'actualR2OFF':p['frames']['hero']['pngSHA256'],'archivedR17':ref['frames']['hero'],'actualPixels':{'mae':float(d.mean()),'maxChannel':int(m.max()),'changedAny':int((m>0).sum()),'changedAt3':int((m>=3).sum()),'ssim':SSIM},
 'bootstrap':{'actualErrors':p['errors'],'network':p['network'],'readyMs':p['readyMs'],'finalRepeatExact':p['finalExact'],'meshStateFlags':{'roof':p['state']['roof']['enabled'],'clock':p['state']['clockArt']['enabled'],'vegetation':p['state']['sol']['enabled'],'waterEnvelope':p['state']['water']['waveEnvelopeM']}},
 'protectedArchivedFieldsExactlyEqual':protected,'sourceHashes':sources,
 'causalUnknown':['R17 archive startup froze actual preview pose before final map callbacks; R2 all-OFF probe disabled RAF and froze only once final maps were ready. Fresh process-matched baseline required.',
 'SOL originally retained original materials/visibility in set(false); receiver variants and geometry attributes are created before map finalization even with OFF, so actual source material inventories and batch receipts require matched check.',
 'R2 mirror attaches reflected DepthTexture even in OFF. It may alter actual mirrored depth precision and pass scheduling; if fresh R17 and pre-water R18 exact but R2 off differs, isolate this water renderer path. Do not declare cause by source inspection alone.',
 'Most visible differences are on stone, roof and rail edges, not purely open water. Existing protected geometry/maps/state fields equal; no justification to widen exactness.'],
 'matchedNext':'verify-r2-matched-baseline.cjs. Two real independent contexts in a single Chromium process, old previewReady→pose→ready→pose. Optional third pre-water R18 only with explicit request.'}
(P/'R18-WATER-R2-COLD-OFF-NEGATIVE.json').write_text(json.dumps(receipt,indent=2));print(receipt['actualPixels'],protected,receipt['bootstrap'])
