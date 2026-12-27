import json,sys,types,pathlib,struct,zlib
import numpy as np
root=pathlib.Path(__file__).resolve().parent
sys.path[:0]=[str(root/'upstream/studio'),str(root/'upstream/studio/wyvern')]
sys.modules['bpy']=types.ModuleType('bpy')
import membrane
from _shared.patina import Field
seeds=[284,74,1984,34,217,85,1095]
def st(f):
 s=f.rng.bit_generator.state
 return [str(s['state']['state']),str(s['state']['inc'])]
initial={str(seed):st(Field(2,seed)) for seed in seeds}
r=[]
segments=bytearray()
for seed in seeds[3:]:
 original=membrane.trace; rec=[]; ids={}
 def wrap(image,a,b,radius,weight):
  idx=ids.setdefault(id(image),len(ids));rec.append([idx,*a,*b,radius,weight]);return original(image,a,b,radius,weight)
 membrane.trace=wrap
 f=Field(896,seed);membrane.vessels(f);membrane.trace=original
 for idx,*vals in rec:segments.extend(struct.pack('<B6f',idx,*vals))
 r.append({'seed':seed,'segments':len(rec),'state':st(f)})
 print(seed,len(rec))
(root/'recipes.json').write_text(json.dumps({'initial':initial,'panels':r},separators=(',',':')))
(root/'vessels.bin').write_bytes(segments);(root/'vessels.deflate').write_bytes(zlib.compress(segments,9))
print(len(segments),len(zlib.compress(segments,9)))
