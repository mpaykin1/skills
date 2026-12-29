import pathlib,json,hashlib,sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,binary_dilation,binary_erosion
p=pathlib.Path('.')
def img(n):return np.asarray(Image.open(p/('window-'+n)).convert('RGB'),dtype=np.float64)
def sha(n):return hashlib.sha256((p/('window-'+n)).read_bytes()).hexdigest()
def metric(a,b,mask=None):
 x=img(a);y=img(b);d=np.abs(x-y);mu=gaussian_filter(x,sigma=(1.5,1.5,0));nu=gaussian_filter(y,sigma=(1.5,1.5,0));v=gaussian_filter(x*x,sigma=(1.5,1.5,0))-mu*mu;w=gaussian_filter(y*y,sigma=(1.5,1.5,0))-nu*nu;c=gaussian_filter(x*y,sigma=(1.5,1.5,0))-mu*nu;ss=((2*mu*nu+6.5025)*(2*c+58.5225))/((mu*mu+nu*nu+6.5025)*(v+w+58.5225))
 if mask is None:mask=np.ones(d.shape[:2],bool)
 return {'ssim':float(ss[mask].mean()),'mae':float(d[mask].mean()),'changedPixels':int(np.any(d>0,axis=2)[mask].sum()),'pixels':int(mask.sum())}
def source_mask(n,proj):
 a=img('compact-'+n+'-on.png');b=img('compact-'+n+'-off.png');normal=img('compact-'+n+'-water-mask.png')
 H,W=a.shape[:2];expected=np.zeros((H,W),bool);changed=np.max(np.abs(a-b),axis=2)>=3;rows=[]
 for q in proj:
  x0,y0,x1,y1=q['bbox'];x0=max(0,int(np.floor(x0))-4);y0=max(0,int(np.floor(y0))-4);x1=min(W,int(np.ceil(x1))+5);y1=min(H,int(np.ceil(y1))+5)
  if x0>=x1 or y0>=y1:continue
  expected[y0:y1,x0:x1]=True;roi=changed[y0:y1,x0:x1];d=(a-b)[y0:y1,x0:x1]
  rows.append({'id':q['id'],'family':q['family'],'projectedPixels':int(roi.size),'changedPixels':int(roi.sum()),'meanPositiveRGB':np.maximum(d,0)[roi].mean(axis=0).tolist()if roi.any()else[0,0,0]})
 water=(normal[:,:,1]>205)&(normal[:,:,1]>normal[:,:,0]+55)&(normal[:,:,1]>normal[:,:,2]+55);water=binary_dilation(water,iterations=3)
 outside=changed&~(expected|water);count=int(changed.sum());ratio=float(outside.sum()/max(1,count));visible=[q for q in rows if q['changedPixels']>=2];colors=np.array([q['meanPositiveRGB']for q in visible]);variation={'families':sorted(set(q['family']for q in visible)),'redRange':[float(colors[:,0].min()),float(colors[:,0].max())]if len(colors)else[],'greenRedRange':[float((colors[:,1]/np.maximum(1e-6,colors[:,0])).min()),float((colors[:,1]/np.maximum(1e-6,colors[:,0])).max())]if len(colors)else[]}
 return {'changedPixels':count,'outsidePixels':int(outside.sum()),'outsideRatio':ratio,'windowMaskPixels':int(expected.sum()),'waterMaskPixels':int(water.sum()),'visibleRoomSources':len(visible),'visibleVariation':variation,'projectedRooms':rows,'scope':'Actual projected physical aperture bounds + actual water normal debug mask, 3 RGB threshold; no assumed global screen rectangle.'}
def negative_close():
 a=img('compact-close-on.png');b=img('compact-close-uniform.png');c=img('compact-close-off.png');m=binary_erosion((b[:,:,0]>100)&(b[:,:,0]-b[:,:,1]>20)&(b[:,:,1]-b[:,:,2]>15),iterations=3)
 l=lambda x:np.sum(x*np.array([.2126,.7152,.0722]),axis=2)
 return {'actualFlatPaneMaskPixels':int(m.sum()),'physicalStd':float(l(a)[m].std()),'uniformStd':float(l(b)[m].std()),'offStd':float(l(c)[m].std()),'physical5_95':np.percentile(l(a)[m],[5,95]).tolist(),'uniform5_95':np.percentile(l(b)[m],[5,95]).tolist(),'scope':'Same real arch window, mask from actual old negative flat pane warm pixels eroded3, no selection by candidate brightness.'}
