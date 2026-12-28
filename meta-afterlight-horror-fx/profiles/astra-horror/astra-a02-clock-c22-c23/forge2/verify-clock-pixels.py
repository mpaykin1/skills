from pathlib import Path
import json,sys,hashlib,importlib.util
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
P=Path(__file__).resolve().parent;Q=P/'qa';B=P.parent/'drowned-city-reference-round16';m=json.loads((B/'frozen-art-contract-r16.json').read_text());sys.path.insert(0,str(B/'qa'));from art_acceptance import source_differential
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def ev(p):return dict(path=p.name,sha256=sha(p))
def pix(a,b):
 a=np.asarray(Image.open(a).convert('RGB'),np.float64);b=np.asarray(Image.open(b).convert('RGB'),np.float64);assert a.shape==b.shape
 x=gaussian_filter(a,sigma=(1.5,1.5,0));y=gaussian_filter(b,sigma=(1.5,1.5,0));v=gaussian_filter(a*a,sigma=(1.5,1.5,0))-x*x;w=gaussian_filter(b*b,sigma=(1.5,1.5,0))-y*y;c=gaussian_filter(a*b,sigma=(1.5,1.5,0))-x*y;ss=((2*x*y+6.5025)*(2*c+58.5225))/((x*x+y*y+6.5025)*(v+w+58.5225));diff=np.abs(a-b)
 return dict(ssim=float(ss.mean()),changed=int(np.any(a!=b,axis=2).sum()),changedAt3=int((np.max(diff,2)>=3).sum()),mae=float(diff.mean()),max=float(diff.max()))
def load(k):return json.loads((Q/(k+'-native.json')).read_text())
allRuns={k:load(k) for k in ['off','compact','hq','portrait']};proof={k:{a:r.get(a) for a in ['complete','sha','readyMS','errors','external','route','finalPhysical','orbit','touch','inheritedNativeMaps']} for k,r in allRuns.items()};proof['reference']=m['reference_sha256']; scout=json.loads((Q/'scout/compact-native.json').read_text());proof['sourceModeOrder']=['scout ON (independent first cold browser)', 'new-build OFF','fresh full compact ON','HQ ON','portrait ON'];assert scout['sha']==allRuns['compact']['sha'] and scout['complete'];proof['firstOnScout']={k:scout[k] for k in ['sha','complete','frames','errors','external']}
def f(k,n):return Q/(k+'-'+n+'.png')
for k,r in allRuns.items():
 for n,h in r['frames'].items():assert sha(f(k,n))==h
assert sha(B/'Drowned-City-Surface-Forge-compact.html')=='a4cc8f60134e073fceb5402836c66471b6362f69a809486416950247c7d40a87'
proof['OFFisOriginal']={n:pix(f('off',n),B/new) for n,new in [('hero','compact-hero.png'),('front','extra-clock-neutral.png'),('front-rake','extra-clock-rotateB.png')]}
proof['freshReON']={n:pix(f('compact',n),Q/'scout'/('compact-'+n+'.png')) for n in ['hero','front','back','front-rake']};assert all(sha(Q/'scout'/('compact-'+n+'.png'))==h for n,h in scout['frames'].items())
proof['hqCompact']={n:pix(f('compact',n),f('hq',n)) for n in ['hero','front','back','front-rake','back-rake']+['side-'+str(i) for i in range(6)]}
proof['oldNewActual']={n:pix(f('off',n),f('compact',n)) for n in ['hero','front','back','front-rake']}
proof['frozenMasks']=[]
for c in m['source_pairs']+m['optics_pairs']+[m['wet_bounce_pair']]:
 n=c['source_id'];a=source_differential(Q,{**c,'fixed_camera_time_exposure':True,'on':ev(f('compact','hero')),'off':ev(f('compact',n+'-off'))});a['restored']=allRuns['compact']['source'][n]['restored'];proof['frozenMasks'].append(a)
c=m['localWarmContract'];proof['separateWarmMask']=source_differential(Q,{**c,'fixed_camera_time_exposure':True,'on':ev(f('compact','hero')),'off':ev(f('compact','warm-off'))})
proof['otherIndependentSources']={k:v for k,v in allRuns['compact']['source'].items() if k in ['rain','windows','fog','warm']}
mod=importlib.util.spec_from_file_location('clockart',P/'assess-clock.py');module=importlib.util.module_from_spec(mod);mod.loader.exec_module(module);proof['scopedArt']=module.qa();(Q/'native-pixel-proof.json').write_text(json.dumps(proof,indent=2))
print(json.dumps({ 'route':proof['compact']['route'],'offMax':max(v['max'] for v in proof['OFFisOriginal'].values()),'reonMax':max(v['max'] for v in proof['freshReON'].values()),'minHQ':min(v['ssim'] for v in proof['hqCompact'].values()),'pairs':[(a['source_id'],a['changed_pixels'],a['outside_pixels'],a['flags']) for a in proof['frozenMasks']]}))
