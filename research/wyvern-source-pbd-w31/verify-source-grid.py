"""Reusable owner-authorized Source Sail gate: ordered actual indices and exact source weights.
No embedded assets or model-specific calibration. Requires locally decoded source accessors.
"""
import argparse,json,numpy as np,zlib
from pathlib import Path
def run(a):
 j=json.loads(a.gltf.read_text());p=next(m['primitives'][0]for m in j['meshes']if m['name']==a.mesh);s=json.loads(a.spec.read_text());at=p['attributes']
 def acc(k):
  ac=j['accessors'][k];dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[ac['componentType']];return np.fromfile(a.decoded/f'accessor-{k}.bin',dt)
 P=acc(at['POSITION']).reshape(-1,3);pgen=np.fromfile(a.generated/'pos.bin','<f4').reshape(-1,3)
 N=np.fromfile(a.generated/'normals.bin','<f4').reshape(-1,3);T=acc(p['indices']).reshape(-1,3)
 J=acc(at['JOINTS_0']).reshape(-1,4);W=acc(at['WEIGHTS_0']).reshape(-1,4)
 jgen=np.fromfile(a.generated/'joint.bin','u1').reshape(-1,4);wgen=np.fromfile(a.generated/'weight.bin','<f4').reshape(-1,4)
 if P.shape!=pgen.shape or N.shape!=P.shape or len(P)!=s['sourceVertices'] or J.shape!=jgen.shape or W.shape!=wgen.shape:raise ValueError('source shape mismatch')
 def sort_skin(J,W):
  j=np.where(W==0,0,J);o=np.lexsort((W,j),axis=1);return np.take_along_axis(j,o,1),np.take_along_axis(W,o,1)
 oj,ow=sort_skin(J,W);gj,gw=sort_skin(jgen,wgen)
 if not(np.array_equal(oj,gj)and np.array_equal(ow,gw)):raise ValueError('source skin mismatch')
 alts=[];k=0
 for ri,r in enumerate(s['records']):
  for i in range(r['m']):
   for c in range(r['n']):
    x=r['start']+i*(r['n']+1)+c;y=x+1;z=x+r['n']+2;w=x+r['n']+1
    x,y,z,w=(y,z,w,x)if r['flip']else(x,w,z,y)
    if np.array_equal(T[k:k+2],[[x,y,z],[x,z,w]]):pass
    elif np.array_equal(T[k:k+2],[[x,y,w],[y,z,w]]):alts.append([ri,i,c])
    else:raise ValueError(f'ordered source triangle mismatch {ri}/{i}/{c}')
    k+=2
 if k!=len(T):raise ValueError('triangle count')
 a.diagonals.write_text(json.dumps({'alternate':alts}))
 r={'sourceVertices':len(P),'sourceTriangles':len(T),'sourcePositionMaxPreCorrection':float(np.max(abs(P-pgen))),'orderedTrianglesExact':True,'sourcePositionCRC':zlib.crc32(P.tobytes()),'sourceTriangleCRC':zlib.crc32(T.astype('<u4').tobytes()),'alternateCount':len(alts),'missingNormals':int(np.count_nonzero(np.linalg.norm(N,axis=1)<.5)),'sourceSortedWeightsExact':True}
 a.receipt.write_text(json.dumps(r,indent=2));print(json.dumps(r))
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for n in ['gltf','decoded','generated','spec','diagonals','receipt']:p.add_argument('--'+n,type=Path,required=True)
 p.add_argument('--mesh',default='Sail');run(p.parse_args())
