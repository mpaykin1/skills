"""Encode source-derived exact vertex-word residuals; caller supplies authorized source and decoded reference."""
import argparse,pathlib,struct,json,hashlib,zstandard as z,numpy as np
def parse(path):
 b=path.read_bytes();l=struct.unpack_from('<I',b,12)[0]
 if b[:4]!=b'glTF':raise ValueError('GLB header')
 return json.loads(b[20:20+l]),b[28+l:]
def encode(master,decoded,output,topology_view,vertex_count,adj,raw_views):
 j,b=parse(master);jr,br=parse(decoded)
 def raw(i):
  v=jr['bufferViews'][i];return br[v['byteOffset']:v['byteOffset']+v['byteLength']]
 # The reference must be actual decoder output; runtime independent SHA verification required.
 tri=np.frombuffer(raw(topology_view),np.dtype('<u4')).reshape(-1,3);n=vertex_count
 if not n or tri.max()>=n:raise ValueError('index range')
 prev=np.full(n,-1,dtype=np.int64)
 for k in range(3):
  for m in range(3):
   if k==m:continue
   a=tri[:,k];c=tri[:,m];ok=a>c;np.maximum.at(prev,a[ok],c[ok])
 p=np.where(prev>=0,prev,np.maximum(np.arange(n)-1,0));p[0]=0
 chunks=[];modes=[]
 for i,v in enumerate(j['bufferViews']):
  e=v.get('extensions',{}).get('EXT_meshopt_compression',v);q=b[e.get('byteOffset',0):e.get('byteOffset',0)+e['byteLength']]
  if i in adj:
   k=adj[i]
   if k not in (4,8) or len(raw(i))!=n*k:raise ValueError('stride and vertex count')
   f=np.frombuffer(raw(i),np.dtype('<u2')).reshape(-1,k//2);delta=f-f[p];delta[0]=f[0];s=delta.view(np.int16).astype(np.int32);t=((s<<1)^(s>>15)).astype(np.dtype('<u2'))
   q=t.view(np.uint8).reshape(-1,k).T.copy().tobytes();modes.append('adj'+str(k))
  elif i in raw_views:
   q=raw(i);modes.append('raw')
  else:modes.append('keep')
  chunks.append(q)
 h=json.dumps({'j':j,'modes':modes,'lengths':[len(x) for x in chunks],'n':n,'topologyView':topology_view,'oracle':[hashlib.sha256(raw(i)).hexdigest() for i in range(len(chunks))]},separators=(',',':')).encode()
 payload=struct.pack('<I',len(h))+h+b''.join(chunks);payload=z.ZstdCompressor(level=19).compress(payload);output.write_bytes(payload)
 print(json.dumps({'exactMasterBytes':master.stat().st_size,'payloadBytes':len(payload),'payloadSha256':hashlib.sha256(payload).hexdigest()}))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('master',type=pathlib.Path);p.add_argument('decoded',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);p.add_argument('--topology-view',type=int,required=True);p.add_argument('--vertex-count',type=int,required=True);p.add_argument('--adj',action='append',default=[],help='view:stride');p.add_argument('--raw-view',action='append',type=int,default=[])
 a=p.parse_args();encode(a.master,a.decoded,a.output,a.topology_view,a.vertex_count,{int(x.split(':')[0]):int(x.split(':')[1]) for x in a.adj},a.raw_view)