source=json.loads((p/'city-source-geometry-audit.json').read_text());assert source['exactOriginal'] and source['exactRoomGeometry'] and source['exactAudit'] and source['matchedOriginalRNGInvocations']==source['originalRNGInvocations']
raw=json.loads((p/'window-native-proof.json').read_text());runs=raw['runs'];base=json.load(open('baseline-r15-orbit-native-r15.json'));priorWindows={x['mode']:x for x in json.load(open('baseline-r15-window-native-proof.json'))['runs']};out={}
for r in runs:
 mode=r['mode'];assert not r['errors'] and not r['external'];assert all(v['exact']and v['changed'] for v in r['pairs'].values()),r['pairs'];assert all(v.get('negativeDifferent',True)for v in r['pairs'].values())
 old=base[mode]['state'];a=dict(r['state']['architecture']);protected={'surfaceDigest':r['state']['surfaceDigest']==old['surfaceDigest'],'routeSafeActual':r['state']['route']['collisionHits']==0 and r['state']['route']['samples']==551 and r['state']['route']['minCenterDistance']>.24};protected['originalArchitecture']=a==old['architecture'];protected['otherAssetContacts']=all(r['state']['contact'][k]==base[mode]['contact'][k]for k in ['tram','kiosk','waterLevel','scope']);protected['windowReceiptExactR15']=r['state']['windows']==priorWindows[mode]['state']['windows'];protected['windowProjectionExactR15']=r['projection']==priorWindows[mode]['projection'];assert all(protected.values()),protected
 q=r['state']['windows'];records=q['roomRecords'];curtain=[v for rr in records for v in rr['contacts']['curtainAudit']];contacts={'rooms':q['rooms'],'families':q['families'],'sourceRays':q['sourceRays'],'occludedRays':q['occludedRays'],'wallClear':sum(v['contacts']['wallClear']for v in records),'wallChecks':sum(v['contacts']['wallChecks']for v in records),'wallSolid':sum(v['contacts']['wallSolid']for v in records),'rearErrorMax':max(v['contacts']['rearError'] for v in records),'sourceMaxZ':max(v['contacts']['sourceMaxZ']for v in records),'componentGapMax':max(abs(x['gap'])for v in records for x in v['contacts']['componentGaps']),'curtainTop':sum(v['topVertices']for v in curtain),'curtainSupported':sum(v['supported']for v in curtain),'curtainNonManifold':sum(v['nonManifoldEdges']for v in curtain),'sameFacadePairs':q['sameFacadeRoomPairs'],'roomOverlaps':q['roomOverlaps'],'attributeBytes':q['attributeBytes'],'floatEquivalentBytes':q['floatEquivalentBytes'],'maxQuantError':q['maxQuantError']}
 assert contacts['rooms']==23 and len(contacts['families'])==5 and contacts['wallClear']==contacts['wallChecks']==138 and contacts['wallSolid']==46 and contacts['sourceMaxZ']<-.23 and contacts['rearErrorMax']<1e-5 and contacts['componentGapMax']<.002 and contacts['curtainTop']==contacts['curtainSupported'] and contacts['curtainNonManifold']==0 and not contacts['roomOverlaps']
 out[mode]={'protected':protected,'contacts':contacts,'pairs':r['pairs'],'interaction':r['interaction']}
 if mode=='portrait':assert r['interaction'] and not r['interaction'].get('miss') and r['interaction']['returned'] and len(set(r['interaction']['frames']))>=5,r['interaction']
out['nativeLocalMasks']={n:source_mask(n,runs[0]['projection'][n])for n in ['hero','deep','close']}
assert all(v['outsidePixels']==0 and v['changedPixels']>=41 for v in out['nativeLocalMasks'].values()),out['nativeLocalMasks']
out['negativeUniformClose']=negative_close();assert out['negativeUniformClose']['actualFlatPaneMaskPixels']>500 and out['negativeUniformClose']['physicalStd']>10 and out['negativeUniformClose']['uniformStd']<3 and out['negativeUniformClose']['offStd']<5
out['nativeHQCompact']={n:metric('compact-'+n+'.png','hq-'+n+'.png')for n in ['hero','deep','close','oblique']}
out['nativeHQCompact']['minimum']=min(v['ssim']for v in out['nativeHQCompact'].values());out['nativeHQCompact']['threshold']=.995;out['nativeHQCompact']['passed']=out['nativeHQCompact']['minimum']>=.995
neg=img('compact-close-uniform.png');paneMask=binary_erosion((neg[:,:,0]>100)&(neg[:,:,0]-neg[:,:,1]>20)&(neg[:,:,1]-neg[:,:,2]>15),iterations=3)
out['nativeHQCompactPaneROI']=metric('compact-close.png','hq-close.png',paneMask)
sys.path.insert(0,'qa');from art_acceptance import source_differential
f=json.load(open('frozen-art-contract-r16.json'));masks=[]
def fsha(n):return hashlib.sha256(pathlib.Path(n).read_bytes()).hexdigest()
for q in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair']]:
 n=q['source_id'];a=source_differential('.',dict(q,fixed_camera_time_exposure=True,on={'path':'hero-on.png','sha256':fsha('hero-on.png')},off={'path':'hero-'+n+'-off.png','sha256':fsha('hero-'+n+'-off.png')}));a['reonExact']=fsha('hero-'+n+'-reon.png')==fsha('hero-on.png');masks.append(a)
out['inheritedMasks']=masks;assert all(not v['flags']and v['reonExact']for v in masks),masks
(p/'window-qa.json').write_text(json.dumps(out,indent=2))
print(json.dumps({'localMasks':{k:{a:b for a,b in v.items()if a!='projectedRooms'}for k,v in out['nativeLocalMasks'].items()},'negative':out['negativeUniformClose'],'quality':out['nativeHQCompact'],'inherited':out['inheritedMasks']},indent=2))
