"""Exact previous payload, real geometry, packed-vs-float and old/new/restore matched image tests."""
from pathlib import Path
import re,json,hashlib,numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def payload(p):
 s=Path(p).read_text();return json.loads(re.search(r'const DATA=(\[\{.*?\}\]);\n',s).group(1)),json.loads(re.search(r'const CFG=(\{.*?\});\n',s).group(1))
pres={}
for m in ['Mobile','Master']:
 p='Violet-Titan-Bark-N'+('-Mobile' if m=='Mobile' else '')+'.html';old='mobile-rollback.html' if m=='Mobile' else 'master-rollback.html';a,b=payload(p);c,d=payload(old);assert a==c and b==d;pres[m]={'all_DATA_and_CFG_exact':True,'forest_groups':len(a),'bytes':Path(p).stat().st_size,'old_bytes':Path(old).stat().st_size,'sha256':sha(p),'rollback_sha256':sha(old)}
def arr(o,kind,name):return np.asarray(Image.open(f'N2-{o}-{kind}-{name}.png').convert('RGB'))
def ssim(a,b,mask=None):
 a=a.astype(float)/255;b=b.astype(float)/255;mg=lambda x:gaussian_filter(x,(1.5,1.5,0),truncate=3.333);x=mg(a);y=mg(b);vx=mg(a*a)-x*x;vy=mg(b*b)-y*y;xy=mg(a*b)-x*y;q=(2*x*y+.01**2)*(2*xy+.03**2)/((x*x+y*y+.01**2)*(vx+vy+.03**2));return float(np.mean(q[mask])) if mask is not None else float(q.mean())
def dif(a,b):return int(np.any(a!=b,axis=2).sum())
qa=json.load(open('N2-qa.json'));metrics={};improve={};motion={}
for o in ['landscape','portrait']:
 if not all(o+'-'+m in qa for m in ['packed','old','float']):continue
 p,f,a=(qa[o+'-'+k] for k in ['packed','float','old']);assert p['models']==f['models']==a['models'] and len(p['models'])==11;assert not any(q['err'] or q['http'] for q in [p,f,a]);assert p['touch']['tree']['hit']==f['touch']['tree']['hit']==a['touch']['tree']['hit'];assert p['touch']['terrain']==f['touch']['terrain']==a['touch']['terrain']
 for k in ['front','ground','overhead','bark','bark2','bark3','terrain']:assert p['views'][k]['tri']==f['views'][k]['tri']==a['views'][k]['tri']
 metrics[o]={};improve[o]={}
 for n in ['front','ground','overhead','bark','bark2','bark3','terrain']:
  b=arr(o,'packed',n);c=arr(o,'float',n);a0=arr(o,'old',n);m=b.mean(axis=2)<95;z=c.mean(axis=2)<95;mask=m|z;mi=float((m&z).sum()/mask.sum());mm={'ssim':ssim(b,c),'dark_region_ssim':ssim(b,c,mask),'dark_geometry_mask_iou':mi,'mean_error':float(np.abs(b.astype(float)-c).mean())};assert mm['ssim']>=.99 and mm['dark_region_ssim']>=.99 and mi>=.995,(o,n,mm);metrics[o][n]=mm
  improve[o][n]={'changed_pixels':dif(b,a0),'rgb_MAE':float(np.abs(b.astype(float)-a0).mean()),'intended_visual_change':True}
 assert dif(arr(o,'packed','bark'),arr(o,'packed','bark-restore'))==0
 improve[o]['disabled_baseline_pixel_diff']=dif(arr(o,'packed','bark-disabled'),arr(o,'old','bark'));improve[o]['restore_pixel_diff']=0
 motion[o]={str(t):dif(arr(o,'packed','motion0'),arr(o,'packed','motion'+str(t))) for t in [3,8]};assert min(motion[o].values())>0
assert len(metrics)==2
g=json.load(open('geometry-N-proof.json'));nv=json.load(open('native-bark-proof.json'));assert nv['geometry_before']==nv['geometry_after']
mask=json.load(open('contact-mask-proof.json'));assert sha('contact-mask.bin')==mask['raw_sha256']
out={'version':'0.1.13','scope':'original bark material and local actual root contact response only; all old geometry, world layout, terrain, actors and foliage payload exact; no authored human/titan motion','payload':pres,'analytic_geometry':g,'native_geometry':nv,'contact_atlas':mask,'browser':qa,'packed_float_metrics':metrics,'intentional_old_new_delta':improve,'fixed_camera_motion':motion,'native_render_receipt':json.load(open('oidn-receipt.json')),'master_actual':json.load(open('master-N-proof.json')),'limits':['No physical iPhone/WebKit/hardware FPS claim.','Shader microrelief, not claimed new geometric displacement or Eldermere parity.','Visual comparison SSIM packed vs float, not reference similarity.','Localized contact response from real projected and elevation-gated root/stone geometry, not universal ray traced WebGL shadows; physical native Cycles actual lighting.']}
if Path('oidn-inspection-receipt.json').exists():out['native_inspection_light_receipt']=json.load(open('oidn-inspection-receipt.json'))
Path('proof-N.json').write_text(json.dumps(out,indent=2));print('N PROOF',sha('proof-N.json'),'min SSIM',min(v['ssim'] for x in metrics.values() for v in x.values()),'min dark-region',min(v['dark_region_ssim'] for x in metrics.values() for v in x.values()),'min IoU',min(v['dark_geometry_mask_iou'] for x in metrics.values() for v in x.values()),'motion',motion,'actual intended differences',improve)
