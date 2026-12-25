from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib
from scipy.ndimage import gaussian_filter
P=Path('.');sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
a=json.load(open('final-acceptance.json'));assert set(a)=={'landscape','portrait','reference'}
rawdiff={}
for n in ['front','ground','ground2','overview']:
 q=np.asarray(Image.open(f'accept-landscape-{n}.png'));r=np.asarray(Image.open(f'accept-reference-{n}.png'));rawdiff[n]=int(np.count_nonzero(np.any(q!=r,axis=-1)));assert rawdiff[n]==0
lod={}
for o in ['portrait','landscape']:
 q=np.asarray(Image.open(f'accept-{o}-front.png'));r=np.asarray(Image.open(f'accept-{o}-full.png'));s=np.asarray(Image.open(f'accept-{o}-restore.png'));assert np.array_equal(q,s)
 lod[o]={'adaptive_triangles':a[o]['views']['front']['tri'],'full_triangles':a[o]['views']['full']['tri'],'changed_pixels':int(np.count_nonzero(np.any(q!=r,axis=-1))),'mae_rgb':float(np.abs(q.astype(float)-r).mean()),'restore_pixel_exact':True}
 assert not a[o]['errs'] and not a[o]['http']
assert len(a['landscape']['taps'])==11 and all('chosen' in v for v in a['landscape']['taps'].values())
assert len(a['portrait']['taps'])==3 and all('chosen' in v for v in a['portrait']['taps'].values())
for o in ['landscape','portrait']:
 for id,t in a[o]['taps'].items():
  assert t['ret']['inspect'] is None
# Real mobile images and silhouette mask comparison, exact deployed candidate validated separately.
def ssim(a,b,mask=None):
 a=a.astype(float)/255;b=b.astype(float)/255;mg=lambda x:gaussian_filter(x,sigma=(1.5,1.5,0),truncate=3.333);x=mg(a);y=mg(b);vx=mg(a*a)-x*x;vy=mg(b*b)-y*y;xy=mg(a*b)-x*y;q=((2*x*y+.01**2)*(2*xy+.03**2))/((x*x+y*y+.01**2)*(vx+vy+.03**2))
 return float(np.mean(q[mask])) if mask is not None else float(np.mean(q))
mqa=json.load(open('mobile-trial/qa.json'));assert len(mqa)==4 and all(not x['errors'] and not x['http'] and len(x['models'])==11 for x in mqa.values())
exact=json.load(open('mobile-trial/exact-proof.json'));metrics={};motion={}
for o in ['landscape','portrait']:
 vals={}
 for n in ['front','ground','ground2','overview','mountain-17-macro','ruined-abbey-macro']:
  aa=np.asarray(Image.open(f'mobile-trial/Full-Master-{o}-{n}.png').convert('RGB'));bb=np.asarray(Image.open(f'mobile-trial/Violet-Titan-Mobile-Candidate-{o}-{n}.png').convert('RGB'));vals[n]={'ssim':ssim(aa,bb),'mae':float(np.abs(aa.astype(float)-bb).mean())}
 for n in ['mountain-17','ruined-abbey']:
  aa=np.asarray(Image.open(f'mobile-trial/Full-Master-{o}-{n}-mask.png').convert('RGB'));bb=np.asarray(Image.open(f'mobile-trial/Violet-Titan-Mobile-Candidate-{o}-{n}-mask.png').convert('RGB'));m1=aa.max(2)>127;m2=bb.max(2)>127
  q=np.asarray(Image.open(f'mobile-trial/Full-Master-{o}-{n}-macro.png').convert('RGB'));r=np.asarray(Image.open(f'mobile-trial/Violet-Titan-Mobile-Candidate-{o}-{n}-macro.png').convert('RGB'));vals[n+'-macro']['model_ssim']=ssim(q,r,m1|m2);vals[n+'-macro']['silhouette_iou']=float(np.count_nonzero(m1&m2)/np.count_nonzero(m1|m2));assert vals[n+'-macro']['model_ssim']>=.99 and vals[n+'-macro']['silhouette_iou']>=.995
 metrics[o]=vals
 aa=np.asarray(Image.open(f'mobile-trial/exact-{o}-front.png'));bb=np.asarray(Image.open(f'mobile-trial/Violet-Titan-Mobile-Candidate-{o}-front.png'));assert np.array_equal(aa,bb)
 q=np.asarray(Image.open(f'mobile-trial/exact-{o}-motion0.png'));motion[o]={}
 for t in [3,8]:
  r=np.asarray(Image.open(f'mobile-trial/exact-{o}-motion{t}.png'));motion[o][str(t)]=int(np.count_nonzero(np.any(q!=r,axis=-1)));assert motion[o][str(t)]>0
