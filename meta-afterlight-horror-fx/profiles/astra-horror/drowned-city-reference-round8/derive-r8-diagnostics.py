from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image,ImageOps
from scipy.ndimage import gaussian_filter
p=Path('.');sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
art=sha('Drowned-City-Surface-Forge-compact.html')
im=Image.open('hero-on.png').convert('RGB')
thumb=im.resize((240,139),Image.Resampling.LANCZOS);thumb.save('derived-hero-thumbnail.png')
gray=ImageOps.grayscale(im);gray.save('derived-hero-grayscale.png')
a=np.asarray(gray,dtype=np.float32)/255;x=gaussian_filter(a,1.35);yy,xx=np.gradient(x);g=np.sqrt(xx*xx+yy*yy);g=gaussian_filter(g,2.2);out=np.clip(g/max(float(np.percentile(g,99)),1e-5)*255,0,255).astype('uint8');Image.fromarray(out,'L').save('derived-hero-detail-map.png')
w=json.load(open('water-native-proof-r8.json'));r=json.load(open('orbit-native-r8.json'));legacy=json.load(open('legacy-native-r8.json'));extra=json.load(open('extra-native-r8.json'))
json.dump({'artifact_sha256':art,'scope':'Actual visible runtime materials after all 24 worker jobs; absent maps recorded explicitly, not claimed complete PBR inventory','maps':w['inventory'],'legacyRoleMaps':w['legacyMaps'],'legacyMetricCoordinateAudit':w['legacyAttrs']},open('material-inventory-r8.json','w'),indent=2)
files=['architecture-reference.mjs','entry-tail.mjs','legacy-material-std08.mjs','water-optics.mjs'];lines={f:Path(f).read_text().splitlines()for f in files}
def excerpt(f,pattern):
 return [{'line':i+1,'source':x.strip()}for i,x in enumerate(lines[f])if pattern in x]
checks=[
 {'id':'A01','status':'partial','actualEvidence':excerpt('entry-tail.mjs','scene.fog=new T.FogExp2')+excerpt('entry-tail.mjs','const fog=new T.Mesh'),'gap':'Distance FogExp2 plus animated low fog planes, not physically complete volumetric height fog transport.'},
 {'id':'A02/A03','status':'needs-rework','actualEvidence':excerpt('architecture-reference.mjs','drops.push')+excerpt('architecture-reference.mjs','rpos.set('),'actualStreakCount':r['compact']['state']['architecture']['rainStreaks'],'gap':'Current bounded world line segments have independent speed/phase but no geometric roof interception or aperture-collision branch. This negative source audit is not a contact success.'},
 {'id':'A04/A05','status':'partial','actualEvidence':excerpt('architecture-reference.mjs','q.rotation.z=.012')+excerpt('architecture-reference.mjs','rooted hanging ivy cluster'),'nativeIvyPhases':extra['ivyMotion'],'gap':'Native source plant phase observed, not complete plant/cable/machine motion coverage.'},
 {'id':'A06','status':'partial','actualEvidence':excerpt('legacy-material-std08.mjs','std08Contact')[:2]+excerpt('legacy-material-std08.mjs','std08Fade')[:2],'gap':'Actual procedural static weather, screen-metric microdetail and water motion; no geometry-resolved moving runoff droplets on all surfaces.'},
 {'id':'L10/L12','status':'partial','actualEvidence':excerpt('entry-tail.mjs','kioskTransmittedGlow')+excerpt('entry-tail.mjs','localWarmLights='),'gap':'Actual point lamp and pane-local transmission-scatter approximation plus planar/ripple reflection; no computed tertiary bounce onto adjacent geometry. No physically exact glass transport.'},
 {'id':'Q05','status':'partial','actualRoute':r['compact']['state']['route'],'clockTerrain':r['compact']['state']['clockTerrainContact'],'gap':'Native sampled camera corridor and static pair support; not full every-object dynamic narrowphase.'},
 {'id':'Q06','status':'partial','actualEvidence':{k:{'frames':v['frames'],'viewport':v['spec']['vp']}for k,v in r.items()},'gap':'Discrete native motion and both orientations; not full temporal anti-aliasing or physical iPhone.'}]
json.dump({'artifact_sha256':art,'sourceSHA256':{f:sha(f)for f in files},'checks':checks,'scope':'Current exact source negative/partial audit; explicit gaps are not positive contact or full acceptance evidence.'},open('source-negative-audit-r8.json','w'),indent=2)
protected={n:{'path':'baseline/'+f,'sha256':sha('baseline/'+f)}for n,f in {'A03-Abyss':'approved-baseline-A03-pressure.html','A01-Tower-R1':'Storm-Tower-R1.html','A01-Tower-R1-HQ':'Storm-Tower-R1-HQ.html','A01-Tower-R2':'Storm-Tower-R2.html','A01-Tower-R2-HQ':'Storm-Tower-R2-HQ.html'}.items()}
json.dump({'artifact_sha256':art,'owner_scope':'User requested screenshots only once all 85 criteria verified; no owner acceptance of current exact R8 SHA. No user-facing interim screenshot or HTML.','owner_acceptance':'not-established','protected':protected},open('owner-scope-r8.json','w'),indent=2)
