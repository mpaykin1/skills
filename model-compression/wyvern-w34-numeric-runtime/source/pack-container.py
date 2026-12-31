from pathlib import Path
import os
import numpy as np,zstandard as z,json,struct,zlib,hashlib
D=Path(os.environ.get('W34_SOURCE_DIR','../wyvern-w33/needlewing-private'));jobs=json.load(open(D/'jobs.json'));raw=[(D/f'job-{name}-{idx}.bin').read_bytes()for name,idx,*_ in jobs]+[(D/'runtime.js').read_bytes()]
original=b''.join(raw);assert original==(D/'seg-9-runtime.bin.raw').read_bytes()
chosen={int(i):m for i,m in json.load(open('numeric-best.json'))['chosen'].items()}
methods={i:[int(x)for x in Path(f'numeric-streams/best-{i}.bin').read_bytes()[20:23]]for i in chosen}
def transform(b,w,flag):
 mode=flag>>4;stride=flag&15
 if mode==0:return b
 x=np.frombuffer(b,'<u'+str(w)).copy();y=x.copy()
 if mode==2:y[stride:]=x[stride:]^x[:-stride]
 if mode==3:y[stride:]=x[stride:]-x[:-stride]
 return y.view(np.uint8).reshape(-1,w).T.copy().tobytes()
def block(i):
 key=f'{i}-{chosen[i]}';L=Path('numeric-streams/'+key+'.lit').read_bytes();streams=[Path('numeric-streams/'+key+'.'+x).read_bytes()for x in ['f32','f64','int']]
 b=struct.pack('<IIIII',len(raw[i]),len(L),*(len(x)for x in streams))+bytes(methods[i])+L+b''.join(transform(x,w,f)for x,w,f in zip(streams,[4,8,4],methods[i]))
 assert b==Path(f'numeric-streams/best-{i}.bin').read_bytes();return b
blocks={i:block(i)for i in chosen}
def container(indices):
 parts=[blocks[i]if i in indices else v for i,v in enumerate(raw)]
 return struct.pack('<IIII',0x4e343357,len(parts),len(original),zlib.crc32(original))+b''.join(struct.pack('<I',len(x)|(0x80000000 if i in indices else 0))for i,x in enumerate(parts))+b''.join(parts)
Z=z.ZstdCompressor(level=22)
choices=[set(chosen),set(chosen)-{6},set(chosen)-{16},set(chosen)-{6,16}]
rows=[]
for a in choices:
 b=container(a);c=Z.compress(b);rows.append((len(c),sorted(a),b,c));print(sorted(a),len(b),len(c))
best=min(rows,key=lambda x:x[0]);a=set(best[1]);b,c=best[2:];assert z.ZstdDecompressor().decompress(c)==b
Path('runtime-w34.raw').write_bytes(b);Path('runtime-w34.zst').write_bytes(c)
recipe={'chosen':{i:chosen[i]for i in sorted(a)},'methods':{i:methods[i]for i in sorted(a)},'containerBytes':len(b),'containerSHA':hashlib.sha256(b).hexdigest(),'containerPackedBytes':len(c),'containerPackedSHA':hashlib.sha256(c).hexdigest(),'originalBytes':len(original),'originalSHA':hashlib.sha256(original).hexdigest(),'originalCRC':zlib.crc32(original),'originalPackedBytes':len((D/'seg-9-runtime.bin').read_bytes()),'options':[{'bytes':x[0],'indices':x[1]}for x in rows]}
Path('numeric-recipe.json').write_text(json.dumps(recipe,indent=2));print(recipe)
