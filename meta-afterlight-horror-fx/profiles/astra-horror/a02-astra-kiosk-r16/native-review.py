"""Independent frozen metric receipt. No private reference image published; SHA only."""
from pathlib import Path
from PIL import Image
import hashlib,json,sys,numpy as np
from scipy.ndimage import gaussian_filter
base=Path('../drowned-city-reference-round16').resolve();sys.path.insert(0,str(base/'qa'))
from art_acceptance import photo,semantic_masks,compare_light,source_differential
J=lambda p:json.load(open(p));sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();ev=lambda p:{'path':str(p),'sha256':sha(p)}
contract=J(base/'frozen-art-contract-r16.json');assert sha(base/'private/IMG_7683(2).jpeg')==contract['reference_sha256']
def comp(a,b):
    x=np.array(Image.open(a).convert('RGB'),dtype=np.float64);y=np.array(Image.open(b).convert('RGB'),dtype=np.float64);assert x.shape==y.shape
    d=np.abs(x-y);px=d.max(2);m=gaussian_filter(x,sigma=(1.5,1.5,0));n=gaussian_filter(y,sigma=(1.5,1.5,0));v=gaussian_filter(x*x,sigma=(1.5,1.5,0))-m*m;w=gaussian_filter(y*y,sigma=(1.5,1.5,0))-n*n;c=gaussian_filter(x*y,sigma=(1.5,1.5,0))-m*n
    return {'pixels':int(px.size),'changed':int((px>0).sum()),'changedGe3':int((px>=3).sum()),'max':float(d.max()),'maeRGB':float(d.mean()),'ssim':float((((2*m*n+6.5025)*(2*c+58.5225))/((m*m+n*n+6.5025)*(v+w+58.5225))).mean())}
ref=base/'private/IMG_7683(2).jpeg';bhero=base/'hero-on.png';report={'referenceSHA256':sha(ref),'frozenThresholdsSHA256':sha(base/'frozen-art-contract-r16.json'),'criteria':{'C26':'NEEDS_REWORK','L10':'NEEDS_REWORK'},'scope':'Exact source-only comparisons, no owner acceptance or physical phone proof.'}
if Path('native-kiosk-on.json').exists():
    q=J('native-kiosk-on.json');report['scout']={k:q.get(k) for k in ('blocker','errors','external','reon','hit','returnExact','frames')}
    if Path('on-off.png').exists():
        report['scout']['offVersusFrozenR16']=comp('on-off.png',bhero)
        if Path('r16-on.png').exists():
            report['scout']['freshBaselineVersusFrozen']=comp('r16-on.png',bhero);report['scout']['offVersusFreshR16']=comp('on-off.png','r16-on.png')
    if all(Path(k).exists() for k in ('on-on.png','on-opticalOff.png')):
        report['scout']['newLightAB']=comp('on-on.png','on-opticalOff.png');report['scout']['actualLightAB']=comp('on-on.png','on-physicalOff.png')
        # Old frozen semantic region tolerances apply without alteration.
        a=semantic_masks(ref,bhero,contract['semantic_regions']);b=semantic_masks(ref,'on-on.png',contract['semantic_regions']);g=compare_light(photo(ref),photo('on-on.png'),contract['frozen_light_tolerances']);report['semantic']={'baseline':a,'candidate':b,'global':g,'newFlags':sorted(set(b[1])-set(a[1]))}
        px=np.max(np.abs(np.asarray(Image.open('on-on.png').convert('RGB'),int)-np.asarray(Image.open('on-opticalOff.png').convert('RGB'),int)),2);H,W=px.shape;Y,X=np.indices(px.shape);X=(X+.5)/W;Y=(Y+.5)/H;mask=(Y>=.65)&(X<=.43);report['scout']['newLightWaterRegionOnly']={'changedGe3':int(((px>=3)&mask).sum()),'changedAny':int(((px>0)&mask).sum()),'scope':'frozen spatial region, not source-identifiable reflection by itself'}
