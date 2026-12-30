"""Lossless rebuild of a META raw byte-pack, not a geometry/texture operation."""
import argparse, hashlib, json, re
from pathlib import Path
import zstandard as z

MARK=b'<script id="exact-sourcepack" type="application/octet-stream">'
ALPHA=bytes(x for x in range(128) if x not in (0,13,60))
LUT={x:i for i,x in enumerate(ALPHA)}
sha=lambda x:hashlib.sha256(x).hexdigest()

def decode(s,n):
    if len(s)!=((n+5)//6)*7:raise ValueError("encoded count")
    a=bytearray()
    for k in range(0,len(s),7):
        v=0
        for c in s[k:k+7]:v=v*125+LUT[c]
        if v>=1<<48:raise ValueError("base125 overflow")
        a.extend(v.to_bytes(6,"big"))
    return bytes(a[:n])

def encode(p):
    p=p+b"\0"*((-len(p))%6);out=bytearray(len(p)//6*7)
    for k in range(0,len(p),6):
        v=int.from_bytes(p[k:k+6],"big");j=k//6*7+6
        for x in range(7):
            v,r=divmod(v,125);out[j-x]=ALPHA[r]
    return bytes(out)

def sub(s,src,dst):
    if s.count(src)!=1:raise ValueError("unsupported envelope field")
    return s.replace(src,dst)

def repack(data,level):
    i=data.index(MARK)+len(MARK);j=data.index(b"</script>",i)
    pre,suffix=data[:i],data[j:]
    old=int(re.search(rb"unpack125\(document\.getElementById\('exact-sourcepack'\)\.textContent,(\d+)\)",suffix)[1])
    prior=decode(data[i:j],old);raw=z.ZstdDecompressor().decompress(prior)
    better=z.ZstdCompressor(level=level).compress(raw)
    if z.ZstdDecompressor().decompress(better)!=raw:raise ValueError("round-trip")
    if len(better)>=len(prior):raise ValueError("no benefit")
    suffix=sub(suffix,f"unpack125(document.getElementById('exact-sourcepack').textContent,{old})".encode(),f"unpack125(document.getElementById('exact-sourcepack').textContent,{len(better)})".encode())
    suffix=sub(suffix,f"encodedBytes:{old},handPlaneRanges:".encode(),f"encodedBytes:{len(better)},handPlaneRanges:".encode())
    result=pre+encode(better)+suffix
    return result,dict(before=len(data),after=len(result),source_sha256=sha(data),candidate_sha256=sha(result),raw_sha256=sha(raw),raw_bytes=len(raw),packed_before=old,packed_after=len(better),window_before=z.get_frame_parameters(prior).window_size,window_after=z.get_frame_parameters(better).window_size,level=level)

if __name__=="__main__":
    cli=argparse.ArgumentParser();cli.add_argument("source",type=Path);cli.add_argument("output",type=Path);cli.add_argument("--level",type=int,default=20);q=cli.parse_args()
    if q.source.resolve()==q.output.resolve():raise ValueError("preserve original")
    result,meta=repack(q.source.read_bytes(),q.level);q.output.write_bytes(result);print(json.dumps(meta,indent=2))
