import sys,pathlib,json,zstandard as z,gzip,zlib,hashlib
sys.path.insert(0,'../w17');from pack import encode,decode
r=pathlib.Path('.');oldroot=pathlib.Path('../w19');out=r/'offline';out.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
boot=(r/'bootstrap.bundle.js').read_bytes();bootgz=gzip.compress(boot,9,mtime=0);boottext=encode(bootgz);assert decode(boottext)==bootgz
runtime=(oldroot/'offline/runtime.bundle.js').read_bytes();packed=z.ZstdCompressor(level=22).compress(runtime);rt=encode(packed);assert decode(rt)==packed
receipt=[];proof=json.loads((oldroot/'proof.json').read_text());exact={x['name']:x for x in proof['models']}
for n in ['Ironback','Needlewing','Crownback','Reedclaw']:
 p=oldroot/'offline'/f'{n}-W19-Exact-Vessels.html';old=p.read_text();assert sha(old.encode())==exact[n]['sha256']
 a=old.index(';const checks=')+len(';const checks=');b=old.index(';window.EMBEDDED_MODEL=',a);checks=json.loads(old[a:b]);q0=old.index(';let q="')+len(';let q="');q1=old.index('";(async()=>',q0);oldq=old[q0:q1];oldgz=decode(oldq);assert gzip.decompress(oldgz)==runtime
 checks['runtime']=[[len(rt),len(packed),zlib.crc32(packed)]];checks['bootstrap']=[[len(boottext),len(bootgz),zlib.crc32(bootgz)]]
 head=old[:a]+json.dumps(checks,separators=(',',':'))+old[b:q0];tail='";let boot="'+boottext+'";(async()=>{const a=checked91(boot,checks.bootstrap[0]);const source=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).text();const loader=document.createElement("script");loader.textContent=source;document.head.appendChild(loader);const packed=checked91(q,checks.runtime[0]);const raw=window.W20decompress(packed);if(raw.length!=='+str(len(runtime))+'||crc32Bytes(raw)!=='+str(zlib.crc32(runtime))+')throw Error("W20 runtime integrity");delete window.W20decompress;const script=document.createElement("script");script.textContent=new TextDecoder().decode(raw);document.head.appendChild(script)})().catch(e=>{document.body.dataset.error=e.message;console.error(e)});</script>'
 # add runtime decompressed CRC integrity helper, reuse original boot CRC table.
 helper='function crc32Bytes(a){let c=0xffffffff;for(let i=0;i<a.length;i++)c=crcTable91[(c^a[i])&255]^(c>>>8);return (c^0xffffffff)>>>0}\n'
 head=head.replace('let packed=',helper+'let packed=',1);new=head+rt+tail
 assert '</script>' not in new[:-9];f=out/f'{n}-W20-Exact-Runtime.html';f.write_text(new)
 receipt.append({'name':n,'sourceBytes':len(old.encode()),'candidateBytes':len(new.encode()),'sourceSHA':sha(old.encode()),'candidateSHA':sha(new.encode()),'runtimeRawBytes':len(runtime),'runtimeRawSHA':sha(runtime),'runtimeGzipBytes':len(oldgz),'runtimeZstdBytes':len(packed),'bootstrapRawBytes':len(boot),'bootstrapGzipBytes':len(bootgz),'bootstrapSHA':sha(boot),'runtimeCRC32':zlib.crc32(runtime)})
 print(n,receipt[-1])
(r/'packing-proof.json').write_text(json.dumps(receipt,indent=2))
