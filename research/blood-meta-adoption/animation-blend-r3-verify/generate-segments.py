"""Partition exact private BIR3 into bounded VM packets, each adjacent packet
includes exact previous event overlap; no source observation or test relaxed."""
from pathlib import Path
import struct,zlib,base64,json,hashlib
p=Path.cwd();raw=(p/'actual-private.bir').read_bytes();meta=json.load(open('actual-private-meta.json'));assert hashlib.sha256(raw).hexdigest()==meta['traceSHA']
magic,n,stride,zero=struct.unpack_from('<4sIII',raw);assert magic==b'BIR3' and stride==1044 and len(raw)==16+n*stride and zero==0
rows=[raw[16+i*stride:16+(i+1)*stride]for i in range(n)]
def serials(row,off):
 a=struct.unpack_from('<85I',row,off);return [a[13+i*9]for i in range(a[4])]
h=max(serials(rows[0],24));boundaries=[];lines=['// PRIVATE generated bounded actual trace; never publish this file.', 'pub fn blendqa.segment(i:u64)->Vec<u8> fails {std.Malformed,std.compress.deflate.Error} {',' let z=match i {']
size=32 # explicit conservative partition after default 64MiB VM resource refusal
for start in range(0,n,size):
 i=len(boundaries);end=min(n,start+size);overlap=int(start>0);before=h
 for row in rows[start:end]:
  for x in serials(row,364):
   if x not in serials(row,24):
    assert x==h+1;h=x
 rs=rows[start-overlap:end];b=struct.pack('<4sIII',magic,len(rs),stride,0)+b''.join(rs);z=zlib.compress(b,9);assert zlib.decompress(z)==b
 s=base64.b64encode(z).decode();lines.append((' _' if end==n else ' '+str(i))+' => std.enc.base64_decode_vec(b"'+s+'",.Standard)?,')
 boundaries.append({'index':i,'start':start,'count':end-start,'overlap':overlap,'initialHigh':before,'finalHigh':h,'packetSHA':hashlib.sha256(b).hexdigest(),'packetBytes':len(b)})
assert h==678 and sum(x['count']for x in boundaries)==n
lines+=[' }',' std.compress.deflate.inflate_zlib(z,.{max_out:'+str(16+(size+1)*stride)+',max_blocks:1000,size_hint:'+str(16+(size+1)*stride)+'})?','}']
for s in boundaries:
 i=s['index'];lines.append(f'test "VM bounded actual segment {i:03d}" {{ let d=blendqa.segment({i})?; assert blendqa.segment_check(d,{s["start"]},{s["count"]},{s["overlap"]},{s["initialHigh"]},{s["finalHigh"]})==0 }}')
(p/'segments-private.blood').write_text('\n'.join(lines)+'\n');(p/'segments-private-meta.json').write_text(json.dumps({'events':n,'partitionSize':size,'segments':boundaries,'finalHighest':h},indent=2)+'\n');print('segments',len(boundaries),'maxpacket',max(x['packetBytes']for x in boundaries),'highest',h)
