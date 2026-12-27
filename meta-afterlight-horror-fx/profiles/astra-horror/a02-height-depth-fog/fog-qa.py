import pathlib,json,hashlib,math,sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
p=pathlib.Path('.')
def img(n):return np.asarray(Image.open(p/n).convert('RGB'),dtype=np.float64)
def sha(n):return hashlib.sha256((p/n).read_bytes()).hexdigest()
def metric(a,b,mask=None):
 x=img(a);y=img(b);d=np.abs(x-y);mu=gaussian_filter(x,sigma=(1.5,1.5,0));nu=gaussian_filter(y,sigma=(1.5,1.5,0));v=gaussian_filter(x*x,sigma=(1.5,1.5,0))-mu*mu;w=gaussian_filter(y*y,sigma=(1.5,1.5,0))-nu*nu;c=gaussian_filter(x*y,sigma=(1.5,1.5,0))-mu*nu
 ss=((2*mu*nu+6.5025)*(2*c+58.5225))/((mu*mu+nu*nu+6.5025)*(v+w+58.5225))
 if mask is None:mask=np.ones(x.shape[:2],bool)
 return {'ssim':float(ss[mask].mean()),'mae':float(d[mask].mean()),'changedPixels':int(np.any(d>0,axis=2)[mask].sum()),'pixels':int(mask.sum())}
def smooth(a,b,x):
 f=np.clip((x-a)/(b-a),0,1);return f*f*(3-2*f)
def extinction(a,b):
 b=np.atleast_2d(b);a=np.asarray(a);d=b-a;dist=np.linalg.norm(d,axis=1);level=.225
 total=np.zeros(len(b))
 for i in range(8):
  q=a+d*((i+.5)/8);h=np.maximum(0,q[:,1]-level)
  basin=1-smooth(31,48,-q[:,2]);ground=.026*np.exp(-h/1.06)*basin
  mouth=.042*(1-smooth(4,19,np.abs(q[:,2]+29)))*np.exp(-h/1.42)
  aerial=.006*smooth(26,76,-q[:,2]);tier=0
  for z,y in zip([-33.8,-44.8,-56.1,-70.1],[.9,4.7,10,16.2]):
   tier+=(1-smooth(1,10,np.abs(q[:,2]-z)))*(1-smooth(.3,4.8,np.abs(q[:,1]-y)))*.020
  total+=.00165+ground+mouth+aerial+tier
 total*=dist/8
 near=(np.minimum(a[2],b[:,2])>-10)&(a[1]>=level)&(b[:,1]>=level)
 h0=(a[1]-level)/1.06;h1=(b[:,1]-level)/1.06;dy=h1-h0
 h=np.where(np.abs(dy)<.0001,np.exp(-.5*(h0+h1)),(np.exp(-h0)-np.exp(-h1))/np.where(abs(dy)<.0001,1,dy))
 total[near]=dist[near]*(.00165+.026*h[near]);total[b[:,1]<level-.012]=0
 return 1-np.exp(-total)
def gpu_diagnostic(n,pose):
 actual=img('compact-'+n+'-fog-debug.png');negative=img('compact-'+n+'-uniform-debug.png');geo=img('compact-'+n+'-geometry-depth.png');semantic=img('compact-'+n+'-semantic.png');H,W=actual.shape[:2];eye=np.array(pose[0]);yaw,pitch=pose[1]
 # Original renderer uses perspective 57deg vertical FOV, exact frozen pose.
 f=np.array([math.sin(yaw)*math.cos(pitch),math.sin(pitch),-math.cos(yaw)*math.cos(pitch)]);r=np.array([math.cos(yaw),0,math.sin(yaw)]);u=np.cross(r,f)
 ys,xs=np.indices((H,W));q=(2*(xs+.5)/W-1)*math.tan(math.radians(57/2))*W/H;w=(1-2*(ys+.5)/H)*math.tan(math.radians(57/2))
 ray=f[None,None,:]+r[None,None,:]*q[:,:,None]+u[None,None,:]*w[:,:,None];ray/=np.linalg.norm(ray,axis=2)[:,:,None]
 dist=actual[:,:,2]*100/255;endpoint=eye[None,None,:]+dist[:,:,None]*ray
 height=np.clip((endpoint[:,:,1]-.225)/25,0,1)*255
 viewDepth=dist*np.sum(ray*f,axis=2);expectedGeo=geo[:,:,0]*90/255
 # Geometrically independent mask: actual opaque source semantic and independent depth pass,
 # RGB-local position agreement. No selection by optical red/error.
 mask=(semantic.max(axis=2)>40)&(dist>1)&(dist<98)&(actual[:,:,1]>1)&(np.abs(actual[:,:,1]-height)<3)&(np.abs(viewDepth-expectedGeo)<.95)&(np.abs(actual[:,:,1]-negative[:,:,1])<=1)&(np.abs(actual[:,:,2]-negative[:,:,2])<=1)
 ep=endpoint[mask];pred=extinction(eye,ep)*255
 err=np.abs(actual[:,:,0][mask]-pred)
 unif=(1-np.exp(-.013*dist[mask]))*255;erru=np.abs(negative[:,:,0][mask]-unif)
 bins=[]
 for byte in range(10,100):
  m=mask&(actual[:,:,2]==byte);low=m&(endpoint[:,:,1]<2.0);high=m&(endpoint[:,:,1]>4.0)
  if low.sum()<45 or high.sum()<45:continue
  bins.append({'rangeM':byte*100/255,'lowPixels':int(low.sum()),'highPixels':int(high.sum()),'physicalLowMinusHigh':float(actual[:,:,0][low].mean()-actual[:,:,0][high].mean()),'uniformLowMinusHigh':float(negative[:,:,0][low].mean()-negative[:,:,0][high].mean())})
 return {'validatedOpaquePixels':int(mask.sum()),'predictedOpticalRedMAE':float(err.mean()),'predictedOpticalRedP95':float(np.percentile(err,95)),'uniformRedMAE':float(erru.mean()),'matchedRangeBins':bins,'scope':'Actual projected source RGB optical encoding; geometry mask uses independent actual depth pass and world-height consistency, not optical red. Approximate pixel quantization and subpixel MSAA.'}
