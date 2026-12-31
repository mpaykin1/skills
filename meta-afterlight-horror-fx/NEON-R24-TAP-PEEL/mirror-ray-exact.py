from pathlib import Path
import numpy as np,json,hashlib
p=Path.cwd();root=p.parent/'neon-city-r22-recovery'/'source-world';m=json.loads((root/'manifest.json').read_text());r=json.loads((p/'native-linked/receipt.json').read_text())
row=next(x for x in r['rows']if x['orientation']=='P'and x['view']=='ground0'and x['pass']=='mirror');assert len(row['details'])==1
d=row['details'][0];assert d['correctedReceiverMarkerExact'] and d['oldBroadReceiverMarkerExact'];ray=d['correctedSourceRay'];eye=np.array(ray['eye']);direction=np.array(ray['ray']);gpu=np.array(ray['world'])
nearest=None;allHits=[];protected=0;excluded=[]
for q in m:
 i=q['i'];bp=(root/f'{i}.p').read_bytes();bi=(root/f'{i}.i').read_bytes();assert hashlib.sha256(bp).hexdigest()==q['positionsSHA'] and hashlib.sha256(bi).hexdigest()==q['indicesSHA']
 if q['name']=='Actual continuous bent source road':excluded.append({'name':q['name'],'triangles':q['triangles']});continue
 v=np.frombuffer(bp,np.float32).reshape(-1,3).astype(np.float64);ind=np.frombuffer(bi,np.uint32).reshape(-1,3);assert len(ind)==q['triangles'];protected+=len(ind)
 for off in range(0,len(ind),131072):
  f=ind[off:off+131072];a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]];e1=b-a;e2=c-a
  h=np.cross(np.broadcast_to(direction,e2.shape),e2);det=np.einsum('ij,ij->i',e1,h);ok=np.abs(det)>1e-12
  iv=np.zeros_like(det);iv[ok]=1/det[ok];s=eye-a;u=np.einsum('ij,ij->i',s,h)*iv;qq=np.cross(s,e1);vv=qq@direction*iv;t=np.einsum('ij,ij->i',e2,qq)*iv
  ok &= (u>=-1e-10)&(vv>=-1e-10)&(u+vv<=1+1e-10)&(t>.12)&(t<400)&(eye[1]+direction[1]*t>=-.015)
  for k in np.flatnonzero(ok):
   pos=eye+direction*t[k];hit={'instance':q['name'],'triangle':int(off+k),'distance':float(t[k]),'position':pos.tolist(),'gpuPointGapM':float(np.linalg.norm(pos-gpu)),'barycentric':[float(1-u[k]-vv[k]),float(u[k]),float(vv[k])]}
   allHits.append(hit)
allHits.sort(key=lambda x:x['distance']);assert excluded and allHits
out={'actualPriorPixel':d['xy'],'sourceGeometryTriangleCountTested':protected,'excludedExactlyLikeMirrorRenderer':excluded,'gpuDepth24':d['correctedDepth24'],'gpuDepthWorld':gpu.tolist(),'originalQPickRoad':ray['hit'],'nearestMirrorEligibleSource':allHits[0],'nearestHits':allHits[:5],'matchWithin1cm':allHits[0]['gpuPointGapM']<.01,'scope':'actual exact original world mesh independent CPU ray, reflection road and below-water fragment discard same original C1. Existing legacy fallback still excluded only in diagnostic. No mask change.'}
(p/'mirror-ray-exact-receipt.json').write_text(json.dumps(out,indent=2));print(out)
