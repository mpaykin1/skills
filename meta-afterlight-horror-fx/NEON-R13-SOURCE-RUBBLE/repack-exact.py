from pathlib import Path
import hashlib,zstandard as z,re,json,sys
import argparse
q=argparse.ArgumentParser();q.add_argument('source',type=Path);q.add_argument('output',type=Path);args=q.parse_args();p=args.source;assert p.resolve()!=args.output.resolve();b=p.read_bytes();tag=b'<script id="exact-sourcepack" type="application/octet-stream">';i=b.index(tag)+len(tag);j=b.index(b'</script>',i);su=b[j:];n=int(re.search(rb"unpack125\(document\.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",su)[1]);alpha=bytes(x for x in range(128)if x not in(0,13,60));lut={k:i for i,k in enumerate(alpha)};old=bytearray()
for k in range(i,j,7):
 a=0
 for c in b[k:k+7]:a=a*125+lut[c]
 old.extend(a.to_bytes(6,'big'))
old=bytes(old[:n]);raw=z.ZstdDecompressor().decompress(old);new=z.ZstdCompressor(level=20).compress(raw);assert z.ZstdDecompressor().decompress(new)==raw
out=bytearray();pad=new+b'\0'*((-len(new))%6)
for k in range(0,len(pad),6):
 v=int.from_bytes(pad[k:k+6],'big');a=[0]*7
 for q in range(6,-1,-1):v,x=divmod(v,125);a[q]=alpha[x]
 out.extend(a)
assert su.count(f".textContent,{n})".encode())==1;su=su.replace(f".textContent,{n})".encode(),f".textContent,{len(new)})".encode())
d=b[:i]+out+su;sha=lambda x:hashlib.sha256(x).hexdigest();args.output.write_bytes(d);r={'source':sha(b),'candidate':sha(d),'before':len(b),'after':len(d),'saving':len(b)-len(d),'rawSHA':sha(raw),'oldWindow':z.get_frame_parameters(old).window_size,'newWindow':z.get_frame_parameters(new).window_size,'rawBytes':len(raw)};print(json.dumps(r,indent=2))
