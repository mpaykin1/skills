"""Independent source-agnostic W04 metrics: original pure normal proxy and separately measured physical support.
No pixel exceptions, source-dependent masks, threshold widening, or owner acceptance.
"""
from pathlib import Path
import argparse,json,hashlib,zlib
import numpy as np
from scipy.ndimage import binary_dilation
P=Path(__file__).resolve().parent;sha=lambda b:hashlib.sha256(b).hexdigest()
def rgb(a):
 a=np.asarray(a)
 if a.ndim!=3 or a.shape[2]!=3 or a.dtype.kind not in 'iu' or np.any(a<0)or np.any(a>255):raise ValueError('RGB shape/type/range')
 return a.astype(np.int16)
def support(normal,black,white):
 normal,black,white=map(rgb,(normal,black,white))
 if not(normal.shape==black.shape==white.shape):raise ValueError('incompatible view')
 # Inherited mask and dilation exactly preserved. No coordinate override.
 m=(normal[:,:,1]>205)&(normal[:,:,1]>normal[:,:,0]+55)&(normal[:,:,1]>normal[:,:,2]+55)
 old=binary_dilation(m,iterations=3)
 d=white-black
 valid=bool(np.all(d>=0) and np.any(d>0))
 physical=np.max(d,2)>0
 return {'old':old,'physical':physical,'markerValid':valid,'markerDeltaMax':np.max(d,2),'oldMaskPixels':int(old.sum()),'physicalMaskPixels':int(physical.sum()),'negativeMarkerPixels':int((d.min(2)<0).sum()),'oldMaskSHA256':sha(old.tobytes()),'physicalMaskSHA256':sha(physical.tobytes())}
def metrics(on,off,masks,black,white,black_source=None,white_source=None,restored=None):
 on,off,black,white=map(rgb,(on,off,black,white))
 if not(on.shape==off.shape==black.shape==white.shape):raise ValueError('incompatible source')
 for s in ('old','physical'):
  if masks[s].shape!=on.shape[:2]:raise ValueError('incompatible mask')
 d=np.max(np.abs(on-off),2);above=d>=3;changed2=int((d>=2).sum());changed3=int(above.sum());minimum=max(5,on.shape[0]*on.shape[1]*.0001);enough=changed2>=minimum
 oldoutside=int((above&~masks['old']).sum());outside=int((above&~masks['physical']).sum());vals=masks['markerDeltaMax'][above&masks['physical']]
 invariant=None if black_source is None or white_source is None else bool(np.array_equal(rgb(black_source),black)and np.array_equal(rgb(white_source),white))
 exact=None if restored is None else bool(np.array_equal(rgb(restored),on))
 return {'changedAt2':changed2,'changedAt3':changed3,'unchangedMinAt2':minimum,'oldOutsideAt3':oldoutside,'oldStrictProxyPass':bool(enough and oldoutside==0),'physicalOutsideAt3':outside,'physicalObservedIsolation':bool(enough and outside==0 and masks['markerValid']),'markerInvariance':invariant,'restoreExact':exact,'prospectivePhysicalCandidatePass':bool(enough and outside==0 and masks['markerValid'] and invariant is True and exact is True),'minimumVisibleMarkerDeltaOnChanged':int(vals.min())if vals.size else None,'maxVisibleMarkerDeltaOnChanged':int(vals.max())if vals.size else None}
class Proof:
 def __init__(self,dir):
  self.dir=Path(dir);self.p=json.loads((self.dir/'native-proof.json').read_text());raw=(self.dir/'native-rgba.bin').read_bytes();self.A=[];assert sha(raw)==self.p['archiveSHA256']
  for r in self.p['records']:
   a=np.frombuffer(zlib.decompress(raw[r['offset']:r['offset']+r['bytes']]),np.uint8).copy().reshape(r['shape'])
   if r['base'] is not None:a^=self.A[r['base']]
   assert sha(a.tobytes())==r['rgbaSHA256'];self.A.append(a)
 def get(self,n):return self.A[self.p['frames'][n]['record']][:,:,:3]
 def hash(self,n):return self.p['frames'][n]['pngSHA256']
 def has(self,n):return n in self.p['frames']
