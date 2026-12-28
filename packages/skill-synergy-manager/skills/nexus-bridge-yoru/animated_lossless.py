"""Lossless GLB JSON compaction; preserve binary geometry and animation exactly."""
import argparse, json, struct, pathlib, hashlib

def parse(data):
    if len(data)<20 or struct.unpack_from("<4sII",data)!=(b"glTF",2,len(data)):
        raise ValueError("Invalid GLB header")
    chunks=[]; pos=12
    while pos<len(data):
        n,t=struct.unpack_from("<I4s",data,pos); pos+=8
        if n%4 or pos+n>len(data): raise ValueError("Invalid chunk")
        chunks.append((t,data[pos:pos+n])); pos+=n
    if not chunks or chunks[0][0]!=b"JSON": raise ValueError("Missing JSON")
    return chunks

def unique(pairs):
    d={}
    for k,v in pairs:
        if k in d: raise ValueError("Duplicate JSON key")
        d[k]=v
    return d

def main():
    p=argparse.ArgumentParser()
    p.add_argument("source",type=pathlib.Path); p.add_argument("candidate",type=pathlib.Path)
    a=p.parse_args(); src=a.source.resolve(); dst=a.candidate.resolve()
    if src==dst or dst.exists(): p.error("Distinct new candidate required")
    original=src.read_bytes(); chunks=parse(original)
    doc=json.loads(chunks[0][1],object_pairs_hook=unique)
    if not doc.get("animations") and not doc.get("skins"): p.error("Animated or skinned GLB required")
    if any("uri" in x and not x["uri"].startswith("data:") for x in doc.get("buffers",[])+doc.get("images",[])): p.error("External resources unsupported")
    raw=json.dumps(doc,ensure_ascii=False,separators=(",",":"),allow_nan=False).encode()
    raw+=b" "*(-len(raw)%4)
    new=[(b"JSON",raw)]+chunks[1:]
    payload=b"".join(struct.pack("<I4s",len(v),t)+v for t,v in new)
    result=struct.pack("<4sII",b"glTF",2,len(payload)+12)+payload
    check=parse(result)
    if json.loads(check[0][1],object_pairs_hook=unique)!=doc or check[1:]!=chunks[1:]: raise RuntimeError("Parity failure")
    if len(result)>=len(original): print("No lossless size improvement"); return
    if src.read_bytes()!=original: raise RuntimeError("Source changed")
    with dst.open("xb") as f: f.write(result)
    print(json.dumps({"status":"candidate_only","bytes_before":len(original),"bytes_after":len(result),"binary_sha256":[hashlib.sha256(v).hexdigest() for t,v in chunks[1:]],"next":"Hero Animator and Atlas Lithium visual and motion approval"}))
if __name__=="__main__": main()
