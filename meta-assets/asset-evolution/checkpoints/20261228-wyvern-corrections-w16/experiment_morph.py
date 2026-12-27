import json,zlib,zstandard,numpy as np,pathlib,time
r=pathlib.Path('.');zc=zstandard.ZstdCompressor(level=19)
def varints(b,n):
 v=np.empty(n,np.uint32);i=0;st=0;s=0
 for x in b:
  st|=(x&127)<<s
  if x<128:
   v[i]=st;i+=1;st=s=0
  else:s+=7
 assert i==n and not s
 return v
def enc(v):
 v=np.asarray(v,dtype=np.uint32).ravel()
 # optimized varint output via Python loop; n~2M, 1-2s 
 o=bytearray()
 for z in v:
  z=int(z)
  while z>127:o.append((z&127)|128);z>>=7
  o.append(z)
 return bytes(o)
def bits(v):
 v=np.asarray(v,dtype=np.uint32)
 # field-wise bit planes, each stream/matrix row has same n values
 parts=[]
 for a in v:
  m=int(a.max()).bit_length()
  parts.append(bytes([m]));parts.extend(np.packbits(((a>>k)&1).astype('u1'),bitorder='little').tobytes() for k in range(m))
 return b''.join(parts)
def group_var(v,width):
 return b''.join(enc(v[:,i:i+width].T) for i in range(0,v.shape[1],width))
for n in ['Ironback','Needlewing','Crownback','Reedclaw']:
 s=json.loads(zlib.decompress((r/'../w13m/recipes'/f'{n}.morph.deflate').read_bytes()));raw=(r/'../w13m/recipes'/f'{n}.morph-map.raw').read_bytes();prefix=raw[:s['fallbackMapLength']];at=len(prefix);a=[]
 for f in s['fields']:
  for l in f['length']:a.append(varints(raw[at:at+l],s['count']));at+=l
 assert at==len(raw);v=np.stack(a);ratio={};best=[]
 def test(k,data):
  z=zc.compress(prefix+data);ratio[k]=len(z);best.append((len(z),k,z));print(n,k,len(z),flush=True)
 print(n,'original',len((r/'../w13m/recipes'/f'{n}.morph-map.zst').read_bytes()),'max',v.max(),'nonzero',np.mean(v!=0),flush=True)
 # Original varints compressed exactly, plus compare reorder
 test('original',raw[len(prefix):])
 test('interleave36',enc(v.T))
 test('interleave12x3',b''.join(enc(v[i:i+3].T) for i in range(0,36,3)))
 test('interleavePositionNormal',b''.join(enc(v[i::6].T) for i in range(6)))
 test('blocks109',group_var(v,109))
 # split low byte and remaining high bytes (8-bit lane)
 test('bytePlanes',b''.join(((v>>(8*k))&255).astype('u1').tobytes() for k in range((int(v.max()).bit_length()+7)//8)))
 test('bytePlanesInterleave',b''.join(((v.T>>(8*k))&255).astype('u1').tobytes() for k in range((int(v.max()).bit_length()+7)//8)))
 test('bitPlanes',bits(v))
 # interleaved bit planes for all fields per vertex 
 b=v.T.ravel();test('bitPlanesInterleave',bits(b.reshape(1,-1)))
 # explicit sparse masks, exact varints of remaining nonzero entries
 masks=np.packbits((v!=0).astype('u1'),axis=1,bitorder='little').tobytes()
 test('sparse',masks+enc(v[v!=0]-1))
 masks=np.packbits((v.T!=0).astype('u1').ravel(),bitorder='little').tobytes();test('sparseInterleave',masks+enc(v.T[v.T!=0]-1))
 # separately extract high varints and low 7 bits, high mask implicit via low msb; low field-order or interleaved
 for k,b in [('splitLow',v.ravel()),('splitLowInterleave',v.T.ravel())]:
  low=((b&127)|((b>=128).astype('u4')<<7)).astype('u1').tobytes();test(k,low+enc(b[b>=128]>>7))
 best.sort();out={'name':n,'old':ratio['original'],'results':ratio,'best':best[0][:2]}
 (r/'recipes'/f'{n}.experiment.json').write_text(json.dumps(out,indent=2))
 print('BEST',out,flush=True)
