from analyze_X import *
def parse(raw):
 n=struct.unpack_from('<I',raw)[0];i=4;ctrl=bytearray();groups=collections.defaultdict(list);seq=[]
 for j in range(n):
  t=raw[i];ctrl.append(t);i+=1
  if t==0:k=raw[i];ctrl.extend(raw[i:i+2]);i+=2;m=2+4*k
  elif t==1:ctrl.extend(raw[i:i+2]);i+=2;m=11
  elif t==2:m=8
  elif t==3:m=9
  else:raise ValueError(t)
  seq.append((t,m))
  for q in range(m):
   groups[(t,q)].append(struct.unpack_from('<I',raw,i)[0]);i+=4
 assert i==len(raw)
 return n,ctrl,groups,seq
def enc(raw,mode):
 n,ctrl,groups,seq=parse(raw);o=bytearray(struct.pack('<II',n,len(ctrl)));o+=ctrl
 for k,values in sorted(groups.items()):
  a=np.asarray(values,dtype='<u4')
  if mode=='xor':a=np.concatenate((a[:1],a[1:]^a[:-1]))
  elif mode=='delta':a=np.concatenate((a[:1],a[1:]-a[:-1]))
  elif mode=='zigdelta':
   b=np.concatenate((a[:1],a[1:]-a[:-1])).view('<i4');a=((b<<1)^(b>>31)).view('<u4')
  o+=a.view(np.uint8).reshape(-1,4).T.copy().tobytes()
 return bytes(o)
def dec(raw,mode):
 n,k=struct.unpack_from('<II',raw);ctrl=raw[8:8+k];i=0;counts=collections.Counter();seq=[]
 for _ in range(n):
  t=ctrl[i];i+=1
  if t==0:k=ctrl[i];i+=2;m=2+4*k
  elif t==1:i+=2;m=11
  elif t==2:m=8
  elif t==3:m=9
  else:raise ValueError(t)
  seq.append((t,m))
  for q in range(m):counts[t,q]+=1
 off=8+len(ctrl);groups={}
 for key,count in sorted(counts.items()):
  a=np.frombuffer(raw[off:off+count*4],dtype=np.uint8).reshape(4,count).T.copy().view('<u4').ravel();off+=count*4
  if mode=='xor':a=np.bitwise_xor.accumulate(a)
  elif mode=='delta':a=np.cumsum(a,dtype=np.uint32)
  elif mode=='zigdelta':a=np.cumsum(((a>>1).astype(np.int32)^-(a&1).astype(np.int32)).view('<u4'),dtype=np.uint32)
  groups[key]=iter(a.tolist())
 assert off==len(raw)
 o=bytearray(struct.pack('<I',n));i=0
 for t,m in seq:
  o.append(t);i+=1
  if t in (0,1):o.extend(ctrl[i:i+2]);i+=2
  for q in range(m):o+=struct.pack('<I',next(groups[t,q]))
 return bytes(o)
if __name__=='__main__':
 s=Path('mobile-rollback.html').read_text();D,_=obj(s,'DATA');out=[]
 for e in D:
  raw=gun(e['path']);v={'orig':len(e['path']),'fp':len(pack(split_path(raw))),'gzip9':len(pack(raw))}
  for c in ['slots','xor','delta','zigdelta']:
   x=enc(raw,c);assert dec(x,c)==raw;v[c]=len(pack(x))
  mode=min(v,key=v.get);out.append({'name':e['name'],'lengths':v,'best':mode,'bytes':v[mode]})
 Path('forest-X2-bench.json').write_text(json.dumps(out,indent=2))
 print('total original',sum(r['lengths']['orig']for r in out),'X first',sum(min(r['lengths'][k]for k in ['orig','fp','gzip9'])for r in out),'X2 best',sum(r['bytes']for r in out),'codes',collections.Counter(r['best']for r in out))
