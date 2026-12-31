from pathlib import Path
import numpy as np,zstandard as z,json,struct,zlib,hashlib,os
D=Path(os.environ.get('W34_SOURCE_DIR','../wyvern-w33/needlewing-private'));jobs=json.load(open(D/'jobs.json'));raw=[(D/f'job-{name}-{idx}.bin').read_bytes()for name,idx,*_ in jobs]+[(D/'runtime.js').read_bytes()]
original=b''.join(raw);recipe=json.load(open('numeric-recipe.json'));sha=lambda b:hashlib.sha256(b).hexdigest()
assert len(original)==recipe['originalBytes'] and sha(original)==recipe['originalSHA'] and zlib.crc32(original)==recipe['originalCRC']
chosen={int(i):m for i,m in recipe['chosen'].items()};methods={int(i):m for i,m in recipe['methods'].items()}
def transform(b,w,flag):
 mode=flag>>4;stride=flag&15
 if mode==0:return b
 x=np.frombuffer(b,'<u'+str(w)).copy();y=x.copy()
 if mode==2:y[stride:]=x[stride:]^x[:-stride]
 if mode==3:y[stride:]=x[stride:]-x[:-stride]
 return y.view(np.uint8).reshape(-1,w).T.copy().tobytes()
parts=[]
for i,b in enumerate(raw):
 if i not in chosen:parts.append(b);continue
 key=f'{i}-{chosen[i]}';L=Path('numeric-streams/'+key+'.lit').read_bytes();streams=[Path('numeric-streams/'+key+'.'+x).read_bytes()for x in ['f32','f64','int']]
 p=struct.pack('<IIIII',len(b),len(L),*(len(x)for x in streams))+bytes(methods[i])+L+b''.join(transform(x,w,f)for x,w,f in zip(streams,[4,8,4],methods[i]));parts.append(p)
b=struct.pack('<IIII',0x4e343357,len(parts),len(original),zlib.crc32(original))+b''.join(struct.pack('<I',len(x)|(0x80000000 if i in chosen else 0))for i,x in enumerate(parts))+b''.join(parts)
assert len(b)==recipe['containerBytes'] and sha(b)==recipe['containerSHA'];c=z.ZstdCompressor(level=22).compress(b);assert len(c)==recipe['containerPackedBytes'] and sha(c)==recipe['containerPackedSHA']
Path('runtime-w34.raw').write_bytes(b);Path('runtime-w34.zst').write_bytes(c);print('exact deterministic container replay',sha(b),sha(c),z.ZSTD_VERSION)
