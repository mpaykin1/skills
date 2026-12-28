"""Supplement, not a scoring gate: predeclared owner-reference observations and fixed normalized sample zones.
Compare reference, unchanged R16 and roof candidate. No mask/tolerance tuning and no claim of geometric alignment."""
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter, sobel
import numpy as np,json,hashlib
root=Path.cwd();src=root.parent/'drowned-city-reference-round16'
zones={'roof silhouette and high transmission':(.41,.037,.88,.200),'left glazed shoulder':(.335,.038,.52,.165),'open right sky near moon':(.674,.133,.811,.229)}
def measure(f):
 im=np.asarray(Image.open(f).convert('RGB'))/255.;H,W=im.shape[:2];Y=im@np.array([.2126,.7152,.0722]);blur=gaussian_filter(Y,2.0);dx=sobel(blur,axis=1)/8;dy=sobel(blur,axis=0)/8;edge=np.hypot(dx,dy);r={}
 for name,(a,b,c,d) in zones.items():
  roi=np.s_[int(H*b):int(H*d),int(W*a):int(W*c)];yy=Y[roi];ee=edge[roi];xx=dx[roi];vv=dy[roi];floor=.013;strong=ee>=floor;orient=np.arctan2(-xx,vv);angle=((np.degrees(orient)+90.)%180.)-90.
  hist=np.histogram(angle[strong],bins=[-90,-65,-35,-15,0,15,35,65,90],weights=ee[strong])[0];hist/=max(hist.sum(),1e-9);r[name]={'pixels':int(yy.size),'lumaMean':float(yy.mean()),'luma10':float(np.quantile(yy,.10)),'luma90':float(np.quantile(yy,.90)),'darkArea':float((yy<.105).mean()),'strongEdgeFraction':float(strong.mean()),'weightedEdgeOrientationHistogram':hist.tolist()}
 return r
files={'original':src/'private/IMG_7683(2).jpeg','R16':src/'compact-hero.png','roofCandidate':root/'compact-hero.png'}
assert hashlib.sha256(files['original'].read_bytes()).hexdigest()=='b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239'
result={k:measure(f)for k,f in files.items()if f.exists()};out={'zones':zones,'method':'Normalized unaligned descriptive crops, Rec709 display luminance, 2-pixel Gaussian + Sobel (0.013 raw contrast). Does not certify artistic parity. No owner image embedded. Roof shoulder partly contains historic masonry; open sky contains moon. Hierarchy and depth reviewed visually alongside measures.','metrics':result}
if 'roofCandidate' in result:
 for zone in zones:
  for field in ['darkArea','strongEdgeFraction']:
   orig=result['original'][zone][field];old=result['R16'][zone][field];new=result['roofCandidate'][zone][field]
   out.setdefault('directionOfChange',{}).setdefault(zone,{})[field]={'beforeAbsGap':abs(old-orig),'candidateAbsGap':abs(new-orig)}
Path('roof-art-study.json').write_text(json.dumps(out,indent=2))
