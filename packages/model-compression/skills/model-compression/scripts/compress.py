#!/usr/bin/env python3
"""Lossless core GLB repacker; external codecs are deliberately not implicit."""
import argparse, gzip, hashlib, json, struct, zlib, pathlib, copy
MAX = 256 * 1024 * 1024
U = struct.Struct('<I')
def require(ok, msg):
    if not ok: raise ValueError(msg)
def parse(b):
    require(20 <= len(b) <= MAX, 'size limit or truncated GLB')
    require(struct.unpack_from('<4sII',b)==(b'glTF',2,len(b)), 'invalid GLB header')
    p=12; chunks=[]
    while p<len(b):
        require(p+8<=len(b),'truncated chunk')
        n,t=struct.unpack_from('<I4s',b,p);p+=8
        require(n%4==0 and p+n<=len(b),'invalid chunk bounds')
        chunks.append((t,b[p:p+n]));p+=n
    require([t for t,_ in chunks] in ([b'JSON'],[b'JSON',b'BIN\0']),'unsupported chunks')
    j=json.loads(chunks[0][1]); require(j.get('asset',{}).get('version')=='2.0','not glTF 2.0')
    raw=chunks[1][1] if len(chunks)>1 else b''
    return j,raw
def pad(b, c=b'\0'): return b+c*((-len(b))%4)
def pack(j,b,hasbin):
    d=pad(json.dumps(j,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode(),b' ')
    body=struct.pack('<I4s',len(d),b'JSON')+d
    if hasbin:
        b=pad(b);body+=struct.pack('<I4s',len(b),b'BIN\0')+b
    return struct.pack('<4sII',b'glTF',2,12+len(body))+body
def png_chunks(b):
    require(b[:8]==b'\x89PNG\r\n\x1a\n','not PNG');p=8;out=[]
    while p<len(b):
        require(p+12<=len(b),'PNG truncated');n=struct.unpack_from('>I',b,p)[0];t=b[p+4:p+8];end=p+12+n
        require(end<=len(b),'PNG bounds');data=b[p+8:p+8+n];crc=struct.unpack_from('>I',b,p+8+n)[0]
        require(zlib.crc32(t+data)==crc,'PNG CRC');out.append((t,data));p=end
    require(out and out[0][0]==b'IHDR' and out[-1]==(b'IEND',b''),'PNG structure')
    return out
def png_chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
def inflate(d):
    obj=zlib.decompressobj();out=obj.decompress(d,MAX+1)
    require(len(out)<=MAX and obj.eof and not obj.unused_data and not obj.unconsumed_tail,'PNG inflate limit or trailing data')
    return out
def optimize_png(b):
    cs=png_chunks(b);ids=[i for i,(t,_) in enumerate(cs) if t==b'IDAT'];require(ids and ids==list(range(ids[0],ids[-1]+1)),'noncontiguous IDAT')
    raw=inflate(b''.join(cs[i][1] for i in ids));old=b''.join(cs[i][1] for i in ids)
    opts=[old]
    for strategy in (zlib.Z_DEFAULT_STRATEGY,zlib.Z_FILTERED,zlib.Z_RLE):
        z=zlib.compressobj(9,zlib.DEFLATED,15,9,strategy);opts.append(z.compress(raw)+z.flush())
    best=min(opts,key=len);require(inflate(best)==raw,'PNG parity')
    result=b[:8]+b''.join(png_chunk(t,d) for t,d in cs[:ids[0]]+[(b'IDAT',best)]+cs[ids[-1]+1:]);return result if len(result)<len(b) else b
def walk(v):
    if isinstance(v,dict):
        yield v
        for x in v.values(): yield from walk(x)
    elif isinstance(v,list):
        for x in v: yield from walk(x)
def optimize(src):
    j,raw=parse(src);hasbin=bool(raw);candidate=pack(j,raw,hasbin)
    # Unknown extensions/extras may contain private byte offsets. Never relocate them.
    if any('extensions' in x or 'extras' in x for x in walk(j)) or j.get('extensionsUsed') or j.get('extensionsRequired'):
        return min((src,candidate),key=len)
    buffers=j.get('buffers',[]);views=j.get('bufferViews',[])
    if not raw or len(buffers)!=1 or 'uri' in buffers[0] or any('uri' in x for x in j.get('images',[])):
        return min((src,candidate),key=len)
    length=buffers[0]['byteLength'];require(0<=len(raw)-length<=3,'buffer length')
    spans=[]
    for i,v in enumerate(views):
        a=v.get('byteOffset',0);n=v['byteLength'];require(v['buffer']==0 and a>=0 and n>0 and a+n<=length and a%4==0,'unsupported view');spans.append((a,a+n,i))
    spans.sort();pos=0
    for a,b,_ in spans:
        # No data discarded from nonzero gaps or overlapping views.
        if a<pos or any(raw[pos:a]): return min((src,candidate),key=len)
        pos=b
    if any(raw[pos:]): return min((src,candidate),key=len)
    refs={}
    for x in walk(j):
        if 'bufferView' in x: refs.setdefault(x['bufferView'],[]).append(x)
    images=j.get('images',[]);new=copy.deepcopy(j);out=bytearray();expected={}
    for a,b,i in spans:
        data=raw[a:b];r=refs.get(i,[])
        if r and all(any(x is im for im in images) and x.get('mimeType')=='image/png' for x in r):
            data=optimize_png(data)
        out.extend(b'\0'*((-len(out))%4));v=new['bufferViews'][i];v['byteOffset']=len(out);v['byteLength']=len(data);out.extend(data);expected[i]=data
    if not out: return min((src,candidate),key=len)
    new['buffers'][0]['byteLength']=len(out);repacked=pack(new,bytes(out),True)
    jj,bb=parse(repacked);require(jj==new,'metadata parity')
    for i,v in enumerate(jj['bufferViews']):
        a=v.get('byteOffset',0);require(bb[a:a+v['byteLength']]==expected[i],'buffer view parity')
    return min((src,candidate,repacked),key=len)
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);p.add_argument('--gzip',action='store_true',help='Exact source-byte transport gzip; NOT directly loadable GLB');a=p.parse_args()
    require(a.source.resolve()!=a.output.resolve() and not a.output.exists(),'output must be new, original protected')
    require(a.source.stat().st_size<=MAX,'source exceeds limit');src=a.source.read_bytes();parse(src)
    if a.gzip:
        result=gzip.compress(src,compresslevel=9,mtime=0);require(gzip.decompress(result)==src,'gzip parity')
    else: result=optimize(src)
    with a.output.open('xb') as f: f.write(result)
    print(f'{len(src)} -> {len(result)} bytes; {100*(1-len(result)/len(src)):.2f}% saved')
if __name__=='__main__': main()
