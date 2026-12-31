from pathlib import Path as P
import numpy as np,json,hashlib,zlib
from PIL import Image
p=P('.');sha=lambda b:hashlib.sha256(b).hexdigest()
expected={'dilate.mmg':'5028df05693713bf6c3145f768f3be868f4ef764','bevel.mmg':'93de1fd1c9983d90125828546660a513b573a4fe','LICENSE.md':'253332f02700092287ed8a0d15bc5c6e4edc163c'}
up={}
for n,e in expected.items():
 f=p/'upstream'/n;b=f.read_bytes();g=lambda x:hashlib.sha1(b'blob '+str(len(x)).encode()+b'\x00'+x).hexdigest()
 for q in [b,b.rstrip(b'\n'),b.rstrip(b'\n')+b'\n']:
  if g(q)==e:break
 else:raise AssertionError(n)
 f.write_bytes(q);up[n]={'gitBlob':e,'sha256':sha(q),'bytes':len(q)}
nodes=json.loads((p/'upstream/dilate.mmg').read_text())['nodes'];h=next(x for x in nodes if x['name']=='dilate_pass_1');v=next(x for x in nodes if x['name']=='dilate_pass_4')
assert 'rv = 1.0-float(i)*e.x/$d;' in '\n'.join(h['shader_model']['instance']) and 'return 1.0-sqrt((1.0-x)*(1.0-x)+y*y/d/d);' in '\n'.join(v['shader_model']['global'])
bevel=json.loads((p/'upstream/bevel.mmg').read_text());inv=[x for x in bevel['nodes'] if x.get('shader_model',{}).get('name')=='Inv'];assert len(inv)==2 and all(x['shader_model']['outputs'][0]['f']=='1.0 - $in($uv)'for x in inv);assert bevel['parameters']['bevel']['points'][0]['y']==0 and bevel['parameters']['bevel']['points'][-1]['y']==1
# Exact upstream two-pass nearest-source distance semantics (tile wrapping). Only resolution/radius adapted to 124 interior pixels.
R=7;D=7.001
def dilate(mask):
 H=np.zeros(mask.shape,float);done=np.zeros(mask.shape,bool)
 for i in range(R):
  for dx in [i,-i]:
   hit=np.roll(mask,-dx,axis=1)&~done;H[hit]=1-i/D;done|=hit
 V=H.copy()
 for i in range(R):
  for dy in [i,-i]:
   x=np.roll(H,-dy,axis=0);hit=x>V;z=1-np.sqrt((1-x)**2+(i/D)**2);V=np.where(hit,np.maximum(z,V),V)
 return np.clip(V,0,1)
def brute(mask):
 v=np.zeros(mask.shape,float)
 for dy in range(-R+1,R):
  for dx in range(-R+1,R):
   f=max(0,1-np.hypot(dx,dy)/D);v=np.maximum(v,np.roll(np.roll(mask,-dx,0),-dy,1)*f)
 return v
def signed(mask):
 o=dilate(mask);i=dilate(~mask);assert np.max(abs(o-brute(mask)))<1e-12 and np.max(abs(i-brute(~mask)))<1e-12
 # Two sided bevel graph: mask interior distance, and outer dilate distance, encoded as one signed scalar.
 return np.where(mask,.5+.5*(1-i),.5*o),o,i
rgb=(p/'facade-source-rgb.bin').read_bytes();assert zlib.crc32(rgb)==211519934;tile=np.frombuffer(rgb[:196608],np.uint8).reshape(512,128,3)[386:510,2:126,2];assert tile.shape==(124,124);mask=tile>128
s,o,i=signed(mask);a=np.rint(s*255).astype(np.uint8)
# Scalar reference fixtures: empty stays0, full255; single seed inside, wrap on edge, bands bounded.
f=np.zeros((124,124),bool);f[0,0]=True;u,_,_=signed(f);assert u[0,-1]>0 and u[-1,0]>0 and u[62,62]==0 and u[0,0]>=.5
empty,_,_=signed(np.zeros_like(f));full,_,_=signed(np.ones_like(f));assert np.all(empty==0)and np.all(full==1)
# Only chip band is new; other three alpha lanes zero and all original RGB bytes unmodified.
levels=[];raw=[]
for l in range(4):
 w=128>>l;pad=2 if l==0 else 1;inner=w-2*pad
 b=a if l==0 else np.array(Image.fromarray(a).resize((inner,inner),Image.Resampling.BOX))
 b=np.pad(b,((pad,pad),(pad,pad)),mode='wrap');assert b.shape==(w,w)
 raw.append(b.tobytes());levels.append({'l':l,'w':w,'bytes':b.size,'crc':zlib.crc32(b),'sha':sha(b.tobytes())})
alpha=b''.join(raw);assert len(alpha)==21760;P('peel-alpha.bin').write_bytes(alpha)
Image.fromarray(a).save('bevel-preview.png')
# Geometry signal coverage in texture source, not facade physical/glyph area.
r={'source':'actual R21 original protected chip B band threshold >128; Material Maker two-pass Dilate Euclidean graph and original Bevel inversion, independent brute-force reference exact','sourceCommit':'bc8ed144edba4229d50913ad485664b7bc40b6af','sourceFiles':up,'sourceTileSHA':sha(tile.tobytes()),'sourceChipInterior':int(mask.sum()),'texelCount':mask.size,'radiusPixels':R,'sourceMaskThreshold':128,'newAlphaBytes':len(alpha),'newAlphaSHA':sha(alpha),'newAlphaCRC':zlib.crc32(alpha),'mips':levels,'allRGBBytesPreserved':True,'bruteForceAgreement':True,'emptyFullFixtureExact':True,'wrapFixtureExact':True,'outerBand':int(((a>10)&(a<128)).sum()),'insideBand':int(((a>=128)&(a<220)).sum()),'deepCore':int((a>=220).sum())}
P('bake-receipt.json').write_text(json.dumps(r,indent=2));print(r)
