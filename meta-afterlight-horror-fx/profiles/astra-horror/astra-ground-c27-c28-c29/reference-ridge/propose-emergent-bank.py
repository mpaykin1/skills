"""Physical third pass: restore the source scales of three contiguous, supported fallen blocks and one lips-up bent metal wreck. No image-space shader, camera, light, water, or object-cover changes."""
from pathlib import Path as P
import json,os
src=P(__file__).resolve().parent;dest=src.parent/'a02-astra-ground-g12';dest.mkdir(exist_ok=True)
manifest=json.loads((src/'repair-source-manifest.json').read_text())
for n in {*manifest['overrides'],*manifest['inheritFromOriginal'],'ground-preserved-props.part','axis-milled-floor.json','axis-physical-bed-input.json.verified.gz','frozen-photo-microregions.json','encode-native-proof.py'}:
 if n=='axis-ground-runtime.mjs':continue
 path=dest/n;path.parent.mkdir(parents=True,exist_ok=True)
 if not path.exists():path.symlink_to(src/n)
for n in ['supported-cpu-generated.mjs','audit-bank-self.py','bank-self-bvh.py','protected-final-check.py','final-full-solid.py','project-reference-anchors.py','art-reference-regions.py','check-final-wood-bed.py','native-final.cjs','final-native-metrics.py','prove-batch-visibility.py','shell-transport.generated.py','package-current-source.py','production-ground-smoke.cjs']:
 (dest/n).write_bytes((src/n).read_bytes())
s=(src/'axis-ground-runtime.mjs').read_text();key='g=makeSurface(T,kind,d,seed);let massV=0';assert s.count(key)==1
new='''g=makeSurface(T,kind,d,seed);
 // Two surviving fieldstones at the same collapse toe have different vertical bedding thicknesses (0.25–0.60m). True base footprint and support vertices do not move. One folded lip projects beyond the flooded trough. Source-specific signatures are local, and never touch the camera, water or metre scale of any other part.
 const relief=seed===15048?1.41:seed===15946?1.61:seed===11905?1.24:1.;
 if(relief!==1.){for(let i=1;i<g.ps.length;i+=3)g.ps[i]*=relief;g.height*=relief;}
 let massV=0'''
(dest/'axis-ground-runtime.mjs').write_text(s.replace(key,new))
