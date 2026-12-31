"""Generate private Blood observation functions from exact actual authorized BIR trace.
Never commit generated private files/trace. Public code includes generator only."""
from pathlib import Path
import struct,json,zlib,base64,hashlib
p=Path.cwd();raw=(p/'actual-private.bir').read_bytes();meta=json.load(open(p/'actual-private-meta.json'))
assert hashlib.sha256(raw).hexdigest()==meta['traceSHA']
magic,n,stride,zero=struct.unpack_from('<4sIII',raw);assert magic==b'BIR3' and stride==1044 and zero==0 and len(raw)==16+n*stride
z=zlib.compress(raw,9);assert zlib.decompress(z)==raw
lines=['// PRIVATE generated actual source trace, never public.', 'pub fn blendqa.observed()->Vec<u8> fails { std.Malformed, std.compress.deflate.Error } {',' let z=Vec.with_capacity<u8>('+str(len(z))+')']
for i in range(0,len(z),12000):
 s=base64.b64encode(z[i:i+12000]).decode();lines.append(' let x'+str(i)+'=std.enc.base64_decode_vec(b"'+s+'",.Standard)?');lines.append(' z.push_bytes(x'+str(i)+')')
lines+=[' std.compress.deflate.inflate_zlib(z,.{max_out:'+str(len(raw))+',max_blocks:10000,size_hint:'+str(len(raw))+'})?','}']
def slot(a):return 'BlendSlot {'+','.join(k+':'+str(v)for k,v in zip(['serial','id','dir','w','eff','time','duration','flags','tracks'],a))+'}'
def frame(a):
 h=a[:5];pose=a[5:13];slots=[a[13+i*9:13+(i+1)*9]for i in range(8)]
 return 'BlendFrame {'+','.join(k+':'+str(v)for k,v in zip(['id','target','elapsed','fade','n'],h))+',pose:['+','.join(map(str,pose))+'],slots:['+','.join(map(slot,slots))+']}'
def event(i):
 a=struct.unpack_from('<261I',raw,16+i*stride);return 'BlendEvent {'+','.join(k+':'+str(v)for k,v in zip(['seq','op','request','dir','verdict','dt'],a[:6]))+',before:'+frame(a[6:91])+',after:'+frame(a[91:176])+',advance:'+frame(a[176:261])+'}'
indices=[meta['witnesses']['firstReentry'],meta['witnesses']['retrigger'],meta['witnesses']['rejection'],meta['witnesses']['reorder']]+[17,91,172,309,410,593,801,1007,1303,1655,1991,2399]
assert len(set(indices))==16
lines+=['pub fn blendqa.witness(i:u64)->BlendEvent {match i {']
for j,i in enumerate(indices):lines.append((' _' if j==len(indices)-1 else ' '+str(j))+' => '+event(i)+',')
lines+=['}}','pub fn blendqa.old_pose()->[u64;8] {['+','.join(map(str,meta['witnesses']['oldR2AfterPoseHashWords']))+']}']
(p/'observed-private.blood').write_text('\n'.join(lines)+'\n');print('embedded private',len(raw),len(z),(p/'observed-private.blood').stat().st_size)
