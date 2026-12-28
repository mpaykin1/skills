"""CPU exact oblique projection/nearest texel reconstruction; source guard only, no native output claim."""
from pathlib import Path
import numpy as np,json,hashlib,difflib
P=Path(__file__).resolve().parent;old=P.parent/'a02-r18-water-r3-multipane-cpu';sha=lambda b:hashlib.sha256(b).hexdigest()
fixture=json.loads(Path('/tmp/a02-r3-planar-projection.json').read_text());M=np.array(fixture['virtualCamera']['projection']).reshape((4,4),order='F');I=np.linalg.inv(M)
n,f=.06,160.
legacy=lambda d:n*f/(f-(f-n)*d)
def metric(uv,d,enabled=True,size=None):
 old=legacy(d)
 if not enabled or d>=1:return old
 q=np.clip(np.array(uv),.001,.999)
 if size is not None:q=(np.floor(q*size)+.5)/size
 v=I@np.r_[q*2-1,d*2-1,1.]
 if abs(v[3])<1e-8:return old
 a=-v[2]/v[3]
 return a if 0<a<1e6 else old
checks={}
src=(P/'water-optics.mjs').read_text();base=(old/'water-optics.mjs').read_text()
t=fixture['triangles']
def unproject_direct(uv,d):
 v=I@np.r_[np.array(uv)*2-1,d*2-1,1.]
 return -v[2]/v[3]
err0=[abs(unproject_direct(x['centroidUV'],x['rawDepth'])-x['actualPaneAxial'])/x['actualPaneAxial']for x in t]
checks["actualObliqueSourceInverse"]=max(err0)<1e-10
pseudo=[abs(legacy(x['rawDepth'])-x['actualPaneAxial'])/x['actualPaneAxial']for x in t]
checks["oldProxyNonmetric"]=float(np.median(pseudo))>.90
# Actual source axial depths projected at the sampled nearest texel. Quantization
# uses conservative 24-bit and 32-bit depth storage (no actual GPU sample claim).
cases=[]
for dim in (576,640):
 for q0 in t[::3]:
  z=q0['actualPaneAxial'];uv=(np.floor(np.array(q0['centroidUV'])*dim)+.5)/dim
  if not np.all((uv>=.003)&(uv<=.997)):continue
  ndc=uv*2-1;v=np.array([ndc[0]*z/M[0,0],ndc[1]*z/M[1,1],-z,1]);c=M@v;raw=(c[2]/c[3]+1)*.5
  if not(0<=raw<1):continue
  for bits in (24,32):
   q=round(raw*(2**bits-1))/(2**bits-1)
   for sub in ([.49,-.41],[-.48,.43],[0,0]):
    query=uv+np.array(sub)/dim
    a=metric(query,q,True,dim);bad=metric(query,q,True,None)
    cases.append({'dim':dim,'bits':bits,'relative':abs(a-z)/z,'wrongSubtexelRelative':abs(bad-z)/z,'offExact':metric(query,q,False,dim)==legacy(q)})
checks["nearestDepthCoordinatesExact"]=max(x['relative']for x in cases)<1e-5
checks["nearestDepthOffExact"]=all(x['offExact']for x in cases)
checks["clearExact"]=metric([.2,.7],1,True,576)==legacy(1)
checks["actualSourceNoWorldEdits"]=all(sha((P/n).read_bytes())==sha((old/n).read_bytes())for n in ['sol-water-light.mjs','sol-water-reflection.mjs','entry-tail.mjs','architecture-reference.mjs','clock-forged-relief.mjs','kiosk-module.mjs'])
checks["sameLegacyDepthFunction"]=base[base.index('float linDepth('):base.index('float mirrorTap(')].split('float linDepth(',1)[1].split('vec3 validSample',1)[0]==src[src.index('float linDepth('):src.index('float mirrorViewDepth(')].split('float linDepth(',1)[1].split('vec3 validSample',1)[0]
oldtap=base[base.index(' if(solWater>.5 && depthFilter>.5 && useReflection>.5)'):base.index(' vec2 rq=')]
newtap=src[src.index(' if(solWater>.5 && depthFilter>.5 && useReflection>.5)'):src.index(' vec2 rq=')].replace('float centerDepth=mirrorViewDepth(ruv);','float centerDepth=linDepth(texture2D(reflectedDepth,clamp(ruv,.001,.999)).x);')
checks["exactInheritedFiveTaps"]=oldtap==newtap
checks["exactOriginalGate"]='return 1.-.91*smoothstep(.025,.19,delta);' in src and 'return 1.-.91*smoothstep(.025,.19,delta);' in base
checks["liveAndColdFeatureOff"]='mirror-metric-base' in src and "name==='mirrorMetricDepth'" in src and 'if(mirrorMetricDepth<.5||d>=1.)return legacy;' in src
checks["actualVirtualProjectionNotStale"]='o.camera.projectionMatrix' in src and '.value.copy(metricLastProjection).invert()' in src
checks["transparentDepthScope"]='not transparent pane surface' in src and 'opaque receiver, not transparent emissive pane depth' in src
# Mathematical negative: a different opaque metric distance must keep inherited
# relative edge response; same surface must preserve full weight.
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
g=lambda a,b:1-.91*smooth(.025,.19,abs(a-b)/max(.1,a))
checks["trueDepthEdgeNegative"]=abs(g(8,8)-1)<1e-12 and abs(g(8,12)-.09)<1e-12
checks={k:bool(v)for k,v in checks.items()}
assert all(checks.values()),checks
patch=''.join(difflib.unified_diff(base.splitlines(True),src.splitlines(True),fromfile='a/water-optics.mjs',tofile='b/water-optics.mjs'))
(P/'R18-WATER-R4-OBLIQUE-DEPTH.patch').write_text(patch)
R={'scope':'Isolated narrow metric reflected opaque-depth candidate. Actual original source triangle CPU projection, nearest texel / depth quantization math; no native shader, artistic gain or transparent per-layer depth claim. Exact old scalar branch when OFF; actual native pixels pending.','checks':checks,'actualSourcePoints':len(t),'sourceInverseMaxRelativeError':max(err0),'legacyProxyMedianRelativeError':float(np.median(pseudo)),'quantizedNearestCases':len(cases),'maxReconstructionRelativeError':max(x['relative']for x in cases),'maxWrongSubtexelRelativeError':max(x['wrongSubtexelRelative']for x in cases),'source':{'baseSHA256':sha((old/'water-optics.mjs').read_bytes()),'candidateSHA256':sha((P/'water-optics.mjs').read_bytes()),'patchBytes':len(patch.encode()),'patchSHA256':sha(patch.encode())},'builds':{},'artStatus':'HOLD: separate actual mirror-only depthFilter 4-way diagnostic first; no source placement/power/geometry changes, no old gate widening.'}
for k in ('compact','hq'):
 q=P/f'SOL-A02-Water-{k}.html';R['builds'][k]={'bytes':q.stat().st_size,'sha256':sha(q.read_bytes())}
(P/'R18-WATER-R4-OBLIQUE-DEPTH-CPU.json').write_text(json.dumps(R,indent=2)+'\n')
print(json.dumps(R,indent=2))
