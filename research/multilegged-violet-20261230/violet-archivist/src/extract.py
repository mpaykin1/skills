import json,gzip,pathlib,hashlib
p=pathlib.Path('.')
def decode(s):
 abc=''.join(chr(i) for i in range(33,127) if chr(i) not in '"\\<')
 d={c:i for i,c in enumerate(abc)}; v=-1;b=n=0;a=bytearray()
 for c in s:
  x=d[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if v&8191>88 else 14
   while n>7:a.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:a.append((b|v<<n)&255)
 return gzip.decompress(a)
s=(p/'Violet8.html').read_text()
d,e=json.JSONDecoder().raw_decode(s[s.index('"W_HERO":')+9:])
for k, x in d.items():
 if isinstance(x,dict) and 'payload' in x:
  raw=decode(x['payload']); assert hashlib.sha256(raw).hexdigest()==x.get('sha256',x.get('geometrySHA')); (p/(k+'.bin')).write_bytes(raw)
for i,w in enumerate(d['wires']):
 for k in ['pos','normal','index']:
  x=w[k];raw=decode(x['payload']);assert hashlib.sha256(raw).hexdigest()==x['sha256'];(p/f'wire{i}-{k}.bin').write_bytes(raw)
print('verified 17 source payloads')
d2={k:v for k,v in d.items() if k not in ['body','baseColor','wires']}
print(d2)
print('actor labels:',[x for x in set(__import__('re').findall(r'"(W_[A-Z_]+)"\s*:',s))])
