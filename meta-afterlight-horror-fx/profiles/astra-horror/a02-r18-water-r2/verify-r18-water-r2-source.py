"""CPU/source checks only. No visual parity or GLSL GPU compile claim."""
from pathlib import Path
import hashlib,json,difflib,tempfile,shutil,subprocess,math,numpy as np
p=Path(__file__).resolve().parent;parent=p.parent/'a02-r18-sol-clock-roof-water-cpu'
sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
old=(parent/'water-optics.mjs').read_text();new=(p/'water-optics.mjs').read_text()
checks={}
def check(n,v):
 checks[n]=bool(v);assert v,n
def block(s,marker):
 a=s.index(marker);i=s.index('{',a);depth=1;k=i+1
 while depth:
  if s[k]=='{':depth+=1
  elif s[k]=='}':depth-=1
  k+=1
 return s[a:k],k
for m in ('float signedShore(', 'float inheritedWave(', 'vec2 inheritedSlope(', 'float openFetch(', 'float swellWave(', 'float surfaceWave(', 'float rainField(', 'vec2 rainSlope(', 'float mirrorTap('):
 check(m+' unchanged',block(old,m)[0]==block(new,m)[0])
# Immutable OFF branch of same source (actual binary native must still be checked).
for line in (
 'if(solWater<.5)return inheritedWave(p);','if(solWater<.5)return inheritedWave(p);','if(solWater<.5)return g*att;',
 'vec2 ruv=vUv.xy/vUv.w+vec2(-projectedGrad.x,projectedGrad.y)*.015;',
 'float moonBreak=smoothstep(.35,.90,mo)*(.62+.38*noise2(p*vec2(23.,17.)+3.7));',
 'float lampBreak=smoothstep(.38,.88,lo)*(.64+.36*noise2(p*vec2(19.,23.)-8.2));'):
 check('inherited exact: '+line,line in old and line in new)
cond='if(solWater>.5 && depthFilter>.5 && useReflection>.5)'
a,oa=block(old,cond);b,nb=block(new,cond)
check('legacy five-tap OFF branch byte exact',block(old[oa:],'else')[0]==block(new[nb:],'else')[0])
check('all runtime source toggles, depth attachments and mirror target unchanged',old[old.index('const o=new Reflector'):]==new[new.index('const o=new Reflector'):])
check('original fragment depth/transmission unchanged',old[old.index('// The actual depth receiver'):old.index('vec2 grad=slope')]==new[new.index('// The actual depth receiver'):new.index('vec2 grad=slope')])
check('original geometric shadow/incident path untouched',old[old.index('vec2 lightUV='):old.index(' if(solWater>.5){\n   C+=')]==new[new.index('vec2 lightUV='):new.index(' if(solWater>.5){\n   C+=')])
check('reflection depth uses actual original five anisotropic positions',all(x in new for x in ['vec2 qa=ruv+vec2(.32,1.1)*spread*j;','vec2 qb=ruv-vec2(.41,1.0)*spread*j;','vec2 qc=ruv+vec2(-.14,1.8)*spread*j;','vec2 qd=ruv+vec2(.15,-1.65)*spread*j;']))
check('no added image-space texture/hash inputs',new.count('float h12(')==old.count('float h12(') and old.count('float wh12(')==new.count('float wh12('))
check('removed only artificial ON constant specular fragment gates','moonBreak=.53+' not in new and 'lampBreak=.49+' not in new)
check('true inherited long-band amplitude derivative factor present','return longG*att*(.23+.77*edge)+damping+swell+bank+microBands;' in new)
check('canonical physical open-water micro bands retained','vec2 microBands=(g-longG)*smoothstep(.012,.19,shore);' in new)
# Numerical source-domain comparisons (no screen ROI and no new noise).
def smooth(a,b,x):
 q=min(1.,max(0.,(x-a)/(b-a)));return q*q*(3.-2.*q)
band=[{'shoreM':d,'R1':(.55+.38*(1-smooth(.22,1.4,d)))*smooth(.012,.19,d),'R2':smooth(.012,.19,d)}for d in [0,.012,.04,.10,.19,.4,1.,1.4,2.]]
check('R2 has zero amplitude exactly at contact and exactly inherited at far shore',band[0]['R2']==0 and band[-1]['R2']==1)
# Preserve inherited anisotropic weights when the true reflected depth does not change;
# reweight only when a tap ray crosses a depth discontinuity. Constant sample energy stays 1.
weights=np.array([.48,.16,.16,.10,.10])
positions=[[0.,0.],[.32,1.1],[-.41,-1.],[ -.14,1.8],[.15,-1.65]]
def mirror(c,t):return 1-.91*smooth(.025,.19,abs(t-c)/max(.1,c))
def weightsAt(depths):
 q=weights*np.array([1]+[mirror(depths[0],t)for t in depths[1:]]);return q/q.sum()
uniform=weightsAt([2,2,2,2,2]);edges=weightsAt([2,2.01,4,2.0,4.0])
check('equal-depth normalized weights equal inherited',np.allclose(uniform,weights,rtol=0,atol=1e-12))
check('cross-edge samples retain lower normalized weight',edges[2]<uniform[2] and edges[4]<uniform[4])
check('constant reflected color is conserved under depth-edge filter',abs(edges.sum()-1)<1e-12)
# Every source file of candidate except shader itself and deliberately new build/receipt files must be inherited exactly.
names=[x.name for x in parent.iterdir() if x.is_file() and x.suffix=='.mjs' and x.name!='water-optics.mjs']
protected={n:sha(parent/n)==sha(p/n) for n in names if (p/n).exists()};check('all reused physics/batching/source modules exact',all(protected.values()))
patch=p/'R18-WATER-R2.patch';patch.write_text(''.join(difflib.unified_diff(old.splitlines(keepends=True),new.splitlines(keepends=True),fromfile='a/water-optics.mjs',tofile='b/water-optics.mjs')))
with tempfile.TemporaryDirectory(prefix='r2-patch-proof-',dir=p) as tmp:
 t=Path(tmp);shutil.copyfile(parent/'water-optics.mjs',t/'water-optics.mjs');subprocess.run(['patch','-p1','--batch','-i',str(patch)],cwd=t,check=True,capture_output=True)
 check('single-file restorative patch exact',sha(t/'water-optics.mjs')==sha(p/'water-optics.mjs'))
receipt={'scope':'CPU/source only after actual same-build R1 rejection. Native R2 not run and artistic recovery not claimed.','originalRejectedArtifact':'e58146f3ec8c448dc23db87eebc2c52b8669deaed23ef44915ac77ce7b5f65f0','newRuntimeShaderSHA':sha(p/'water-optics.mjs'),'changedOnly':'water-optics.mjs','protectedMJS':protected,'patch':{'file':patch.name,'bytes':patch.stat().st_size,'sha256':sha(patch)},'checks':checks,'microAmplitude':band,'anisotropicFootprint':{'positions':positions,'uniformDepthWeights':uniform.tolist(),'mixedDepthWeights':edges.tolist()},'artifacts':{q:{'bytes':(p/q).stat().st_size,'sha256':sha(p/q)}for q in ['SOL-A02-Water-hq.html','SOL-A02-Water-compact.html']},'nativeStatus':'NOT_RUN','oldEightFrozenMasks':'UNCHANGED_NOT_RETESTED','ownerAcceptance':False}
(p/'R18-WATER-R2-CPU-receipt.json').write_text(json.dumps(receipt,indent=2))
print(len(checks),'/ ',len(checks),'guards passed;',receipt['patch'],receipt['artifacts'])
