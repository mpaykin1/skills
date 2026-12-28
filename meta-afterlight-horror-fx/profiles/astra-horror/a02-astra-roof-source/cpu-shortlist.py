"""Forensics only, separate from native optics: attribute real primary rays through the predeclared camera zones."""
from pathlib import Path
from collections import Counter
import json,numpy as np
from PIL import Image
sha=lambda f:__import__('hashlib').sha256(Path(f).read_bytes()).hexdigest()
def luma(f):return np.asarray(Image.open(f).convert('RGB'),np.float64)@np.array([.2126,.7152,.0722])/255.
def load(f):
 d=json.load(open(f));return d,np.array(d['rows']).reshape(d['height'],d['width'])
ref='rejected-roof-v1/roof-art-study.json';zones=json.load(open(ref))['zones']
old=luma('../drowned-city-reference-round16/compact-hero.png');negative=luma('rejected-roof-v1/compact-hero.png');h,w=old.shape
ds,m1=load('rejected-roof-v1/traced-coverage.json'); ds2,m2=load('rf-traced-coverage.json');results={}
for name,(l,t,r,b) in zones.items():
 x0,y0,x1,y1=int(l*w),int(t*h),int(r*w),int(b*h);surface=np.s_[y0:y1,x0:x1];local=np.s_[y0:y1,x0-ds['x']:x1-ds['x']];a=m1[local];v=m2[local];oldLight=old[surface]>=.105;dark=oldLight&(negative[surface]<.105);one=Counter(tuple(ds['dict'][i]) if i>=0 else ('none','indirect/shadow/coverage') for i in a[dark])
 results[name]={'n':int(dark.size),'negativeNewDarkPixelsMeasuredInActualGame':int(dark.sum()),'negativeActualDarkAttribution':[[*k,c]for k,c in one.most_common()],'negativeUpperBoundDirectMeshCoverageOverBaselineLight':int(((a>=0)&oldLight).sum()),'candidateUpperBoundDirectMeshCoverageOverBaselineLight':int(((v>=0)&oldLight).sum())}
d={'type':'CPU_SHORTLIST_NOT_NATIVE_NOT_85_PASS','neverAltered':'Camera, resolution, fixed reference zones, photo contract and declared lighting tolerances untouched. Dark area threshold is descriptive only, not a pass rubric. CPU coverage does not capture indirect shading, rain, transmission or blending.','source':sha('roof-fabric.mjs'),'artifact':sha('Drowned-City-Surface-Forge-compact.html'),'negativeArtifact':sha('rejected-roof-v1/Drowned-City-Surface-Forge-compact.html'),'nativeNegative':sha('rejected-roof-v1/compact-hero.png'),'baselineNative':sha('../drowned-city-reference-round16/compact-hero.png'),'outputs':results}
Path('cpu-shortlist.json').write_text(json.dumps(d,indent=2));print([(k,c['candidateUpperBoundDirectMeshCoverageOverBaselineLight'])for k,c in results.items()])
