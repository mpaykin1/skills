#!/usr/bin/env python3
# Stdlib-only exact extraction for the supplied self-contained HTML. No network.
import re, gzip, json, hashlib, pathlib, sys
p=pathlib.Path(sys.argv[1]); s=p.read_text(); alphabet=''.join(chr(i) for i in range(33,127) if i not in (34,92,60)); out={}
for i,m in enumerate(re.finditer(r'(globalScript|gun)\("([^"]+)"\)',s)):
 v=-1;b=n=0;o=bytearray()
 for c in m[2]:
  x=alphabet.index(c)
  if v<0:v=x;continue
  v+=x*91;b|=v<<n;n+=13 if (v&8191)>88 else 14
  while n>7:o.append(b&255);b>>=8;n-=8
  v=-1
 if v>=0:o.append((b|v<<n)&255)
 payload=gzip.decompress(o);out[f'payload-{i}']={'kind':m[1],'size':len(payload),'sha256':hashlib.sha256(payload).hexdigest()}
 if i==2:
  r=json.loads(payload);out['rigs']={k:{'bones':len(z['bones']),'clips':[(q['name'],len(q['tracks']),q['duration']) for q in z['clips']]} for k,z in r.items()}
print(json.dumps({'html_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'html_bytes':p.stat().st_size,'payloads':out},ensure_ascii=False,indent=2))