layout=json.load(open('world-layout-overgrown.json'));variants=[]
for seed in [731,2447]:
 d=json.load(open(f'variant-base-{seed}/world-layout-overgrown.json'));assert d['variant']['remaining_cross_intersections']==0 and not d['environment']['weave_asset_intersections'];variants.append({'seed':seed,'placement':d['variant'],'environment':d['environment'],'blend_sha256':sha(f'variant-base-{seed}/Unified-Violet-World-Overgrown.blend')})
cpu=json.load(open('overgrown-cpu-receipt.json'));cpu['samples']=40
for j,f in enumerate(cpu['frames']):f['file']=f'Overgrown-CPU-{j}.png';assert f['sha256']==sha('renders/'+f['file'])
ground=json.load(open('ground-render-receipt.json'));assert ground['sha256']==sha('renders/Overgrown-CPU-ground.png')
oidn=json.load(open('oidn-receipt.json'))
proof={'version':'0.1.11','scope':'original unified visual world: 8 prior architecture families + 3 prior procedural titans + original 12-tree canopy + 33 dense overgrowth groups and real irregular relief; previous other worlds/donor animations retained separately; titans static by strict owner rule','master':{'bytes':Path('Violet-Titan-World.html').stat().st_size,'sha256':sha('Violet-Titan-World.html'),'prior_exact_reference_bytes':Path('Violet-Titan-World-exact-reference.html').stat().st_size,'raw_packed_frames_pixel_diff':rawdiff,'analytic_geometry_exact':json.load(open('final-compact-proof.json')),'adaptive_lod':lod,'actual_browser':a},'mobile':{'bytes':Path('mobile-trial/Violet-Titan-Mobile-Candidate.html').stat().st_size,'sha256':sha('mobile-trial/Violet-Titan-Mobile-Candidate.html'),'geometry':{'positions':2036535,'changed_f32_paths':55991,'max_error_m':.0000152587890625,'indices':3883794,'index_mismatches':0,'no_strand_removed':True},'opaque_albedo_only':'WebP Q95 1216²; normal/ORM/emissive maps byte-preserved; path input parameter float32 and Base91; exact master retained','qa':mqa,'metrics':metrics,'exact_deployed_file':exact,'fixed_camera_environmental_motion_changed_pixels':motion},'geometry_layout':layout,'variants':variants,'variant_render_proof':json.load(open('variant-render-proof.json')),'native_cpu':cpu,'native_ground':ground,'ground_oidn_sha256':sha('renders/Overgrown-OIDN-ground.png'),'native_oidn':oidn,'gpu_status':'Two new Kaggle CUDA attempts actual T4x2, exact input hash verified, interrupted mid-render (80/96 and 21/48) with Draft Session OFF, no completed output. No third retry. Completed render frames are explicitly CPU + Intel OIDN.','limits':['No physical iPhone/WebKit or true hardware FPS.','Actual native triangle BVH cross-asset overlap and sampled ground contact tested, not exhaustive collision or gameplay.','No invented human or Titan motion, static titans in this visual demo; prior approved donor pipeline preserved separately.','Visual style remains original stylized, weaker bark microtexture and shadow realism than reference, no reference similarity claim.','Mobile max model-region SSIM threshold .99 and silhouette IoU .995 passed in selected real same-camera tests; source preservation not reference matching.']}
Path('Unified-World-Proof.json').write_text(json.dumps(proof,indent=2)+'\n');print('MASTER',proof['master']['bytes'],proof['master']['sha256'],'MOBILE',proof['mobile']['bytes'],proof['mobile']['sha256'],'proof',sha('Unified-World-Proof.json'))