raw=json.loads((p/'fog-native-proof.json').read_text());runs=raw['runs'];base=json.loads((p/'../drowned-city-reference-round8/orbit-native-r8.json').read_text());out={}
for r in runs:
 mode=r['mode'];assert not r['errors'] and not r['external'];assert all(v['exact'] for v in r.get('replay',{}).values());assert all(q['exact'] and q['changed'] for q in r['pairs'].values()),r['pairs']
 protected={k:r['state'][k]==base[mode]['state'][k] for k in ['route','architecture','staticBatch','cityBatch','surfaceDigest']};protected['assetContacts']=r['state']['contact']==base[mode]['contact'];assert all(protected.values()),protected
 out[mode]={'protected':protected,'nativePairs':r['pairs'],'fogRays':r['rays'],'source':r['state']['fog'],'heroFogDifferential':metric(mode+'-hero-on.png',mode+'-hero-off.png'),'uniformDifferent':r['pairs']['hero']['negativeDifferent']}
 assert r['rays'][0]['physical']>r['rays'][1]['physical']*3 and abs(r['rays'][0]['uniform']-r['rays'][1]['uniform'])<1e-12
 assert r['rays'][-1]['physical']==0 and out[mode]['uniformDifferent']
q=runs[0];out['gpuDiagnostics']={n:gpu_diagnostic(n,q['poses'][n]) for n in ['hero','roof','deep']}
assert all(v['validatedOpaquePixels']>500 and v['predictedOpticalRedMAE']<3.0 and v['uniformRedMAE']<2.5 for v in out['gpuDiagnostics'].values()),out['gpuDiagnostics']
heroBins=out['gpuDiagnostics']['hero']['matchedRangeBins']
assert len(heroBins)>=10 and min(x['physicalLowMinusHigh'] for x in heroBins)>5 and max(abs(x['uniformLowMinusHigh']) for x in heroBins)<2
out['negativeUniformDetector']={'bins':len(heroBins),'minPhysicalLowMinusHigh':min(x['physicalLowMinusHigh'] for x in heroBins),'maxAbsUniformLowMinusHigh':max(abs(x['uniformLowMinusHigh']) for x in heroBins),'pass':True}
out['nativeHQCompact']={n:metric('compact-'+n+'.png','hq-'+n+'.png') for n in ['hero','near','deep','roof','hero-phase2']}
out['nativeHQCompact']['minimum']=min(v['ssim'] for v in out['nativeHQCompact'].values());out['nativeHQCompact']['threshold']=.995;out['nativeHQCompact']['passed']=out['nativeHQCompact']['minimum']>=.995
out['nearFogDetail']=metric('compact-near-on.png','compact-near-off.png')
sys.path.insert(0,'../drowned-city-reference-round8/qa')
from art_acceptance import source_differential
f=json.load(open('../drowned-city-reference-round8/frozen-art-contract-r8.json'));masks=[]
for src in f['source_pairs']+f['optics_pairs']:
 n=src['source_id'];a=source_differential('.',dict(src,fixed_camera_time_exposure=True,on={'path':'compact-source-on.png','sha256':sha('compact-source-on.png')},off={'path':'compact-'+n+'-off.png','sha256':sha('compact-'+n+'-off.png')}));a['reonExact']=sha('compact-'+n+'-reon.png')==sha('compact-source-on.png');masks.append(a)
out['inheritedSourceMasks']=masks
assert all(not v['flags'] and v['reonExact'] for v in masks),masks
(p/'fog-qa.json').write_text(json.dumps(out,indent=2))
print(json.dumps({'gpu':out['gpuDiagnostics'],'hqCompact':out['nativeHQCompact'],'nearFogDetail':out['nearFogDetail'],'masks':masks},indent=2))