if Path('native-frozen-frozen.json').exists():
    q=J('native-frozen-frozen.json');report['nativeFrozen']={k:q.get(k)for k in ('artifact','frames','errors','external','pairs','modeRepeat','returnExact','returnFrameExact','blocker')};report['frozenMasks']=[]
    if all(Path(x).exists()for x in ('frozen-actual-water.png','frozen-relay-mirror-on.png','frozen-relay-mirror-off.png','frozen-no-reflection-relay-on.png','frozen-no-reflection-relay-off.png')):
        im=lambda f:np.array(Image.open(f).convert('RGB'),dtype=np.int16)
        norm=im('frozen-actual-water.png');w=(norm[:,:,1]>205)&(norm[:,:,1]>norm[:,:,0]+55)&(norm[:,:,1]>norm[:,:,2]+55)
        da=np.max(np.abs(im('frozen-relay-mirror-on.png')-im('frozen-relay-mirror-off.png')),2);dn=np.max(np.abs(im('frozen-no-reflection-relay-on.png')-im('frozen-no-reflection-relay-off.png')),2)
        rgb=im('frozen-relay-mirror-on.png')-im('frozen-relay-mirror-off.png');sel=(da>=3)&w;rr=rgb[sel];yy,xx=np.where(sel);normalRGB=im('on-on.png')-im('on-opticalOff.png');ss=(np.abs(normalRGB).max(2)>=3)&w;pr=normalRGB[ss]
        report['nativeMirrorRelay']={'warmSpectralCount':int(((rr[:,0]>rr[:,1])&(rr[:,1]>=rr[:,2])&(rr[:,0]>0)).sum()),'mirrorMedianDeltaRGB':np.median(rr,axis=0).tolist(),'mirrorChangedBboxPx':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())]if len(xx)else None,'ordinaryActualWaterChangedGe3':int(ss.sum()),'ordinaryWarmSpectralCount':int(((pr[:,0]>pr[:,1])&(pr[:,1]>=pr[:,2])&(pr[:,0]>0)).sum()),'actualWaterNormalPixels':int(w.sum()),'mirrorChangedGe3':int(((da>=3)&w).sum()),'mirrorChangedAny':int(((da>0)&w).sum()),'reflectionDisabledChangedGe3':int(((dn>=3)&w).sum()),'reflectionDisabledChangedAny':int(((dn>0)&w).sum()),'nativeMirrorReONExact':q.get('mirrorRelayRepeat'),'allControlsRestored':q.get('waterRestore'),'scope':'Exact real water normal debug mask; reflection debug actual rendered planar receiver; disabling reflection leaves direct pane shading above water. No radiator reaching blocked nearby floor claim.'}
    if Path('frozen-local-warm-off.png').exists():
        warm=J(base/'local-source-contract.json')['warm'];report['legacyWarmMask']=source_differential('.',warm|{'fixed_camera_time_exposure':True,'on':ev('frozen-hero.png'),'off':ev('frozen-local-warm-off.png')});report['legacyWarmMask']['exactReON']=q.get('localWarmRepeat')
    for c in contract['source_pairs']+contract['optics_pairs']+[contract['wet_bounce_pair']]:
        n=c['source_id'];d=source_differential('.',c|{'fixed_camera_time_exposure':True,'on':ev('frozen-hero.png'),'off':ev('frozen-'+n+'-off.png')});d['exactReon']=q['pairs'][n]['restored'];report['frozenMasks'].append(d)
for id in ('hq','portrait'):
    if Path('native-frozen-'+id+'.json').exists():
        v=J('native-frozen-'+id+'.json');report[id]={k:v.get(k)for k in ('artifact','frames','errors','external','returnExact','returnFrameExact','modeRepeat','blocker')}
        if Path(id+'-hero-off.png').exists():report[id]['offExactR16']=comp(id+'-hero-off.png',base/(id+'-hero.png'))
if Path('native-portrait-blocked.json').exists() and not Path('native-frozen-portrait.json').exists():report['portrait']=J('native-portrait-blocked.json')
if Path('hq-hero.png').exists() and Path('frozen-hero.png').exists():
    report['compactHQ']={n:comp('frozen-'+n+'.png','hq-'+n+'.png')for n in ['hero','macro','wholeMacro',*['side'+str(i)for i in range(6)],*['whole'+str(i)for i in range(6)]] if Path('frozen-'+n+'.png').exists()and Path('hq-'+n+'.png').exists()}
Path('native-review.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items()if k not in ('semantic','nativeFrozen')},indent=2))
