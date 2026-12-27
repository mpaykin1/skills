from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib
from scipy.ndimage import uniform_filter
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def im(p):return np.asarray(Image.open(p).convert('RGB'))
def ssim(x,y):
 a=x.astype(float);b=y.astype(float);k=(7,7,1);mu=uniform_filter(a,k);mv=uniform_filter(b,k);q=49/48;va=q*(uniform_filter(a*a,k)-mu*mu);vb=q*(uniform_filter(b*b,k)-mv*mv);co=q*(uniform_filter(a*b,k)-mu*mv);c1=6.5025;c2=58.5225
 return float((((2*mu*mv+c1)*(2*co+c2))/((mu*mu+mv*mv+c1)*(va+vb+c2)))[3:-3,3:-3].mean())
def pair(a,b):
 x=im(a);y=im(b);d=np.abs(x.astype(np.int16)-y.astype(np.int16));return {'ssim':ssim(x,y),'mae':float(d.mean()),'maxRGBDelta':int(d.max()),'changedPixelsAtLeast3':int((np.max(d,axis=2)>=3).sum())}
def iou(a,b):
 x=im(a).max(axis=2)>127;y=im(b).max(axis=2)>127;return float((x&y).sum()/max(1,(x|y).sum()))
p=json.load(open('native-proof.json'));C=p['contract'];t=C['thresholds'];pairs=[]
for f in p['runs'][0]['frames']:
 n=f['n'];v={'frame':n,**pair('compact-'+n+'.png','hq-'+n+'.png')};ma=Path('compact-'+n+'-mask.png');mb=Path('hq-'+n+'-mask.png')
 if ma.exists() and mb.exists():v['silhouetteIoU']=iou(ma,mb)
 pairs.append(v)
source=pair('source-space-a.png','source-space-b.png');negative=pair('source-space-a.png','source-space-negative.png')
motion=pair('leaves-t0.png','leaves-t36.png')
r=p['runs'][0];H=p['runs'][1];g=r['state']['current'];B=r['state']['batch'];v=[x['geometry'] for x in r['variants']]
passPairs=all(x['ssim']>=t['minSSIM'] and x['mae']<=t['maxRGBMAE'] and x.get('silhouetteIoU',1)>=t['silhouetteIoUMin'] for x in pairs)
passSource=source['ssim']>=t['sourceSpaceMinSSIM'] and source['mae']<=t['sourceSpaceMaxMAE'] and negative['mae']>=t['sourceSpaceNegativeMAEmin']
retained=all(i['sourceHash']==i['derivedHash'] for i in g['manifest']['retained'])
valid=[g,*v,H['state']['current']];validGeo=all(not any(z[k] for k in ['nonfinite','indexErrors','uvErrors','closedBoundaryEdges','closedNonManifoldEdges']) and all(x['clear'] for x in z['doorRays']+z['missingWindowRays']) for z in valid)
rootOwned=B['rootOwnership'] and H['state']['batch']['rootOwnership'] and all(x['batch']['rootOwnership'] for x in r['variants'])
out={'scope':'actual native asset-only matched pairs; not owner reference parity or full A02 scene','frozenThresholds':t,'pairs':pairs,'minSSIM':min(x['ssim'] for x in pairs),'maxMAE':max(x['mae'] for x in pairs),'minSilhouetteIoU':min(x.get('silhouetteIoU',1) for x in pairs),'sourceSpaceTranslation':source,'sourceSpaceMutatedNegative':negative,'sourceSpacePass':passSource,'motionLeafPhase':motion,'geometryValidAllVariants':validGeo,'rootOwnershipAllVariants':rootOwned,'retainedSourceGeometryExact':retained,'compaction':B['compaction'],'sourceMeshCount':g['meshes'],'variantGeometry':[{'variant':z['manifest']['variant'],'length':z['manifest']['options']['length'],'windows':z['manifest']['options']['windows'],'roof':z['manifest']['options']['roof'],'repairDensity':z['manifest']['sourceDetail']['repairDensity'],'visiblePlates':z['manifest']['sourceDetail']['visiblePlates'],'visibleLeaves':z['manifest']['sourceDetail']['visibleLeaves'],'roofMissing':len(z['manifest']['roofMissing']),'doorClear':sum(x['clear'] for x in z['doorRays']),'windowClear':sum(x['clear'] for x in z['missingWindowRays']),'closedPanels':z['closedPanels'],'sourceHash':z['sourceHash']} for z in [g,*v]],'interaction':r['interaction'],'errors':[(x['errors'],x['HTTP']) for x in p['runs']],'files':p['files'],'assetTechnicalPass':passPairs and passSource and validGeo and rootOwned and retained and all(not x['errors'] and not x['HTTP'] for x in p['runs']) and bool(r['interaction'] and r['interaction']['returned'] and r['interaction']['dragChanged'] and r['interaction']['pinchChanged']) and motion['changedPixelsAtLeast3']>5}
Path('pixel-proof.json').write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
