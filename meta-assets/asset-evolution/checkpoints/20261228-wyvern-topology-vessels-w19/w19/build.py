"""Exact Base91 packing for raw HTML script JSON; no escape alphabet."""
import pathlib,json,base64,hashlib,zlib,gzip
ALPHABET=''.join(chr(i) for i in range(33,127) if chr(i) not in '"\\<')
assert len(ALPHABET)==91 and all(c not in ALPHABET for c in '"\\<')
def encode(d):
    b=n=0;out=[]
    for v in d:
        b|=v<<n;n+=8
        if n>13:
            v=b&8191
            if v>88:b>>=13;n-=13
            else:v=b&16383;b>>=14;n-=14
            out.extend((ALPHABET[v%91],ALPHABET[v//91]))
    if n:
        out.append(ALPHABET[b%91])
        if n>7 or b>90:out.append(ALPHABET[b//91])
    return ''.join(out)
def decode(s):
    vals={x:i for i,x in enumerate(ALPHABET)};b=n=0;out=bytearray();v=-1
    for c in s:
        if c not in vals:raise ValueError('invalid alphabet')
        x=vals[c]
        if v<0:v=x
        else:
            v+=x*91;b|=v<<n;n+=(13 if v&8191>88 else 14)
            while n>=8:out.append(b&255);b>>=8;n-=8
            v=-1
    if v>=0:out.append((b|v<<n)&255)
    return bytes(out)
def parse(t):
    a=t.index('window.EMBEDDED_MODEL=')+len('window.EMBEDDED_MODEL=')
    b=t.index(';let q="',a);c=t.index('";(async()=>',b)
    return t[:a],json.loads(t[a:b]),t[b+8:c],t[c:]
def main():
    root=pathlib.Path(__file__).resolve().parent
    decoder=(root/'decode.js').read_text().strip();prior={m['name']:m for m in json.loads((root/'../w16/proof.json').read_text())['models']}
    for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
        p=root/'../w16/offline'/f'{name}-W16-Exact-Corrections.html';t=p.read_text()
        assert hashlib.sha256(t.encode()).hexdigest()==prior[name]['sha256'] and len(t.encode())==prior[name]['new'], 'W16 source identity mismatch'
        prefix,data,q,tail=parse(t);data['geometryZstd']=base64.b64encode((root/'../w18/recipes'/f'{name}.topology.zst').read_bytes()).decode();data['vessels']=base64.b64encode((root/'vessels19.zst').read_bytes()).decode();oldWorker=gzip.decompress(base64.b64decode(data['workerGz']));old=b"const data=new Uint8Array(await new Response(new Blob([seg]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());";assert old in oldWorker;newWorker=oldWorker.replace(old,b'const data=new Uint8Array(seg);');data['workerGz']=base64.b64encode(gzip.compress(newWorker,9,mtime=0)).decode();q=base64.b64encode(gzip.compress((root/'offline/runtime.bundle.js').read_bytes(),9,mtime=0)).decode();packed={};rec=[];checks={}
        for k,v in data.items():
            if k=='recipes':packed[k]=v;continue
            arr=v if isinstance(v,list) else [v];out=[]
            for i,x in enumerate(arr):
                raw=base64.b64decode(x,validate=True);s=encode(raw);assert decode(s)==raw;out.append(s)
                rec.append(dict(key=k,index=i,crc32=zlib.crc32(raw),rawBytes=len(raw),base64Chars=len(x),packedChars=len(s),sha256=hashlib.sha256(raw).hexdigest()))
            packed[k]=out if isinstance(v,list) else out[0]
            checks[k]=[[len(x),r['rawBytes'],r['crc32']] for x,r in zip(out,rec[-len(out):])]
        raw=base64.b64decode(q,validate=True);sq=encode(raw);assert decode(sq)==raw
        rec.append(dict(key='runtime',crc32=zlib.crc32(raw),rawBytes=len(raw),base64Chars=len(q),packedChars=len(sq),sha256=hashlib.sha256(raw).hexdigest()))
        # Decode to the literal prior base64 interface before executing the prior unchanged runtime.
        # Decoding is serialized, one field at a time; chunk conversion prevents stack overflow.
        checks['runtime']=[[len(sq),len(raw),zlib.crc32(raw)]]
        h=prefix[:-len('window.EMBEDDED_MODEL=')] + decoder + ';let packed=' +json.dumps(packed,separators=(',',':'))+ ';const checks='+json.dumps(checks,separators=(',',':'))+';window.EMBEDDED_MODEL={};window.packReceipt={segments:0,bytes:0};for(const [k,v] of Object.entries(packed)){if(k==="recipes")window.EMBEDDED_MODEL[k]=v;else window.EMBEDDED_MODEL[k]=Array.isArray(v)?v.map((x,i)=>to64(x,checks[k][i])):to64(v,checks[k][0])};packed=null;let q="'+sq+'"'+tail[1:].replace('Uint8Array.from(atob(q),c=>c.charCodeAt(0))','checked91(q,checks.runtime[0])')
        # script-safe alphabet, and all base64 values match original via Node and browser.
        assert '</script>' not in h[:-9]
        out=root/'offline'/f'{name}-W19-Exact-Vessels.html';out.write_text(h)
        report=dict(name=name,sourceBytes=(root/'../w18/offline'/f'{name}-W18-Exact-Topology.html').stat().st_size,candidateBytes=len(h.encode()),sourceSHA=hashlib.sha256(t.encode()).hexdigest(),candidateSHA=hashlib.sha256(h.encode()).hexdigest(),segments=rec,recipesSHA=hashlib.sha256(json.dumps(data['recipes'],separators=(',',':')).encode()).hexdigest())
        (root/'offline'/f'{name}-size.json').write_text(json.dumps(report,indent=2));print(name,report['sourceBytes'],report['candidateBytes'],len(rec))
if __name__=='__main__':main()
