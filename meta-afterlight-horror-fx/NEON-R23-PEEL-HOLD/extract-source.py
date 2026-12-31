from pathlib import Path as P
import hashlib,zlib,zstandard as z,re,numpy as np,json
b=P('../neon-city-r22-recovery/NeonCityR21.html').read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest();assert sha(b)=='1a957ff190abb61ce8c4a399f45d67f0cd6aac841184b457ce70beef13614cf1'
tag=b'<script id="exact-sourcepack" type="application/octet-stream">';i=b.index(tag)+len(tag);j=b.index(b'</script>',i);su=b[j:];n=int(re.search(rb"unpack125\(document.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1]);a={v:i for i,v in enumerate(k for k in range(128)if k not in(0,13,60))}
buf=bytearray()
for k in range(i,j,7):
 v=0
 for x in b[k:k+7]:v=v*125+a[x]
 buf.extend(v.to_bytes(6,'big'))
raw=z.ZstdDecompressor().decompress(bytes(buf[:n]));assert len(raw)==19622604 and zlib.crc32(raw)==1911645825
prefix=18053331;assert sha(raw[:prefix])=='c71d0e524209f7769c90ccd400d2456b41c02e595e7e94fb6295e28b64653337'
rt=raw[prefix:];assert sha(rt)=='8de33519811832f0d4bb1741b5ecf54d2127215faf68bc8c61c27b668e4974a0';P('runtime-min.js').write_bytes(rt)
off=sum([1945640,1797732,1191680,5493714,65536]);pred=raw[off:off+261120];actual=[];k=0
for l in range(4):
 w=128>>l;h=4*w;plane=w*h;src=np.frombuffer(pred[k:k+3*plane],np.uint8).reshape(3,h,w);k+=3*plane;dst=np.zeros((h,w,3),np.uint8)
 for c in range(3):
  for y in range(h):
   for x in range(w):
    L=int(dst[y,x-1,c])if x else 0;U=int(dst[y-1,x,c])if y else 0;UL=int(dst[y-1,x-1,c])if x and y else 0;p=max(min(L,U),min(max(L,U),L+U-UL));dst[y,x,c]=(int(src[c,y,x])+p)&255
 actual.append(dst.tobytes())
 if l==0:
  for band in range(4):
   q=dst[band*128+2:band*128+126,2:126,2];print(band,'hist',np.percentile(q,[0,10,30,50,70,80,90,95,99,100]),'above128',int((q>128).sum()))
data=b''.join(actual);assert len(data)==261120 and zlib.crc32(data)==211519934;P('facade-source-rgb.bin').write_bytes(data)
P('source-receipt.json').write_text(json.dumps({'sourceSHA':sha(b),'protectedPrefixSHA':sha(raw[:prefix]),'runtimeSHA':sha(rt),'facadeSourceOffset':off,'originalFacadeRGBCRC':zlib.crc32(data),'originalFacadeRGBSHA':sha(data),'originalSourceRawPrefixBytes':prefix,'sourceRawCRC':zlib.crc32(raw)},indent=2))
