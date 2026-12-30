import pathlib, hashlib, struct, zlib, binascii, subprocess, statistics,time,json
from PIL import Image
root=pathlib.Path.cwd().parent
out=pathlib.Path('/tmp/meta-blood-atlas-idat')
def unpack_png(p):
 b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;chunks=[];ihdr=None
 while i<len(b):
  n=struct.unpack_from('>I',b,i)[0]; k=b[i+4:i+8]; d=b[i+8:i+8+n]; c=struct.unpack_from('>I',b,i+8+n)[0];assert binascii.crc32(k+d)&0xffffffff==c
  if k==b'IHDR':ihdr=struct.unpack('>IIBBBBB',d)
  if k==b'IDAT':chunks.append(d)
  i+=12+n
  if k==b'IEND':break
 assert i==len(b);return b,ihdr,b''.join(chunks)
r=[]
for p in sorted((root/'time-engine-gauntlet/source-kit/maps').glob('*.png')):
 data,ihdr,ids=unpack_png(p);raw=zlib.decompress(ids)
 zid=out/'source.idat'; zraw=out/'source.filtered'; zid.write_bytes(ids);zraw.write_bytes(raw)
 row=dict(fixture=p.relative_to(root).as_posix(),sha=hashlib.sha256(data).hexdigest(),idat_sha=hashlib.sha256(ids).hexdigest(),filtered_sha=hashlib.sha256(raw).hexdigest(),width=ihdr[0],height=ihdr[1],bits=ihdr[2],color=ihdr[3],idat_bytes=len(ids),filtered_bytes=len(raw),blood_ms=[],zlib_ms=[])
 for turn in range(4):
  for kind in (('blood','zlib') if turn%2==0 else ('zlib','blood')):
   if kind=='blood':
    q=subprocess.run(['./inflate',str(zid),str(zraw),'16'],capture_output=True,text=True,check=True)
    for line in q.stdout.splitlines()[2:]:
     i,ns,n=map(int,line.split()); assert n==len(raw);row['blood_ms'].append(ns/1e6)
   else:
    for i in range(16):
     t=time.perf_counter_ns();actual=zlib.decompress(ids);elapsed=(time.perf_counter_ns()-t)/1e6;assert actual==raw
     if i>=2:row['zlib_ms'].append(elapsed)
 row.update(blood_median=statistics.median(row['blood_ms']),zlib_median=statistics.median(row['zlib_ms']),image_mode=Image.open(p).mode,rgba_sha=hashlib.sha256(Image.open(p).convert('RGBA').tobytes()).hexdigest())
 # reject checksum corruption or truncation (Blood verify cannot succeed)
 invalid=out/'bad.idat';invalid.write_bytes(ids[:-1]);q=subprocess.run(['./inflate',str(invalid),str(zraw),'1'],capture_output=True,text=True);assert q.returncode!=0;row['truncation_rejected']=True
 invalid.write_bytes(ids[:-1]+bytes([ids[-1]^1]));q=subprocess.run(['./inflate',str(invalid),str(zraw),'1'],capture_output=True,text=True);assert q.returncode!=0;row['checksum_rejected']=True
 print(row['fixture'],row['blood_median'],row['zlib_median'],flush=True);r.append(row);pathlib.Path('idat-receipt.json').write_text(json.dumps(r,indent=2))
