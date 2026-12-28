from pathlib import Path
import sys,re,json,hashlib,base64,zlib,gzip,importlib.util
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parent.parent
work=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('pack',work/'codec.py');pack=importlib.util.module_from_spec(spec);spec.loader.exec_module(pack)
sha=lambda b:hashlib.sha256(b).hexdigest()
items=[('Storm-Tower-Warm-Optimized.html',root/'approved-baseline-tower/Storm-Tower-R1.html','c5743edd92bfcde53cb364bd433db0a9624504aa1de407b4f4cdcbb534033de6'),('Storm-Tower-Cold-Optimized.html',root/'approved-baseline-tower/Storm-Tower-R2.html','1ce2122393fc481a2f85a273b81e7ee86165b4c3c2fcd90f6ed9d7b6b4eb3da0'),('Abyss-Optimized.html',root/'approved-baseline-A03-pressure.html','fe4c54ee38e4667813b3e5e4aa1c44a54eab48739ba4f76c02057ab573eb5da8')]
dec=(work/'decoder.js').read_text().strip()
# Preserve both actual original decoded worker and runtime bytes, then choose smallest standard gzip.
rec=[]
for name,p,expected in items:
 b=p.read_bytes();assert sha(b)==expected
 s=b.decode('utf8');start=s.index('window.DETAIL_WORKER=');j=s.index(';const packed=',start);k=s.index('";(async()=>',j)
 worker=json.loads(s[start+len('window.DETAIL_WORKER='):j]).encode('utf8')
 raw=gzip.decompress(base64.b64decode(s[j+len(';const packed="'):k],validate=True))
 joined=worker+raw
 opts=[('gzip9',gzip.compress(joined,compresslevel=9,mtime=0))]
 for m in [7,8,9]:
  for strat in [zlib.Z_DEFAULT_STRATEGY,zlib.Z_FILTERED]:
   o=zlib.compressobj(9,zlib.DEFLATED,31,m,strat);opts.append((f'zlib9-m{m}-s{strat}',o.compress(joined)+o.flush()))
 code,c=min(opts,key=lambda x:len(x[1]));assert gzip.decompress(c)==joined
 v=pack.encode(c);assert pack.decode(v)==c
 check=[len(v),len(c),zlib.crc32(c)]
 # ASCII script-safe alphabet; worker decoded before exact runtime code is evaluated.
 h=s[:start]+dec+';const packed="'+v+'";const checks='+json.dumps(check,separators=(',',':'))+';(async()=>{const a=checked91(packed,checks);const u=new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());const utf=new TextDecoder();window.DETAIL_WORKER=utf.decode(u.subarray(0,'+str(len(worker))+'));const elm=document.createElement("script");elm.textContent=utf.decode(u.subarray('+str(len(worker))+'));document.head.append(elm)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)})</script>'
 assert h.count('</script>')==1
 out=work/name;out.write_text(h)
 (work/(name+'.payload.json')).write_text(json.dumps({'packed':v,'check':check,'workerLen':len(worker),'workerSHA':sha(worker),'runtimeSHA':sha(raw)}))
 rec.append({'name':name,'source':str(p.relative_to(root)),'before':len(b),'after':len(h.encode()),'sourceSHA':expected,'candidateSHA':sha(h.encode()),'workerSHA':sha(worker),'runtimeSHA':sha(raw),'gzipSHA':sha(c),'compression':code,'workerBytes':len(worker),'runtimeBytes':len(raw)})
 print(name,len(b),'→',len(h.encode()),sha(h.encode()))
(work/'exact-receipt.json').write_text(json.dumps(rec,indent=2))
