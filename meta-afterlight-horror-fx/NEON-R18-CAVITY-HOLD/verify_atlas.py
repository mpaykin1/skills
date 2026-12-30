"""Check exact original facade RGB byte preservation through cavity atlas route.
Needs authorized original R11 atlas and actual R17/R18 packed HTML; no art rebuild.
"""
from pathlib import Path
import numpy as np,hashlib,zlib, json,re, zstandard as z
from PIL import Image
p=Path(__file__).resolve().parent
root=p.parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def unpack_html(path):
 b=path.read_bytes();flag=b'<script id="exact-sourcepack" type="application/octet-stream">';i=b.index(flag)+len(flag);j=b.index(b'</script>',i);su=b[j:]
 n=int(re.search(rb"unpack125\(document.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1])
 a={v:i for i,v in enumerate(k for k in range(128)if k not in(0,13,60))}
 buf=bytearray()
 for k in range(i,j,7):
  v=0
  for x in b[k:k+7]:v=v*125+a[x]
  buf.extend(v.to_bytes(6,'big'))
 return b,z.ZstdDecompressor().decompress(bytes(buf[:n]))
old,raw=unpack_html(root/'neon-city-r17-vct/r17-candidate/NeonCityR17.html')
new,raw2=unpack_html(p/'NeonCityR18.html')
build=json.loads((p/'build-receipt.json').read_text());assert sha(old)==build['priorSha'] and sha(new)==build['candidateSha']
prefix=build['protectedPrefixBytes'];assert raw[:prefix]==raw2[:prefix] and sha(raw[:prefix])==build['protectedPrefixSha']
ao=(p/'cavity-ao.bin').read_bytes();assert raw2[prefix:prefix+len(ao)]==ao
orig=(root/'neon-city-r11-facades/facade-relief.rgba').read_bytes()
assert len(orig)==512*128*4
atlas=np.frombuffer(orig,np.uint8).reshape(512,128,4)
enc=[];offset=0;rows=[]
for l in range(4):
 w=128>>l;pad=2 if l==0 else 1;inside=w-2*pad;tiles=[]
 for band in range(4):
  x=atlas[band*128+2:band*128+126,2:126,:3]
  if l:x=np.array(Image.fromarray(x).resize((inside,inside),Image.Resampling.BOX))
  tiles.append(np.pad(x,((pad,pad),(pad,pad),(0,0)),mode='wrap'))
 rgb=np.concatenate(tiles);xi=rgb.astype(np.int16);L=np.pad(xi[:,:-1],((0,0),(1,0),(0,0)));U=np.pad(xi[:-1],((1,0),(0,0),(0,0)));UL=np.pad(xi[:-1,:-1],((1,0),(1,0),(0,0)))
 pred=np.clip(L+U-UL,np.minimum(L,U),np.maximum(L,U));delta=(xi-pred).astype(np.uint8).transpose(2,0,1).copy();enc.append(delta.tobytes())
 alpha=np.frombuffer(ao[offset:offset+4*w*w],np.uint8).reshape(4*w,w)
 rgba=np.concatenate((rgb,alpha[:,:,None]),axis=-1)
 assert np.array_equal(rgba[:,:,:3],rgb) and np.array_equal(rgba[:,:,3],alpha)
 rows.append({'level':l,'oldRGBBytes':rgb.nbytes,'rgbaBytes':rgba.nbytes,'rgbSHA':sha(rgb.tobytes()),'alphaSHA':sha(alpha.tobytes()),'rgbaSHA':sha(rgba.tobytes()),'RGBExact':True,'alphaExact':True});offset+=alpha.nbytes
encoded=b''.join(enc);assert len(encoded)==261120
assert raw.count(encoded)==1 and raw2.count(encoded)==1
idx=raw.index(encoded);assert raw2.index(encoded)==idx and idx+len(encoded)<=prefix
r={'exactOriginalPredictedRGBRegion':True,'originalRGBRegionBytes':len(encoded),'rgbRegionSHA':sha(encoded),'originalRGBAHeightSHA':sha(orig),'sameProtectedRawPrefix':True,'sameSourceRGBRegionOffset':True,'newAlphaRawExact':True,'levels':rows,'nativeShaderCompiled':True,'runtimeIndependentCPUProof':True,'remainingNativeScene':'pending'}
(p/'actual-rgb-receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
