"""Produce a numeric, image-free receipt from the actual browser captures."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('proof', type=Path)
parser.add_argument('--reference', type=Path)
parser.add_argument('--baseline-hq', type=Path)
parser.add_argument('--baseline-compact', type=Path)
parser.add_argument('--parent-receipt',type=Path, help='Only standalone exact #414 donor; compare against its pinned native ON PNG hashes.')
parser.add_argument('--require-complete', action='store_true')
args = parser.parse_args()
scene = Path(__file__).resolve().parent
proof = args.proof
contract = json.loads((scene/'frozen-art-contract-r16.json').read_text())

def receipt(folder, name='water.json'):
    p = proof/folder/name
    return json.loads(p.read_text()) if p.exists() else {}

def rgb(folder, name):
    p = proof/folder/(name+'.png')
    return np.asarray(Image.open(p).convert('RGB'),dtype=np.int16) if p.exists() else None

def delta(a,b):
    if a is None or b is None:
        return None
    d = np.abs(a-b)
    return {'changed':int(np.count_nonzero(d.max(2))), 'meanAbsRGB':float(d.mean()), 'maxChannelDelta':int(d.max())}

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

def ab(a,b):
    if a is None or b is None:
        return None
    d = a-b
    mask = np.abs(d).max(2)>=2
    if not mask.any():
        return {'changedAtTwo':0,'positiveWarm':0,'brightened':0,'darkened':0}
    y,x = np.where(mask)
    return {'changedAtTwo':int(mask.sum()),'positiveWarm':int(np.sum(mask & (d[:,:,0]>d[:,:,2]+1))),
            'brightened':int(np.sum(mask & (d.mean(2)>0))),'darkened':int(np.sum(mask & (d.mean(2)<0))),
            'changeCenter':[float(x.mean()/a.shape[1]),float(y.mean()/a.shape[0])]}

def light_mask(folder, pair):
    name = pair['source_id']
    a,b=rgb(folder,'on'),rgb(folder,'mask-'+name+'-off')
    if a is None or b is None:
        return None
    h,w=a.shape[:2]
    x=(np.arange(w)+.5)/w
    y=((np.arange(h)+.5)/h)[:,None]
    roi=np.zeros((h,w),dtype=bool)
    for x0,y0,x1,y1 in pair['intended_masks']:
        roi|=(x>=x0)&(x<=x1)&(y>=y0)&(y<=y1)
    mask=np.abs(a-b).max(2)>=3
    count=int(mask.sum())
    outside=int((mask & ~roi).sum())
    ratio=outside/max(1,count)
    return {'source':name,'changed':count,'outside':outside,'ratio':ratio,'limit':pair['outside_max_ratio'],
            'pass':count>=max(5,w*h*.0001) and ratio<=pair['outside_max_ratio']}

def values_in(image,rect):
    if image is None:
        return None
    h,w=image.shape[:2]
    x0,y0,x1,y1=rect
    return image[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]

def component_areas(mask):
    pixels=set(zip(*np.nonzero(mask)))
    areas=[]
    offsets=((-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1))
    while pixels:
        pending=[pixels.pop()]
        area=0
        while pending:
            y,x=pending.pop()
            area+=1
            for dy,dx in offsets:
                neighbor=(y+dy,x+dx)
                if neighbor in pixels:
                    pixels.remove(neighbor)
                    pending.append(neighbor)
        areas.append(area)
    return sorted(areas,reverse=True)

def visual_features(image):
    gold=values_in(image,[.10,.64,.40,.99])
    silver=values_in(image,[.50,.64,.90,.95])
    lane=values_in(image,[.16,.80,.44,.99])
    if gold is None or silver is None:
        return None
    g0,g1,g2=np.moveaxis(gold,-1,0)
    warm=(g0>46)&(g0-g2>18)&(g1-g2>4)
    l0,l1,l2=np.moveaxis(lane,-1,0)
    lane_warm=(l0>46)&(l0-l2>18)&(l1-l2>4)
    s0,s1,s2=np.moveaxis(silver,-1,0)
    silver_pixels=(silver.mean(2)>52)&(s2-s0>0)&(s2-s0<62)
    return {'goldPixelFraction':float(warm.mean()),'rowsWithGold':int(np.count_nonzero(warm.any(1))),
            'maxGoldPixelsInRow':int(warm.sum(1).max()),'nearGoldLaneFraction':float(lane_warm.mean()),
            'nearGoldLaneRows':int(lane_warm.any(1).sum()),'nearGoldLaneComponents8NeighborPx':component_areas(lane_warm),
            'silverPixelFraction':float(silver_pixels.mean()),
            'silverLuma95':float(np.quantile(silver.mean(2),.95))}

def motion(folder,name):
    frames=[rgb(folder,name+'-'+phase) for phase in ('0.6','1.15','1.7')]
    return [delta(a,b) for a,b in zip(frames,frames[1:])]

sources_folder='final-hq-sources'
motion_folder='final-hq-motion'
sets={folder:receipt(folder) for folder in [
    sources_folder,motion_folder,'final-compact-motion','final-compact-portrait','final-hq-portrait']}
source=sets[sources_folder]
macro=sets[motion_folder]
on=rgb(sources_folder,'on')
ref=None if not args.reference else np.asarray(Image.open(args.reference).convert('RGB'),dtype=np.int16)
pairs=contract['source_pairs']+contract['optics_pairs']+[contract['wet_bounce_pair']]
baseline={}
if args.parent_receipt:
    if digest(args.parent_receipt)!='13dc63d0a15a5085f2bad64ebe7baa0d87764c673ec756f8d6b810f1a524b0dd':raise SystemExit('parent receipt mismatch; for integration use fresh explicit baseline files')
    parent=json.loads(args.parent_receipt.read_text())
    for label,orientation,folder in [('hq','landscape',sources_folder),('compact','portrait','final-compact-portrait')]:
        file=proof/folder/'off.png'
        if file.exists():
            expected=parent['native'][f'sol-{label}-{orientation}']['frames']['on']['sha256'];actual=digest(file)
            baseline[label]={'baselineCaptureSha256':expected,'candidateOffSha256':actual,'pixelMatch':expected==actual,'scope':'independently archived exact PR414 ON native bytes'}

for label,p in [('hq',args.baseline_hq),('compact',args.baseline_compact)]:
    folder=sources_folder if label=='hq' else 'final-compact-portrait'
    if p and (proof/folder/'off.png').exists():
        baseline[label]={'baselineCaptureSha256':digest(p),'candidateOffSha256':digest(proof/folder/'off.png'),
                         'pixelMatch':digest(p)==digest(proof/folder/'off.png')}
native_hdr={name:{k:v for k,v in row.items() if k!='plants'} for name,row in sets.items() if row}
result={
 'baseCommit':'25001a260c5fe71063e0489d815993f065aa06cd',
 'referenceSha256':digest(args.reference) if args.reference else None,
 'artifacts':{name:{'bytes':(scene/name).stat().st_size,'sha256':digest(scene/name)}
              for name in ('SOL-A02-Water-hq.html','SOL-A02-Water-compact.html')},
 'native':native_hdr,'baseline':baseline,
 'criteriaEvidence':{
   'W03':{'primaryWavelengthM':[2*np.pi/k for k in [2.47,3.18,4.71]],
      'capillaryWavelengthM':[2*np.pi/k for k in [22.7,31.4,37.9,47.2,58.6,71.1,87.9]],
      'nativeMotion':{name:motion(motion_folder,name) for name in ('close','near')},
      'baselineMacroDelta':{name:delta(rgb(motion_folder,name+'-1.15'),rgb(motion_folder,name+'-base'))
                            for name in ('near','close')}},
   'W04':{name:ab(on,rgb(sources_folder,'reflection-'+name+'-off')) for name in ('lamp','moon','arches','city','tram')},
   'W05':{'depthFilter':delta(rgb(motion_folder,'near-1.15'),rgb(motion_folder,'w05-depth-filter-off')),
           'incidentShadows':delta(rgb(motion_folder,'near-1.15'),rgb(motion_folder,'w05-incident-shadows-off'))},
   'W07':{'contactSections':macro.get('geometry',{}).get('contacts',[]),
           'sceneProbes':macro.get('geometry',{}).get('probePositions',[]),
           'macroContactCapture':macro.get('frames',{}).get('debug-contact',{}).get('sha256')},
 },
 'artComparison':{'reference':visual_features(ref),'PR414':visual_features(rgb(sources_folder,'off')),
                   'waterHQ':visual_features(on),'scope':'Normalized water ROIs; brightness distribution, no parity claim.'},
 'frozenMasks':[m for p in pairs if (m:=light_mask(sources_folder,p)) is not None],
 'frozenRestore':delta(on,rgb(sources_folder,'masks-restored')),
 'plantRegression':macro.get('plants'),
 'codecComparisons':{name:delta(rgb(motion_folder,name),rgb('final-compact-motion',name))
                    for name in ('near-1.15','close-1.15','front-1.15','debug-normal','debug-reflection')},
 'limitations':['Triangle sections rasterized on a 0.08333 m grid, and open contours are reported.',
    'Position-dependent packet and backwave approximation; no fluid dynamics solver.',
    'Real planar reflection is shared by the sources, with independent source negatives.',
    'Viewport captures and attachment allocations, not physical-device FPS.',
    'No owner Q10 acceptance.']
}
compact=sets['final-compact-portrait']
incident=macro.get('geometry',{}).get('visibility',{})
contacts=result['criteriaEvidence']['W07']
plants=(result['plantRegression'] or {}).get('phases',[])
def ssim(a,b):
    if a is None or b is None or a.shape!=b.shape:return None
    a,b=a.astype(np.float64),b.astype(np.float64);x=gaussian_filter(a,(1.5,1.5,0));y=gaussian_filter(b,(1.5,1.5,0))
    v=gaussian_filter(a*a,(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,(1.5,1.5,0))-x*y
    return float((((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225))).mean())
pairsQ=[(sources_folder,'final-compact-motion','on'),('final-hq-portrait','final-compact-portrait','on')]+[(motion_folder,'final-compact-motion',n) for n in ('near-1.15','close-1.15','front-1.15','debug-normal','debug-reflection')]
q08={a+'/'+b+'/'+n:ssim(rgb(a,n),rgb(b,n)) for a,b,n in pairsQ}
def watermask(a):
    return (a[:,:,1]>205)&(a[:,:,1]>a[:,:,0]+55)&(a[:,:,1]>a[:,:,2]+55)
normal=rgb(sources_folder,'source-water-mask');sourceWater={}
if on is not None and normal is not None:
    region=binary_dilation(watermask(normal),iterations=3)
    for name in ('lamp','moon','arches','city','tram'):
        alt=rgb(sources_folder,'reflection-'+name+'-off')
        if alt is not None:
            changed=np.max(np.abs(on-alt),axis=2)>=3
            sourceWater[name]={'changed3':int(changed.sum()),'outsideWater3':int((changed&~region).sum())}
normalMotion={}
for view in ('near','front'):
    frames=[rgb(motion_folder,'normal-'+view+'-'+t) for t in ('0.6','1.15','1.7')]
    if all(x is not None for x in frames):
        normalMotion[view]=[int(((np.max(np.abs(a-b),axis=2)>=2)&watermask(a)&watermask(b)).sum())for a,b in zip(frames,frames[1:])]
result['additionalTechnicalProof']={'Q08SSIM':q08,'W04SourceOnlyWater':sourceWater,'W03ActualWaterNormalMotion':normalMotion,
 'W05Restoration':[macro.get('w05-depth-filterRestored'),macro.get('w05-incident-shadowsRestored')],'touch':compact.get('inspectDetail'),
 'thresholdNotes':'Eight frozen masks untouched. Q08 inherits historical min .995 same-camera gate; 3px water mask dilation only for reflection-only isolation. No owner art pass.'}
result['checks']={
 'nativeSuites':all(row.get('render') and not(row['errors'] or row['network']) for row in sets.values()),
 'capturedFrameHashes':all(bool(row.get('frames')) and all((proof/folder/(name+'.png')).exists() and digest(proof/folder/(name+'.png'))==frame.get('sha256') for name,frame in row['frames'].items()) for folder,row in sets.items()),
 'nativeArtifactHashes':all(row.get('artifact')==result['artifacts'][f"SOL-A02-Water-{row['mode']}.html"]['sha256']
                            for row in sets.values() if row) and len(native_hdr)==len(sets),
 'oldBuildPixelParity':len(baseline)==2 and all(row['pixelMatch'] for row in baseline.values()),
 'switchRoundTrip':all(row.get('switch')=={'offExact':True,'reonExact':True,'changed':True}
                       for row in (source,compact)),
 'inspectRoundTrip':compact.get('inspectReturn')=={'pose':True,'pixels':True},
 'compactMirrorTarget':macro.get('render',{}).get('reflection',{}).get('width')==640 and
                       compact.get('render',{}).get('reflection',{}).get('width')==576,
 'frozenMasks':len(result['frozenMasks'])==len(pairs) and all(row['pass'] for row in result['frozenMasks'])
               and source.get('masksRestored') is True,
 'Q05':len(plants)==14 and all(p['otherSolidCrossings']==p['distinctOrganicCrossings']==0 for p in plants),
 'actualTouchSix':compact.get('inspectDetail',{}).get('allSix') is True,
 'Q08':len(q08)==7 and all(v is not None and v>=.995 for v in q08.values()),
 'sourceOnlyWater':len(sourceWater)==5 and all(v['changed3']>0 and v['outsideWater3']==0 for v in sourceWater.values()) and source.get('sourceMaskRestored') is True,
 'waterMotionActual':len(normalMotion)==2 and all(v>0 for seq in normalMotion.values() for v in seq),
 'W05Restoration':result['additionalTechnicalProof']['W05Restoration']==[True,True],
 'W03':all(row and row['changed']>0 for sequence in result['criteriaEvidence']['W03']['nativeMotion'].values()
           for row in sequence),
 'W04':source.get('reflectionRestored') is True and
       all(row and row['changedAtTwo']>=max(5,int(np.prod(on.shape[:2])*.0001))
           for row in result['criteriaEvidence']['W04'].values()),
 'W05':all(row and row['changed']>0 for row in result['criteriaEvidence']['W05'].values()) and
       0<incident.get('lampBlocked',0)<incident.get('lampProbes',0) and
       0<incident.get('moonBlocked',0)<incident.get('probes',0),
 'W07':len(contacts['contactSections'])==3 and bool(contacts['macroContactCapture']) and
       any(all(v<0 for v in p['sectionSignedM']) for p in contacts['sceneProbes']) and
       any(all(v>0 for v in p['sectionSignedM']) for p in contacts['sceneProbes']) and
       any(min(p['sectionSignedM'])<0<max(p['sectionSignedM']) for p in contacts['sceneProbes']),
}
(proof/'candidate-report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'baseline':baseline,'sources':result['criteriaEvidence']['W04'],
                  'masks':[(m['source'],m['pass'],m['ratio']) for m in result['frozenMasks']],
                  'restore':result['frozenRestore'],'art':result['artComparison'],'checks':result['checks']},ensure_ascii=False))
if args.require_complete and (not all(result['checks'].values()) or result['referenceSha256']!=contract['reference_sha256']):
    raise SystemExit(1)
