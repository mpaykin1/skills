import json,hashlib,math,re,numpy as np
from pathlib import Path
from scipy.ndimage import gaussian_filter
from PIL import Image
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def ssim(a,b):
 a=a.astype(float)/255;b=b.astype(float)/255;mg=lambda x:gaussian_filter(x,(1.5,1.5,0),truncate=3.333);x=mg(a);y=mg(b);vx=mg(a*a)-x*x;vy=mg(b*b)-y*y;xy=mg(a*b)-x*y;return float(np.mean((2*x*y+.01**2)*(2*xy+.03**2)/((x*x+y*y+.01**2)*(vx+vy+.03**2))))
def audit(q):
 g=q['grid'];N=g['N'];S=g['S'];nx=g['NX']*N;ny=g['NY']*N;H=np.array(q['height_samples']).reshape(ny+1,nx+1)
 def topology(ids):
  t=np.array(ids).reshape(-1,3);x=t%(N+1);y=t//(N+1);area=(x[:,1]-x[:,0])*(y[:,2]-y[:,0])-(y[:,1]-y[:,0])*(x[:,2]-x[:,0]);assert np.min(area)>0 and area.sum()==2*N*N;ed=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),axis=1);e,c=np.unique(ed,axis=0,return_counts=True);assert max(c)<=2;return e[c==1]
 assert np.array_equal(topology(q['high_index']),topology(q['low_index']))
 lo=np.array(q['low_index']).reshape(-1,3);hi=np.array(q['high_index']).reshape(-1,3);x=lo%(N+1);y=lo//(N+1);a=[];w=[]
 def mappts(X,Y):
  X=np.asarray(X)[:,None];Y=np.asarray(Y)[:,None];den=(y[:,1]-y[:,2])*(x[:,0]-x[:,2])+(x[:,2]-x[:,1])*(y[:,0]-y[:,2]);u=((y[:,1]-y[:,2])*(X-x[:,2])+(x[:,2]-x[:,1])*(Y-y[:,2]))/den;v=((y[:,2]-y[:,0])*(X-x[:,2])+(x[:,0]-x[:,2])*(Y-y[:,2]))/den;z=1-u-v;valid=np.minimum(np.minimum(u,v),z)>=-1e-7;assert valid.any(axis=1).all();j=valid.argmax(axis=1);ii=np.arange(len(j));return lo[j],np.stack([u[ii,j],v[ii,j],z[ii,j]],axis=1)
 v=np.arange((N+1)**2);vm,vw=mappts(v%(N+1),v//(N+1));CF=json.load(open('conforming.json'));coords=np.array(CF['coords']);ct=np.array(CF['index']).reshape(-1,3);weights=CF['weights'];hiIds=np.array([a[0] for a in weights]);hiW=np.array([a[1] for a in weights]);loIds=np.array([a[2] for a in weights]);loW=np.array([a[3] for a in weights]);cx=coords[ct][:,:,0].mean(axis=1);cy=coords[ct][:,:,1].mean(axis=1);cm,cw=mappts(cx,cy)
 # high original planes at centroid: regular grid diagonal orientation
 xx=np.minimum(N-1,np.floor(cx).astype(int));yy=np.minimum(N-1,np.floor(cy).astype(int));u=cx-xx;v0=cy-yy;a=yy*(N+1)+xx;b=a+1;c=b+N+1;d=a+N+1
 seam=0.;res=0.;rms=[];near=0.
 for j in range(g['NY']):
  for i in range(g['NX']):
   h=H[j*N:j*N+N+1,i*N:i*N+N+1].ravel();l=(h[loIds]*loW).sum(axis=1);high=(h[hiIds]*hiW).sum(axis=1);border=(coords[:,0]==0)|(coords[:,0]==N)|(coords[:,1]==0)|(coords[:,1]==N);seam=max(seam,float(np.max(np.abs(l[border]-high[border]))));r=np.abs(l[ct].mean(axis=1)-(h[cm]*cw).sum(axis=1));res=max(res,float(r.max()));rms.append(float(np.mean(r*r)));ref=np.where(v0<=u,h[a]*(1-u)+h[b]*(u-v0)+h[c]*v0,h[a]*(1-v0)+h[c]*u+h[d]*(v0-u));near=max(near,float(np.abs(high[ct].mean(axis=1)-ref).max()))
 assert seam<1e-8 and res<1e-8 and near<1e-8,(seam,res,near)
 return {'seed':q['seed'],'bounds':q['stats'],'max_boundary_height_error_m':seam,'morph_switch_centroid_max_m':res,'rms_morph_switch_centroid_m':math.sqrt(np.mean(rms)),'near_original_surface_centroid_max_m':near,'transition_triangles_per_tile':CF['triangles'],'height_sha256':hashlib.sha256(H.tobytes()).hexdigest()}
variants=[audit(json.load(open(f))) for f in sorted(Path('.').glob('seed-*/terrain-config.json'))];assert len({a['height_sha256'] for a in variants})==3
def payload(p):
 s=Path(p).read_text();return json.loads(re.search(r'const DATA=(\[\{.*?\}\]);\n',s).group(1)),json.loads(re.search(r'const CFG=(\{.*?\});\n',s).group(1))
pres={}
for k in ['Mobile','Master']:
 a,b=payload('mobile-rollback.html' if k=='Mobile' else 'master-rollback.html');c,d=payload('Violet-Titan-Terrain-M'+('-Mobile' if k=='Mobile' else '')+'.html');assert [x for x in a if x['kind']!='ground']==c;assert all(b[x]==d[x] for x in ['titans','maps','buildMaps','layout','environment']);pres[k]={'all_original_nonterrain_payloads_equal':True,'untouched_forest_groups':len(c),'titans':len(d['titans']),'building_maps':len(d['buildMaps']),'bytes':Path('Violet-Titan-Terrain-M'+('-Mobile' if k=='Mobile' else '')+'.html').stat().st_size,'sha256':sha('Violet-Titan-Terrain-M'+('-Mobile' if k=='Mobile' else '')+'.html')}
out={'variants':variants,'payload_preservation':pres,'native':json.load(open('native-proof.json'))}
if Path('terrain-M5-acceptance.json').exists():
 qa=json.load(open('terrain-M5-acceptance.json'));out['actual_browser']=qa;metrics={}
 for o,v in qa.items():
  metrics[o]={}
  for name,nm in [('front','full'),('macro','macro-full'),('overhead','overhead-full')]:
   a=np.array(Image.open(f'M5-{o}-{name}.png').convert('RGB'));b=np.array(Image.open(f'M5-{o}-{nm}.png').convert('RGB'));m=a.mean(axis=2)<95;n=b.mean(axis=2)<95;mi=float((m&n).sum()/(m|n).sum());z={'ssim':ssim(a,b),'dark_geometry_mask_iou':mi,'pixel_change':int(np.any(a!=b,axis=2).sum()),'mean_error':float(np.abs(a.astype(float)-b).mean())};assert z['ssim']>=.99 and mi>=.995,z;metrics[o][name]=z
 out['metrics']=metrics
if Path('M5-motion-proof.json').exists():
 out['fixed_camera_motion']=json.load(open('M5-motion-proof.json'));out['fixed_camera_motion_pixels']={}
 for o,v in out['fixed_camera_motion'].items():
  assert v['hit'] and not v['err'] and not v['http'];assert len(v['motion'])==3
  a=np.array(Image.open(f'M5-motion-{o}-motion0.png').convert('RGB'))
  out['fixed_camera_motion_pixels'][o]={str(t):int(np.any(a!=np.array(Image.open(f'M5-motion-{o}-motion{t}.png').convert('RGB')),axis=2).sum()) for t in [3,8]}
  assert min(out['fixed_camera_motion_pixels'][o].values())>0
Path('proof-M.json').write_text(json.dumps(out,indent=2));print(json.dumps({'variants':variants,'preservation':pres,'metrics':out.get('metrics')},indent=1))
