"""Optional offline shortcut only for source SHA previously verified against two decoders.
No browser runtime, PNG rewrite or implicit fallback. Caller can choose existing decoder.
"""
from pathlib import Path
import hashlib, json, tempfile, subprocess, struct
sha=lambda b:hashlib.sha256(b).hexdigest()
def decode_known(source, binary, registry):
    p=Path(source)
    if p.stat().st_size>64*1024*1024: raise ValueError('source cap')
    data=p.read_bytes()
    if len(data)>64*1024*1024 or data[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError('PNG source contract')
    key=sha(data)
    record=registry.get(key)
    if not record:raise ValueError('not yet independently verified')
    w,h=struct.unpack_from('>II',data,16)
    if not 0<w*h<=16_000_000 or list(record['size'])!=[w,h]:raise ValueError('dimension mismatch')
    with tempfile.TemporaryDirectory(prefix='meta-png-decode-') as td:
        i=Path(td)/'source.png';o=Path(td)/'rgba.raw';i.write_bytes(data)
        r=subprocess.run([str(Path(binary).resolve()),str(i),str(o),'0'],check=True,capture_output=True,text=True,timeout=20)
        if r.stdout.strip()!=f'{w} {h} {4*w*h}' or o.stat().st_size!=4*w*h:raise ValueError('decoder length/dimensions')
        rgba=o.read_bytes()
    if sha(rgba)!=record['rgbaSHA'] or sha(p.read_bytes())!=key:raise ValueError('pixel/source hash mismatch')
    return w,h,rgba
if __name__=='__main__':
    import argparse
    a=argparse.ArgumentParser();a.add_argument('source');a.add_argument('output');a.add_argument('--decoder',required=True);a.add_argument('--registry',required=True);v=a.parse_args()
    if Path(v.source).resolve()==Path(v.output).resolve():raise ValueError('do not overwrite original')
    w,h,rgba=decode_known(v.source,v.decoder,json.loads(Path(v.registry).read_text()));Path(v.output).write_bytes(rgba);print(w,h,sha(rgba))

def decode_batch_known(sources, binary, registry, *, copy_input=False):
    sources=list(map(Path,sources))
    if not 0<len(sources)<=64:raise ValueError('batch size')
    records=[]
    with tempfile.TemporaryDirectory(prefix='meta-png-batch-') as td:
        args=[]; compressed_total=0; decoded_total=0
        for i,p in enumerate(sources):
            if p.stat().st_size>64*1024*1024:raise ValueError('source cap')
            data=p.read_bytes()
            if len(data)>64*1024*1024 or data[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError('source PNG')
            key=sha(data);r=registry.get(key)
            if not r:raise ValueError('unverified source')
            w,h=struct.unpack_from('>II',data,16)
            if list(r['size'])!=[w,h] or not 0<w*h<=16_000_000:raise ValueError('dimension mismatch')
            compressed_total+=len(data);decoded_total+=w*h*4
            if compressed_total>64*1024*1024 or decoded_total>128*1024*1024:raise ValueError('aggregate cap')
            a=Path(td)/f'{i}.png' if copy_input else p.resolve(strict=True);b=Path(td)/f'{i}.rgba'
            if copy_input:a.write_bytes(data)
            records.append((p,key,r,w,h,b));args.extend([str(a),str(b)])
        # Both aggregate decoded and compressed totals capped; no arbitrary process output promised.
        if sum(w*h*4 for _,_,_,w,h,_ in records)>128*1024*1024:raise ValueError('batch byte cap')
        r=subprocess.run([str(Path(binary).resolve()),args[0],args[1],'999',str(len(sources)),*args],check=True,capture_output=True,text=True,timeout=60)
        lines=r.stdout.strip().splitlines()
        if len(lines)!=len(records):raise ValueError('batch incomplete')
        outputs=[]
        for (p,key,m,w,h,b),line in zip(records,lines):
            if line!=f'{w} {h} {w*h*4}' or b.stat().st_size!=4*w*h:raise ValueError('length mismatch')
            raw=b.read_bytes()
            if sha(raw)!=m['rgbaSHA'] or sha(p.read_bytes())!=key:raise ValueError('pixel/source mismatch')
            outputs.append((w,h,raw))
        return outputs
