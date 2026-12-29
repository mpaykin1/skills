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
w=json.load(open('water-native-proof-r15.json'));r=json.load(open('orbit-native-r15.json'));legacy=json.load(open('legacy-native-r15.json'));extra=json.load(open('extra-native-r15.json'))
json.dump({'artifact_sha256':art,'scope':'Actual visible runtime materials after all 24 worker jobs; absent maps recorded explicitly, not claimed complete PBR inventory','maps':w['inventory'],'legacyRoleMaps':w['legacyMaps'],'legacyMetricCoordinateAudit':w['legacyAttrs']},open('material-inventory-r15.json','w'),indent=2)
files=['architecture-reference.mjs','entry-tail.mjs','legacy-material-std08.mjs','water-optics.mjs','roof-rain.mjs','height-depth-fog.mjs','city-window-interior.mjs','city-hill-source.mjs','local-source-contrast.mjs'];lines={f:Path(f).read_text().splitlines()for f in files}
def excerpt(f,pattern):
 return [{'line':i+1,'source':x.strip()}for i,x in enumerate(lines[f])if pattern in x]
checks=[
 {'id':'A01','status':'partial','actualEvidence':excerpt('height-depth-fog.mjs','float metaFogDensity')+excerpt('entry-tail.mjs','installHeightDepthFog'),'actualSource':w['weather']['fog']['source'],'gap':'Metric above-water mesh and folded reflected path, independently toggled. Direct water surface air path and split reflected legs not integrated; no fully calibrated volumetric multiple scattering.'},
 {'id':'A02/A03','status':'scoped','actualEvidence':excerpt('architecture-reference.mjs','3750')+excerpt('roof-rain.mjs','function index(')+excerpt('roof-rain.mjs','lo=Math.max(stop'),'actualStreakCount':r['compact']['state']['architecture']['rainStreaks'],'actualNegativeBypass':[{ 't':x['t'],'leakage':x['p']['leakage']} for x in w['weather']['negative']],'gap':'Local static contact aperture/overhang source, excludes dynamic foliage/distant city; local light falloff approximate, no whole-world rain collision or all-surface wet accumulation.'},
 {'id':'A04/A05','status':'partial','actualEvidence':excerpt('architecture-reference.mjs','q.rotation.z=.012')+excerpt('architecture-reference.mjs','rooted hanging ivy cluster'),'nativeIvyPhases':extra['ivyMotion'],'gap':'Native source plant phase observed, not complete plant/cable/machine motion coverage.'},
 {'id':'A06','status':'partial','actualEvidence':excerpt('legacy-material-std08.mjs','std08Contact')[:2]+excerpt('legacy-material-std08.mjs','std08Fade')[:2],'gap':'Actual procedural static weather, screen-metric microdetail and water motion; no geometry-resolved moving runoff droplets on all surfaces.'},
 {'id':'L10/L12','status':'partial','actualEvidence':excerpt('entry-tail.mjs','kioskTransmittedGlow')+excerpt('entry-tail.mjs','localWarmLights=')+excerpt('entry-tail.mjs','wetBounce=createWetBounce'),'actualBounce':w.get('bounceState'),'gap':'Actual point lamp/pane-local approximation, planar/ripple reflection and one independently ray-tested local wet bounce if effective; not full BRDF/global GI or physically exact glass transport.'},
 {'id':'Q05','status':'partial','actualRoute':r['compact']['state']['route'],'clockTerrain':r['compact']['state']['clockTerrainContact'],'gap':'Native sampled camera corridor and static pair support; not full every-object dynamic narrowphase.'},
 {'id':'Q06','status':'partial','actualEvidence':{k:{'frames':v['frames'],'viewport':v['spec']['vp']}for k,v in r.items()},'gap':'Discrete native motion and both orientations; not full temporal anti-aliasing or physical iPhone.'}]
