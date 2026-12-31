from pathlib import Path
import numpy as np,zstandard as z,json,struct
D=Path('../wyvern-w33/needlewing-private');jobs=json.load(open(D/'jobs.json'));raw=[(D/f'job-{name}-{idx}.bin').read_bytes()for name,idx,*_ in jobs]+[(D/'runtime.js').read_bytes()]
rows=json.load(open('numeric-streams.json'));Z=z.ZstdCompressor(level=19);Z22=z.ZstdCompressor(level=22);comp=lambda x:len(Z.compress(x))
def plane(b,w,method,stride):
 if not b:return b
 x=np.frombuffer(b,'<u'+str(w)).copy();y=x.copy()
 if stride and method=='xor':y[stride:]=x[stride:]^x[:-stride]
 if stride and method=='delta':y[stride:]=x[stride:]-x[:-stride]
 return y.view(np.uint8).reshape(-1,w).T.copy().tobytes()
def variant(b,w):
 if not b:return ('raw',0,b)
 candidates=[('raw',0,b),('plane',0,plane(b,w,'none',0))]
 for m in ['xor','delta']:
  for s in [1,2,3,4,6,8,12]:
   candidates.append((m,s,plane(b,w,m,s)))
 return min(candidates,key=lambda x:comp(x[2]))
opts={}
for row in rows:
 i=row['i'];mode=row['mode'];b=raw[i];key=f'{i}-{mode}';L=Path('numeric-streams/'+key+'.lit').read_bytes();streams=[Path('numeric-streams/'+key+'.'+x).read_bytes()for x in ['f32','f64','int']]
 if not row['count']:continue
 v=[variant(x,w)for x,w in zip(streams,[4,8,4])]
 # Header method/stride/length for each stream + literal length; exact output assembled later.
 payload=struct.pack('<IIIII',len(b),len(L),len(streams[0]),len(streams[1]),len(streams[2]))+bytes([{'raw':0,'plane':1,'xor':2,'delta':3}[x[0]]*16+x[1]for x in v])+L+b''.join(x[2]for x in v)
 score=comp(payload);base=comp(b)
 opts[(i,mode)]=(payload,score,v)
 print(i,row['name'],mode,'base',base,'new',score,'save',base-score,'methods',[(x[0],x[1])for x in v])
# Greedy per-job best vs global comp, keep only actual compressed full savings, account 2B framing/job and future decoder overhead.
base=comp(b''.join(raw));trans=raw.copy();chosen={}
for i in range(len(raw)):
 candidates=[(m,x)for (j,m),x in opts.items()if j==i]
 if not candidates:continue
 m,x=min(candidates,key=lambda q:q[1][1]);test=trans.copy();test[i]=x[0];old=comp(b''.join(trans));new=comp(b''.join(test))
 if new<old:trans=test;chosen[i]=m;print('global select',i,m,old,new)
print('global19',base,comp(b''.join(trans)),chosen)
print('global22',len(Z22.compress(b''.join(raw))),len(Z22.compress(b''.join(trans))))
Path('numeric-best.json').write_text(json.dumps({'chosen':chosen,'old19':base,'new19':comp(b''.join(trans)),'old22':len(Z22.compress(b''.join(raw))),'new22':len(Z22.compress(b''.join(trans)))},indent=2))
for i,m in chosen.items():Path(f'numeric-streams/best-{i}.bin').write_bytes(opts[(i,m)][0])
