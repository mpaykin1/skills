import pathlib,numpy as np,json,hashlib,zstandard
r=pathlib.Path(__file__).parent
layout=json.loads((r/'hair-layout.json').read_text());parts=json.loads((r/'q16/parts.json').read_text())
out=r/'hair';out.mkdir(exist_ok=True);streams=[];size=0
for i,p in enumerate(parts):
 if p['layer']==0:
  v=(r/'q16'/f'{i}.vm').read_bytes();ix=(r/'q16'/f'{i}.im').read_bytes()
  streams.extend([v,ix]);p['type']='meshopt';continue
 p['type']='ribbon';a=np.fromfile(r/'q16'/f'{i}.v','<i2').reshape(-1,10);idx=np.fromfile(r/'q16'/f'{i}.i','<u4')
 pos=0;indices=[];sizes=[];groups=[];sections=[[],[],[],[]]
 # preserve source groups and original strand order
 for n,steps,count in layout:
  if n!=p['name']:continue
  v=a[pos:pos+count*2*(steps+1)].reshape(count,steps+1,2,10).astype('i4')
  attrs=v[:,0,0,3:9]
  assert np.all(v[...,3:9]==attrs[:,None,None,:])
  start=v[:,0,0,:3];walk=np.diff(v[:,:,0,:3],axis=1).reshape(-1,3);span=(v[:,:,1,:3]-v[:,:,0,:3]).reshape(-1,3)
  # Encode signed little-endian i16 fields explicitly transposed into scalar lanes.
  for j,x in enumerate([start,attrs,walk,span]):
   assert np.max(np.abs(x))<32768
   sections[j].append(x.astype('<i2').T.copy().tobytes())
  # Reconstruct, independently, every q16 vertex and actual triangle index.
  back=np.zeros(v.shape,np.int16)
  back[:,:,0,:3]=np.concatenate([start[:,None,:],start[:,None,:]+np.cumsum(walk.reshape(count,steps,3),axis=1)],axis=1)
  back[:,:,1,:3]=back[:,:,0,:3]+span.reshape(count,steps+1,3)
  back[...,3:9]=attrs[:,None,None,:]
  assert np.array_equal(back,v)
  steps_ix=np.arange(steps,dtype='u4')[:,None]*2+np.array([0,1,2,1,3,2],dtype='u4')[None,:]
  ii=(steps_ix.ravel()[None,:]+(pos+np.arange(count,dtype='u4')*(steps+1)*2)[:,None]).ravel()
  indices.append(ii);pos+=len(v.reshape(-1,10));groups.append([steps,count])
 assert pos==len(a) and np.array_equal(np.concatenate(indices),idx)
 chunks=[b''.join(x) for x in sections];p['groups']=groups;p['ribbonSections']=[len(c) for c in chunks];streams+=chunks
 print(p['name'],p['vertices'],len(groups),sum(n for s,n in groups),p['vertexPacked']+p['indexPacked'],sum(map(len,chunks)))
data=b''.join(streams)
z=zstandard.ZstdCompressor(level=15).compress(data)
(out/'stream.zst').write_bytes(z);(out/'parts.json').write_text(json.dumps(parts,indent=2))
print('hair source stream',len(data),len(z), 'q16Meshopt', (r/'q16/stream.zst').stat().st_size)
