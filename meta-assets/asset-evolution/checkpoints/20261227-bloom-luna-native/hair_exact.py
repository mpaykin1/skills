import pathlib,numpy as np,json,zstandard
r=pathlib.Path(__file__).parent
layout=json.loads((r/'hair-layout.json').read_text());parts=json.loads((r/'exact/parts.json').read_text());o=r/'hair-exact';o.mkdir(exist_ok=True)
streams=[]
for i,p in enumerate(parts):
 if p['layer']==0:
  p['type']='meshopt';streams.extend([(r/'exact'/f'{i}.vm').read_bytes(),(r/'exact'/f'{i}.im').read_bytes()]);continue
 p['type']='ribbon-exact';a=np.fromfile(r/'exact'/f'{i}.v','<u4').reshape(-1,9);indices=np.fromfile(r/'exact'/f'{i}.i','<u4')
 pos=0;ii=[];groups=[];sections=[[],[],[],[]]
 for n,steps,count in layout:
  if n!=p['name']:continue
  v=a[pos:pos+count*2*(steps+1)].reshape(count,steps+1,2,9)
  attrs=v[:,0,0,3:9];assert np.all(v[...,3:9]==attrs[:,None,None,:])
  start=v[:,0,0,:3];walk=np.bitwise_xor(v[:,1:,0,:3],v[:,:-1,0,:3]).reshape(-1,3);span=np.bitwise_xor(v[:,:,1,:3],v[:,:,0,:3]).reshape(-1,3)
  # byte lanes: bitwise source float prediction, no quantization.
  for j,x in enumerate([start,attrs,walk,span]):sections[j].append(x.astype('<u4').T.copy().view('u1').reshape(-1,4).T.copy().tobytes())
  back=np.zeros(v.shape,'<u4');back[:,:,0,:3]=np.concatenate([start[:,None,:],np.bitwise_xor(start[:,None,:],np.bitwise_xor.accumulate(walk.reshape(count,steps,3),axis=1))],axis=1)
  back[:,:,1,:3]=np.bitwise_xor(back[:,:,0,:3],span.reshape(count,steps+1,3));back[...,3:9]=attrs[:,None,None,:]
  assert np.array_equal(back,v)
  step_ix=np.arange(steps,dtype='u4')[:,None]*2+np.array([0,1,2,1,3,2],dtype='u4')[None,:]
  ix=(step_ix.ravel()[None,:]+(pos+np.arange(count,dtype='u4')*(steps+1)*2)[:,None]).ravel();ii.append(ix)
  pos+=count*2*(steps+1);groups.append([steps,count])
 assert pos==len(a) and np.array_equal(np.concatenate(ii),indices)
 chunks=[b''.join(c) for c in sections];p['groups']=groups;p['ribbonSections']=[len(c) for c in chunks];streams+=chunks
data=b''.join(streams)
z=zstandard.ZstdCompressor(level=15).compress(data);(o/'stream.zst').write_bytes(z);(o/'parts.json').write_text(json.dumps(parts,indent=2))
print('lossless source ribbon',len(data),len(z))