checks.append({'id':'L10 local warm','status':'scoped warm source; cold HOLD','actualSource':excerpt('local-source-contrast.mjs','function retestBlocked')+excerpt('entry-tail.mjs','installLocalSourceContrast'),'proof':w['localContrast'],'gap':'Actual local pane scatter with representative rays, no full physically exact glass; cold source explicitly not installed.'});
checks.append({'id':'C18/L11','status':'scoped physical interior/source; full visual art unaccepted','actualSource':excerpt('city-window-interior.mjs','roomDirect')[:2]+excerpt('entry-tail.mjs','cityWindowController')+excerpt('entry-tail.mjs',"startsWith('localized old room glow')"),'windowProof':json.load(open('window-qa.json'))['nativeLocalMasks'],'gap':'Physical local vertex lighting and real recessed rooms, no dynamic GI; sparse far warm count still above reference and brightness lower. Diagnostic-only old pane excluded from override views.'})
json.dump({'artifact_sha256':art,'sourceSHA256':{f:sha(f)for f in files},'checks':checks,'scope':'Current exact source negative/partial audit; explicit gaps are not positive contact or full acceptance evidence.'},open('source-negative-audit-r15.json','w'),indent=2)
protected={n:{'path':'baseline/'+f,'sha256':sha('baseline/'+f)}for n,f in {'A03-Abyss':'approved-baseline-A03-pressure.html','A01-Tower-R1':'Storm-Tower-R1.html','A01-Tower-R1-HQ':'Storm-Tower-R1-HQ.html','A01-Tower-R2':'Storm-Tower-R2.html','A01-Tower-R2-HQ':'Storm-Tower-R2-HQ.html'}.items()}
json.dump({'artifact_sha256':art,'owner_scope':'User requested screenshots only once all 85 criteria verified; no owner acceptance of current exact R15 SHA. No user-facing interim screenshot or HTML.','owner_acceptance':'not-established','protected':protected},open('owner-scope-r15.json','w'),indent=2)

water={}
for label in ('hero','near','close'):
 ordinary=Image.open(label+'-phase-1.15.png').convert('RGB')
 f=Image.open(label+'-debug-fresnel.png').convert('RGB')
 d=Image.open(label+'-debug-depth.png').convert('RGB')
 n=Image.open(label+'-debug-normal.png').convert('RGB')
 rf=Image.open(label+'-debug-refraction.png').convert('RGB')
 A=np.asarray(ordinary,dtype=np.int16);F=np.asarray(f,dtype=np.int16);D=np.asarray(d,dtype=np.int16);N=np.asarray(n,dtype=np.int16);RF=np.asarray(rf,dtype=np.int16)
 mask=(np.max(np.abs(A-F),axis=2)>4)|(np.max(np.abs(A-D),axis=2)>4)|(np.max(np.abs(A-N),axis=2)>4)
 # Actual debug-Fresnel outputs grayscale only water; restrict to its actual pixel encoding and independent changed masks.
 mask &= (np.max(F,axis=2)-np.min(F,axis=2)<=1)
 if not mask.any():raise ValueError('actual water debug mask absent '+label)
 vals=F[mask].mean(axis=1)/255.;depth=D[mask].mean(axis=1)/255.;sh=(RF[mask,:2]/255.-.5)/18
 water[label]={'waterDebugPixels':int(mask.sum()),'fresnelEncodedMean':float(vals.mean()),'fresnelEncodedP10P90':[float(np.percentile(vals,10)),float(np.percentile(vals,90))],'depthEncodedP10P90':[float(np.percentile(depth,10)),float(np.percentile(depth,90))],'refractionUVApproxMedian':np.median(np.abs(sh),axis=0).tolist(),'refractionUVApproxP90':np.percentile(np.abs(sh),90,axis=0).tolist(),'validRefractionRatio':float(np.mean(RF[mask,2]>127)),'actualFrames':{name:sha(label+'-debug-'+name+'.png')for name in ['fresnel','depth','normal','reflection','transmission','refraction']},'nativeMainSHA':sha(label+'-phase-1.15.png')}
base=json.load(open('baseline-r11-native-proof.json'));wp=json.load(open('water-native-proof-r15.json'))
json.dump({'artifact_sha256':art,'scope':'Actual shader debug diagnostics, not physically calibrated Fresnel values or full fluid solver. Source mask grayscale is native encoded framebuffer, direct across views; approximation screen-space Snell only.','views':water,'freshBaseline':{'artifact':wp['baseline']['artifactSha256'],'receivers':base['receiver']},'candidateReceiver':wp['receiver'],'nearPairs':wp['nearPairs'],'bounce':wp.get('bounce'),'allCanonicalA_B':wp['pairs']|wp['optics']},open('water-debug-metric-r15.json','w'),indent=2)
