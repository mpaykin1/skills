"""A reversible layout, not a second quantization: separated uint16 byte planes and per-fixture index deltas; gzip is decoded by stock browser APIs."""
import gzip,struct,base64,hashlib
N=426
def encode(raw):
 heads=bytearray();lanes=[bytearray()for _ in range(6)];inds=bytearray();o=0
 for _ in range(N):
  n,t=struct.unpack_from('<HH',raw,o);heads.extend(raw[o:o+28]);o+=28
  for i in range(n):
   for k in range(3):
    lo,hi=raw[o:o+2];o+=2;lanes[k*2].append(hi);lanes[k*2+1].append(lo)
  wide=n>=256;w=2 if wide else 1;mask=65535 if wide else 255;last=0
  for i in range(t):
   now=int.from_bytes(raw[o:o+w],'little');o+=w;inds.extend(((now-last)&mask).to_bytes(w,'little'));last=now
 assert o==len(raw);return gzip.compress(bytes(heads)+b''.join(lanes)+bytes(inds),compresslevel=9,mtime=0)
def decode(blob):
 b=gzip.decompress(blob);H=28*N;ct=sum(struct.unpack_from('<H',b,28*i)[0]for i in range(N));j=H+6*ct;v=0;wout=bytearray()
 for i in range(N):
  h=b[28*i:28*(i+1)];wout.extend(h);n,t=struct.unpack_from('<HH',h);w=2 if n>=256 else 1;mask=65535 if w==2 else 255
  for a in range(n):
   for k in range(3):wout.extend((b[H+(2*k+1)*ct+v],b[H+2*k*ct+v]))
   v+=1
  pre=0
  for t0 in range(t):
   pre=(pre+int.from_bytes(b[j:j+w],'little'))&mask;j+=w;wout.extend(pre.to_bytes(w,'little'))
 assert j==len(b);return bytes(wout)
