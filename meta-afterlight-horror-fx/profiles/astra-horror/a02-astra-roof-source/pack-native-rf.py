"""Pack captured native canvases losslessly (exact RGBA pixels). No source/reference image input.
Actual browser screenshots own original PNG byte hashes in manifest, selected originals published raw too.
Differences only for storage; no different-frame synthesis. Verify every decoded pixel hash.
"""
from pathlib import Path
from PIL import Image
import zlib,struct,json,hashlib,sys,io
import numpy as np
sha=lambda b:hashlib.sha256(b).hexdigest();modeOrder=['compact','base','hq','portrait','reon']+(['glass-inspect'] if Path('proof-glass-inspection.json').exists() else [])
def extract(blob,manifest,output=None):
 cache=[];data=Path(blob).read_bytes()
 for i,r in enumerate(manifest['images']):
  raw=zlib.decompress(data[r['pos']:r['pos']+r['size']]);a=np.frombuffer(raw,np.uint8).copy().reshape(r['shape'])
  if r['base'] is not None:a=np.bitwise_xor(a,cache[r['base']])
  assert sha(a.tobytes())==r['rgbaSHA256'],r['first'];cache.append(a)
  if output:Image.fromarray(a).save(Path(output)/r['first'])
 return cache
if '--decode' in sys.argv:
 dest=Path(sys.argv[-1]);dest.mkdir(exist_ok=True,parents=True);extract('rf-canvases.bin',json.load(open('rf-canvases.json')),dest);sys.exit()
raw=[];records=[];names={};bySHA={};byFile={};order=['hero','bearing-close','glass-close','shoulder-close','fastener-macro','splice-macro']
with open('rf-canvases.bin','wb')as out:
 for k in modeOrder:
  source=json.load(open('proof-glass-inspection.json' if k=='glass-inspect' else 'proof-'+k+'.json'));frames=source['frames'];keys=sorted(frames,key=lambda n:order.index(n)if n in order else 80)
  for n in keys:
   f=k+'-'+n+'.png';ds=frames[n];index=bySHA.get(ds)
   if index is not None:names[f]={'i':index,'originalPNG':ds};byFile[f]=index;continue
   if not Path(f).exists():continue
   b=Path(f).read_bytes();assert sha(b)==ds,f
   a=np.asarray(Image.open(io.BytesIO(b)).convert('RGBA'),np.uint8);candidateIndices=set([byFile.get('compact-'+n+'.png'),byFile.get(k+'-hero.png'),byFile.get(k+'-glass-face.png'),byFile.get(k+'-glass-close.png'),byFile.get(k+'-bearing-close.png'),byFile.get('compact-hero.png'),byFile.get('portrait-hero.png'),byFile.get('compact-'+n.replace('nonmerged-','')+'.png')]);candidateIndices.discard(None)
   sample=a[::11,::11].astype(np.int16);candidates=sorted([(float(np.abs(sample-raw[j][::11,::11]).mean()),j)for j in candidateIndices if raw[j].shape==a.shape]);pool=[j for _,j in candidates[:2]]+[None];compressed=[]
   for j in pool:
    delta=a if j is None else np.bitwise_xor(a,raw[j]);compressed.append((j,zlib.compress(delta.tobytes(),6)))
   j,chunk=min(compressed,key=lambda q:len(q[1]));i=len(records);r={'first':f,'originalPNG':ds,'rgbaSHA256':sha(a.tobytes()),'shape':list(a.shape),'base':j,'pos':out.tell(),'size':len(chunk)};out.write(chunk);records.append(r);raw.append(a);bySHA[ds]=i;byFile[f]=i;names[f]={'i':i,'originalPNG':ds}
manifest={'format':'RF-CANVAS-RGBA8-XOR-ZLIB-1','note':'Native captured RGBA bytes reproduce exactly; re-encoded PNG container may differ from browser file. Original PNG hashes and named duplicate aliases retained. No reference photo or input art included.','archiveSHA256':sha(Path('rf-canvases.bin').read_bytes()),'images':records,'names':names};json.dump(manifest,open('rf-canvases.json','w'),indent=2)
dec=extract('rf-canvases.bin',manifest)
for i,a in enumerate(dec):assert np.array_equal(a,raw[i])
print('unique actual canvases',len(records),'named',len(names),'bytes',Path('rf-canvases.bin').stat().st_size)
