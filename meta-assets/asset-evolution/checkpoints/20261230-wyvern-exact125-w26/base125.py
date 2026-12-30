from pathlib import Path
import json,hashlib,zlib,re,struct
import argparse
parser=argparse.ArgumentParser()
parser.add_argument('--source',type=Path,default=Path('w23-resume-sources'))
parser.add_argument('--output',type=Path,default=Path('wyvern-w26/candidates'))
args=parser.parse_args()
files=sorted(args.source.glob('*-W22-Exact-Joint-Source.html'))
assert len(files)==4, 'expected 4 exact W22 models'
def dec(s):
 alpha=''.join(chr(i) for i in range(33,127) if chr(i) not in '"\\<');rev={v:k for k,v in enumerate(alpha)};v=-1;b=n=0;o=bytearray()
 for c in s:
  x=rev[c]
  if v<0:v=x
  else:
   v+=x*91;b|=v<<n;n+=13 if v&8191>88 else 14
   while n>7:o.append(b&255);b>>=8;n-=8
   v=-1
 if v>=0:o.append((b|v<<n)&255)
 return bytes(o)
out=args.output;out.mkdir(parents=True,exist_ok=True)
alpha=bytes(i for i in range(128) if i not in (0,13,60))
assert len(alpha)==125
def encode(b):
 p=b+bytes((-len(b))%6);s=bytearray(len(p)//6*7)
 for k in range(0,len(p),6):
  n=int.from_bytes(p[k:k+6],'big');j=k//6*7+6
  for x in range(7):n,r=divmod(n,125);s[j-x]=alpha[r]
  assert n==0
 return bytes(s)
def decode(s,n):
 assert len(s)==((n+5)//6)*7
 out=bytearray();rev={v:k for k,v in enumerate(alpha)}
 for i in range(0,len(s),7):
  v=0
  for c in s[i:i+7]:v=v*125+rev[c]
  assert v<2**48;out.extend(v.to_bytes(6,'big'))
 assert not any(out[n:])
 return bytes(out[:n])
jsdec="""window.addEventListener("error",e=>{if(document.body)document.body.dataset.error=e.message||"W26 startup failure"});
const data125=document.getElementById("w26-data");let encoded125=data125.textContent;
const reverse125=new Int16Array(128).fill(-1);
for(let i=0,j=0;i<128;i++)if(i!==0&&i!==13&&i!==60)reverse125[i]=j++;
function decode125(id,check){if(!Number.isSafeInteger(id)||id<0||id>=parts125.length||!Array.isArray(check)||check.length!==3)throw Error("W26 segment");const [offset,chars]=parts125[id];const n=check[1];if(!Number.isSafeInteger(n)||n<0||chars!==check[0]||chars!==Math.ceil(n/6)*7||offset+chars>encoded125.length)throw Error("W26 length");const out=new Uint8Array(n);let k=0;
for(let i=offset;i<offset+chars;i+=7){let v=0;for(let j=0;j<7;j++){const c=encoded125.charCodeAt(i+j),x=c<128?reverse125[c]:-1;if(x<0)throw Error("W26 alphabet");v=v*125+x;}if(v>=281474976710656)throw Error("W26 noncanonical");for(let j=5;j>=0;j--){const byte=v%256;v=Math.floor(v/256);if(k+j<n)out[k+j]=byte;else if(byte!==0)throw Error("W26 padding");}k+=6;}return out;}
"""
# No NUL, CR or '<' in payload; decoder uses safe finite 48-bit integer arithmetic.
rows=[]
for f in files:
 s=f.read_text();data=json.loads(s.split('let packed=',1)[1].split(';const checks=',1)[0]);checks=json.JSONDecoder().raw_decode(s.split(';const checks=',1)[1])[0];q=s.split(';let q="',1)[1].split('";let boot=',1)[0];boot=s.split(';let boot="',1)[1].split('";',1)[0]
 orig_checks=json.loads(json.dumps(checks));parts=[];blob=bytearray();dig=[]
 def add(st,ck):
  b=dec(st);assert len(st)==ck[0] and len(b)==ck[1] and zlib.crc32(b)==ck[2];t=encode(b);assert decode(t,len(b))==b and set(t)<=set(alpha)
  i=len(parts);parts.append([len(blob),len(t)]);blob.extend(t);ck[0]=len(t)
  dig.append({'id':i,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
  return i
 for k,v in list(data.items()):
  if k=='recipes' or v is None:continue
  if isinstance(v,list):
   data[k]=[add(x,checks[k][i]) if x is not None else None for i,x in enumerate(v)]
  else:data[k]=add(v,checks[k][0])
 qi=add(q,checks['runtime'][0]);bi=add(boot,checks['bootstrap'][0]);assert len(parts)==11
 dump=lambda v:json.dumps(v,separators=(',',':'),ensure_ascii=False)
 start=s.index('let packed=');end=s.index(';window.EMBEDDED_MODEL=',start)
 pre=s[:start]
 a=pre.index('const alphabet91=');b=pre.index('function to64(',a)
 pre=pre[:a]+jsdec+f"const parts125={dump(parts)};\n"+pre[b:]
 pre=pre.replace("typeof s!=='string'||s.length!==check[0]","!Number.isSafeInteger(s)").replace('const a=decode91(s);','const a=decode125(s,check);')
 assert 'decode91(s)' not in pre
 # Data script inserted before main; no escaping/normalization permitted.
 prefix=pre.index('<script>')
 pre=pre[:prefix]+'<div id="w26-status" role="status" style="position:fixed;inset:0;display:grid;place-items:center;background:#303840;color:#d6e8ed;font:16px system-ui;z-index:50">Loading model...</div>'+'<script id="w26-data" type="application/octet-stream">'+blob.decode('ascii')+'</script>'+pre[prefix:]
 tail=s[end:].replace('const raw=window.W20decompress(packed);','data125.textContent="";data125.remove();encoded125=null;const raw=window.W20decompress(packed);',1).replace(';let q="'+q+'";let boot="'+boot+'"',f';let q={qi};let boot={bi}',1)
 assert q not in tail and boot not in tail
 s2=pre+'let packed='+dump(data)+';const checks='+dump(checks)+'\n'+tail
 loader='''<script>(()=>{const e=document.getElementById("w26-status");const timer=setInterval(()=>{if(window.testState?.textureReady){clearInterval(timer);e.remove()}else{let err=document.body.dataset.error||window.testState?.errors?.[0];if(err){clearInterval(timer);e.textContent="Model failed to load: "+err}}},50)})()</script>'''
 a=s2.rfind('</script>')+len('</script>');s2=s2[:a]+loader+s2[a:]
 assert loader in s2
 # Existing original loader and runtime bytes unchanged; only transport layer.
 dst=out/(f.name.replace('W22-Exact-Joint-Source','W26-Exact125'))
 x=s2.encode('ascii');dst.write_bytes(x);r={'name':f.name,'before':f.stat().st_size,'after':len(x),'saving':f.stat().st_size-len(x),'oldSHA':hashlib.sha256(f.read_bytes()).hexdigest(),'newSHA':hashlib.sha256(x).hexdigest(),'segments':dig,'checks':checks}
 rows.append(r);print(r['name'],r['before'],r['after'],r['saving'],r['newSHA'],flush=True)
(out.parent/'build-receipt.json').write_text(json.dumps(rows,indent=2))
