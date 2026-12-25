#!/usr/bin/env python3
"""Portable CONSEQUENCES foliage/fields overlay from the exact installed v2.8.1 pair."""
from pathlib import Path
import hashlib,json,re,sys,gzip,base64
D=Path(__file__).resolve().parent
P=re.compile(r'const input=atob\("([A-Za-z0-9+/=]+)"\)')
HASH={'Story':'1a289ae27f1d1d4ea32a662f6cea97bd3eafa70e68405ca143649323f423f2af','RO':'5f29c5ce427e7b4caa4ad267a629dcd1849547a772bf6403e0325e0bc5b3a85a'}
grassOnly='--grass-only' in sys.argv
args=[x for x in sys.argv[1:] if x!='--grass-only']
SOURCE=Path(args[0]) if args else D.parents[1]/'artifacts/v2.8'
DEST=Path(args[1]) if len(args)>1 else D/'out'
DEST.mkdir(parents=True,exist_ok=True)
def once(s,a,b):
 assert s.count(a)==1, a
 return s.replace(a,b,1)
def module(s,where,newid,srcname,imp):
 lines=s.splitlines(keepends=True)
 idx=[i for i,line in enumerate(lines) if line.startswith("make('"+where+"',")];assert len(idx)==1,(where,idx)
 i=idx[0];line=lines[i].rstrip();assert line.endswith(');'),line
 base=line[len("make('"+where+"',"):-2]
 lines[i]=f"make('{newid}',code['{srcname}']);\nmake('{where}',sub({base},'{imp}','{newid}'));\n"
 return ''.join(lines)
for mode,h in HASH.items():
 inp=SOURCE/f'Consequences_{mode}_v2_8.html';old=inp.read_bytes();assert hashlib.sha256(old).hexdigest()==h,inp
 shell=old.decode('utf-8')
 data=json.loads(gzip.decompress(base64.b64decode(P.search(shell)[1])))
 scene='scene/sphere-v19-world.mjs';s=data[scene]
 data['graphics/fields-grass.mjs']=(D/'fields-grass.mjs').read_text()
 s="import {mountFieldsGrass} from '../graphics/fields-grass.mjs';\n"+s
 s=once(s,'grass.castShadow=false;world.add(grass);','grass.castShadow=false;world.add(grass);const fieldsGrass=mountFieldsGrass(T,grass);')
 s=once(s,' walking=movement(dt);',' walking=movement(dt);\n   fieldsGrass.frame(dt,t,hero.root.position,walking,!!state.objects.sprout);')
 s=once(s,'const controller={snapshot:', 'const controller={fieldsGrassStatus:fieldsGrass.status,snapshot:')
 shell=module(shell,'begin','fieldsGrass','graphics/fields-grass.mjs','../graphics/fields-grass.mjs')
 if not grassOnly:
  from foliage_integration import integrate
  data,s,shell=integrate(data,s,shell,module,once,D)
 data[scene]=s
 raw=json.dumps(data,separators=(',',':'),ensure_ascii=False).encode()
 blob=base64.b64encode(gzip.compress(raw,mtime=0,compresslevel=9)).decode()
 shell=P.sub('const input=atob("'+blob+'")',shell,count=1)
 shell,n=re.subn(r'unpacked.length!==\d+','unpacked.length!=='+str(len(raw)),shell,count=1);assert n==1
 name=f'Consequences_{mode}_v2_9'+('_grass' if grassOnly else '')+'.html'
 out=DEST/name;out.write_bytes(shell.encode());print(name,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