def adversarial():
 h,w=24,24;B=np.zeros((h,w,3),np.uint8);Q=B.copy();N=B.copy();A=B.copy()
 # Pure opaque water plus genuine visibly mixed subpixel edge at disjoint location.
 Q[2:5,2:5]=255;N[2:5,2:5]=[128,255,128]
 Q[12:15,12:15]=64;N[12:15,12:15]=[36,97,32]
 O=A.copy();O[2:5,2:5]=6;O[12:15,12:15]=3
 M=support(N,B,Q);tests={}
 f=lambda o=O,b=B,q=Q,r=A,m=M:metrics(A,o,m,B,Q,b,q,r)
 t=f();tests['real_partial_coverage_old_proxy_fails_but_physical_isolation']=not t['oldStrictProxyPass']and t['prospectivePhysicalCandidatePass']and t['oldOutsideAt3']==9 and t['physicalOutsideAt3']==0
 leak=O.copy();leak[23,23]=3;t=f(leak);tests['actual_dry_pixel_is_not_excused']=not t['prospectivePhysicalCandidatePass'] and t['physicalOutsideAt3']==1
 q=Q.copy();q[23,23]=255;t=f(q=q);tests['source_dependent_mask_rejected']=not t['prospectivePhysicalCandidatePass']and t['markerInvariance'] is False
 r=A.copy();r[0,0]=1;t=f(r=r);tests['non_exact_restore_rejected']=not t['prospectivePhysicalCandidatePass']and t['restoreExact'] is False
 t=f(o=A);tests['source_no_effect_rejected']=not t['prospectivePhysicalCandidatePass']and not t['oldStrictProxyPass']
 bad=Q.copy();base=B.copy();base[20,20]=12;t=f(m=support(N,base,bad));tests['negative_marker_difference_rejected']=not t['prospectivePhysicalCandidatePass']
 try: support(N[:3],B,Q);tests['shape_mismatch_rejected']=False
 except ValueError:tests['shape_mismatch_rejected']=True
 assert all(tests.values()),tests
 return tests
def observed():
 old=Proof(P/'proof-r2-matched-sources');cov=Proof(P/'proof-r2-water-coverage')
 assert old.hash('hero')==cov.hash('normal-on') and old.hash('reflection-arches-off')==cov.hash('normal-arches-off')
 assert np.array_equal(old.get('hero'),cov.get('normal-on'))and np.array_equal(old.get('reflection-arches-off'),cov.get('normal-arches-off'))
 assert not any(old.p[k]or cov.p[k]for k in ('errors','network'))
 B,Q=cov.get('black-on'),cov.get('white-on');M=support(old.get('water-source-mask'),B,Q);out={}
 for n in ('lamp','moon','arches','city','tram'):
  name='reflection-'+n+'-off'
  if not old.has(name):continue
  b,q,r=(cov.get('black-arches-off'),cov.get('white-arches-off'),cov.get('normal-restored'))if n=='arches'else(None,None,None)
  out[n]=metrics(old.get('hero'),old.get(name),M,B,Q,b,q,r)
 return M,out
def full(dir):
 p=Proof(dir);assert p.hash('normal-on')=='c4b8d3077b319a3bd03d7422b61a1a747bc5c4f0279d2fad9c594b8490b52bac'
 B,Q=p.get('black-on'),p.get('white-on');M=support(p.get('strict-normal-debug'),B,Q);o={}
 for n in ('lamp','moon','arches','city','tram'):
  if not p.has('normal-'+n+'-off'):continue
  b,q,r=[p.get(k)if p.has(k)else None for k in ('black-'+n+'-off','white-'+n+'-off','normal-'+n+'-restored')]
  o[n]=metrics(p.get('normal-on'),p.get('normal-'+n+'-off'),M,B,Q,b,q,r)
 return p,M,o
if __name__=='__main__':
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--full',type=Path);ap.add_argument('--out',type=Path,default=P/'R18-WATER-R2-PROSPECTIVE-W04-CPU.json');a=ap.parse_args();tests=adversarial()
 if a.full: p,M,results=full(a.full);errors=p.p['errors'];network=p.p['network']
 else:M,results=observed();errors=[];network=[]
 out={'scope':'Separate prospective native physical isolation metric, old strict proxy unchanged. No threshold or source-dependent classification. Existing 85 and artistic gates unaffected. CPU synthetic fixtures test metric logic only; observed inputs are actual native captures.','method':'same actual water fragment black/white marker after same SDF/depth, invariant whole-frame markers per contributor; every changed>=3 pixel must lie in independent positive marker support, zero outside, original minimum changedAt2 unchanged.','mask':{k:v for k,v in M.items()if not isinstance(v,np.ndarray)},'tests':tests,'results':results,'unrun':[n for n in ('lamp','moon','arches','city','tram')if n not in results or results[n]['markerInvariance'] is None],'errors':errors,'network':network,'status':'PROSPECTIVE_ALL5_TECHNICAL_CANDIDATE'if len(results)==5 and all(v['prospectivePhysicalCandidatePass']for v in results.values())and not errors and not network else 'PARTIAL_OBSERVATIONS_ONLY','oldStrictProxyAll5Pass':len(results)==5 and all(v['oldStrictProxyPass']for v in results.values()),'formalW04Accepted':False}
 a.out.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
