from pathlib import Path
import json,os,hashlib,numpy as np
P=Path(__file__).resolve().parent;R=P.parent/'neon-city-r17-vct'
os.chdir(R)
# Exact existing source native VCT and cone trace, not new approximated mip estimator.
import sys
sys.path.insert(0,str(R));from vct_native import pyramid
src=(R/'bake-cache.py').read_text();exec(src.split('r=[]\nfor q in sel:')[0])
over=json.loads((P/'overlap-receipt.json').read_text());m=next(q for q in over if q['region']==3)
assert m['emitterId']==248 and m['sharedRadianceCells']==0 and m['sourceAlphaExact']
a=np.load(R/'private-voxels-249.npy');d=np.load(P/'dynamic-voxels-r3.npy');assert np.array_equal(a[:,:,:,3],d[:,:,:,3])
assert not np.any((a[:,:,:,:3]>0)&(d[:,:,:,:3]>0))
raw=np.frombuffer((R/'gi-atlas.bin').read_bytes(),np.uint8).reshape(208,52,78,3)
def cache(v):
 levels,native=pyramid(v);tr=[trace(v,levels,k) for k in range(6)];return np.stack(tr),native
def byte(x):return np.rint(np.clip(x,0,1)*255).astype(np.uint8)
st,ns=cache(a);st8=byte(st)
for k in range(6):
 x=(k%3)*26;y=(k//3)*26;z0=3*26
 ref=raw[z0:z0+26,y:y+26,x:x+26]
 assert np.array_equal(ref,np.pad(st8[k],((1,1),(1,1),(1,1),(0,0)),mode='edge')),('original static mismatch',k)
dy,nd=cache(d);dy8=byte(dy)
def q(t):return .82+.18*np.sin(t*7.0+248*3.17)*np.sin(t*19.0+248)
r=[]
for label,t,fac in [('basis',None,1.),*[(str(t),t,q(t)) for t in (0,.25,1.25,4,7.3)]]:
 assert .64<=fac<=1.00000001
 v=a.copy();v[:,:,:,:3]=np.maximum(a[:,:,:,:3],np.rint(d[:,:,:,:3].astype(np.float64)*fac).astype(np.uint8));assert np.array_equal(v[:,:,:,3],a[:,:,:,3])
 tr,native=cache(v);oracle=byte(tr)
 # Real runtime would sample existing RGB8 static plus dynamic RGB8 basis
 # under the same fixed-alpha geometry; no existing static scalar approximation.
 pred=np.rint(np.clip(st8.astype(float)+dy8.astype(float)*fac,0,255)).astype(np.uint8)
 err=np.abs(pred.astype(np.int16)-oracle.astype(np.int16))
 false=(oracle==0)&(pred>1)
 row={'phase':label,'time':t,'q':float(fac),'channels':err.size,'maxLsb':int(err.max()),'meanLsb':float(err.mean()),'nonexact':int((err>0).sum()),'over1':int((err>1).sum()),'over2':int((err>2).sum()),'falseLightOver1':int(false.sum()),'actualChangedFromStatic':int((oracle!=st8).sum()),'nativeMipMaxLsb':max(x['max'] for x in native),'pass':bool(err.max()<=2 and err.mean()<=.10 and not false.any())}
 print(row,flush=True);r.append(row);(P/'basis-receipt.partial.json').write_text(json.dumps(r,indent=2))
atlasDyn=np.zeros((26,52,78,3),np.uint8)
for k in range(6):
 x=k%3*26;y=k//3*26;atlasDyn[:,y:y+26,x:x+26]=np.pad(dy8[k],((1,1),(1,1),(1,1),(0,0)),mode='edge')
bytes0=atlasDyn.tobytes();(P/'dynamic-basis-private.bin').write_bytes(bytes0)
result={'status':'SCOPED_PASS' if all(x['pass'] for x in r) else 'HOLD','region':3,'sourceSign':249,'emitterId':248,'sourceAlphaExact':True,'staticR17AtlasExact':True,'threeDTextureBytes':len(bytes0),'dynamicBasisSHA':hashlib.sha256(bytes0).hexdigest(),'qFormulaSourceExact':True,'tests':r,'originalStaticMipNativeMaxLsb':max(x['max'] for x in ns),'newDynamicMipNativeMaxLsb':max(x['max'] for x in nd),'notRuntimeIntegration':True}
(P/'basis-receipt.json').write_text(json.dumps(result,indent=2));print(result['status'],flush=True)
