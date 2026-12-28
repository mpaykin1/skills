"""W22 exact joint source archive; original W21 standalone is required."""
from pathlib import Path
import sys,json,gzip,zlib,hashlib,zstandard as zstd,argparse
ap=argparse.ArgumentParser()
ap.add_argument('--source',type=Path,default=Path('/tmp/w21-candidate'))
ap.add_argument('--output',type=Path,default=Path('/tmp/w22-candidate'))
ap.add_argument('--pack-module',type=Path,required=True)
ap.add_argument('--proof',type=Path,default=Path(__file__).with_name('packing-proof.json'))
args=ap.parse_args()
sys.path.insert(0,str(args.pack_module));from pack import encode,decode
sha=lambda b:hashlib.sha256(b).hexdigest()
prior={
'Ironback':(1188897,'61042b3834105806b8fb9ba99525615673f7249cfba9e51a21b8c2ff2cfda630'),
'Needlewing':(1175408,'641ec1ae4c0f38886b3b780d541815f5343a4f5e74f957b62e5243e4b2cb11d9'),
'Crownback':(1169221,'d3fd42b709661723c19df20da66095d15a698b0168bfe41ada182ec12ee5c5a4'),
'Reedclaw':(1254791,'07ffa8bd3e049ab683363966348041d91e0ebce7f08222c1f5c9ca547d6581a3')}
dump=lambda x:json.dumps(x,separators=(',',':'))
loader=Path(__file__).with_name('joint-loader.js').read_text()
args.output.mkdir(exist_ok=True,parents=True)
rows=[]
for name,(oldbytes,oldsha) in prior.items():
 f=args.source/f'{name}-W21-Exact-Armor.html';old=f.read_bytes();assert len(old)==oldbytes and sha(old)==oldsha,(name,'exact W21 source required');old=old.decode('utf8')
 a=old.index('let packed=')+len('let packed=');b=old.index(';const checks=',a);c=b+len(';const checks=');d=old.index(';window.EMBEDDED_MODEL=',c);data=json.loads(old[a:b]);checks=json.loads(old[c:d]);jobs=[];untouched=[]
 q0=old.index(';let q="')+len(';let q="');q1=old.index('";let boot=',q0);boot0=q1+len('";let boot="');boot1=old.index('";(async()=>',boot0);boot=old[boot0:boot1]
 rtpacked=decode(old[q0:q1]);rt=zstd.ZstdDecompressor().decompress(rtpacked);assert len(rt)==613723 and sha(rt)=='7d487ecc9aff74df3375bbcf47a84e83acbc9743ff6ab1b1203a97fa5f373e9d' and zlib.crc32(rt)==2701645913
 for key,value in data.items():
  if key=='recipes':continue
  arr=value if isinstance(value,list) else [value];change=[]
  for i,x in enumerate(arr):
   raw=decode(x);assert checks[key][i]==[len(x),len(raw),zlib.crc32(raw)];idx=i if isinstance(value,list) else -1
   if raw.startswith(b'\x1f\x8b\x08'):
    jobkind='g';payload=gzip.decompress(raw)
   elif raw.startswith(b'\x78\xda'):
    jobkind='d';payload=zlib.decompress(raw)
   else:
    assert raw.startswith(b'\x28\xb5\x2f\xfd')
    untouched.append({'key':key,'index':idx,'bytes':len(raw),'sha256':sha(raw)});change.append(x);continue
   jobs.append((key,idx,jobkind,payload,raw));change.append(None)
  data[key]=change if isinstance(value,list) else change[0]
  if all(x is None for x in change):del checks[key]
 # Order is source-agnostic by wrapper type then worker scripts then metadata then runtime.
 jobs.sort(key=lambda j:0 if j[2]=='d' else 2 if j[0]=='jsonGz' else 1)
 assert len(jobs)==16
 archive=b''.join(j[3] for j in jobs)+rt
 comp=zstd.ZstdCompressor(level=22).compress(archive);assert zstd.ZstdDecompressor().decompress(comp)==archive
 sq=encode(comp);assert decode(sq)==comp;checks['runtime']=[[len(sq),len(comp),zlib.crc32(comp)]]
 manifest=[[k,i,kind,len(payload),zlib.crc32(payload)] for k,i,kind,payload,raw in jobs]
 src=old[:a]+dump(data)+old[b:c]+dump(checks)+'''
;window.EMBEDDED_MODEL={};window.packReceipt={segments:0,bytes:0,restoredJobs:0,restoredRawBytes:0,rewrappedBytes:0};
for(const [k,v] of Object.entries(packed)){if(k==="recipes")window.EMBEDDED_MODEL[k]=v;else if(v===null)window.EMBEDDED_MODEL[k]=null;else window.EMBEDDED_MODEL[k]=Array.isArray(v)?v.map((x,i)=>x===null?null:to64(x,checks[k][i])):to64(v,checks[k][0])};packed=null;
'''+loader+';const jobs='+dump(manifest)+';const runtimeCheck='+dump([len(rt),zlib.crc32(rt)])+';let q="'+sq+'";let boot="'+boot+'''";
(async()=>{const a=checked91(boot,checks.bootstrap[0]);const source=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const loader=document.createElement("script");loader.textContent=source;document.head.appendChild(loader);const packed=checked91(q,checks.runtime[0]);const raw=window.W20decompress(packed);delete window.W20decompress;const runtime=w22Restore(raw,jobs,runtimeCheck);const script=document.createElement("script");script.textContent=runtime;document.head.appendChild(script)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)});</script>
'''
 assert src.count('</script>')==1
 dst=args.output/f'{name}-W22-Exact-Joint-Source.html';dst.write_text(src);new=src.encode()
 row={'name':name,'sourceBytes':oldbytes,'sourceSHA':oldsha,'candidateBytes':len(new),'candidateSHA':sha(new),'savedBytes':oldbytes-len(new),'oldJobAndRuntimePackedBytes':sum(len(j[4]) for j in jobs)+len(rtpacked),'newJointPackedBytes':len(comp),'jointRawBytes':len(archive),'jointSHA':sha(archive),'runtimeRawSHA':sha(rt),'untouched':untouched,'jobs':[{'key':k,'index':i,'kind':kind,'rawBytes':len(p),'rawSHA':sha(p),'originalPackedSHA':sha(raw),'originalPackedBytes':len(raw)} for k,i,kind,p,raw in jobs]}
 rows.append(row);print(name, {k:row[k] for k in ('sourceBytes','candidateBytes','savedBytes','oldJobAndRuntimePackedBytes','newJointPackedBytes','jointRawBytes')})
args.proof.write_text(json.dumps(rows,indent=2))
