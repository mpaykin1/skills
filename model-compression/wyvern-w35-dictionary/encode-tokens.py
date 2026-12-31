"""Exact W34 literal dictionary transport; no geometry, renderer or numeric-value changes."""
from pathlib import Path as P
import argparse,collections,hashlib,json,re,struct,zlib,zstandard as z
def encode(raw,max_dict=383):
 if not 1<=max_dict<=383 or len(raw)<16 or len(raw)>64000000:raise ValueError('input range')
 magic,n,total,crc=struct.unpack_from('<IIII',raw)
 if magic!=0x4e343357 or not 1<=n<=128 or 16+4*n>len(raw):raise ValueError('W34 shape')
 pos=16+n*4;regions=[]
 for i in range(n):
  v=struct.unpack_from('<I',raw,16+4*i)[0];length=v&0x7fffffff
  if pos+length>len(raw):raise ValueError('W34 extent')
  p=raw[pos:pos+length]
  if v>>31:
   if len(p)<23:raise ValueError('numeric block header')
   original,lit,f32,f64,ints=struct.unpack_from('<IIIII',p)
   if 23+lit+f32+f64+ints!=length:raise ValueError('numeric block extent')
   a,b=pos+23,pos+23+lit
  else:a,b=pos,pos+length
  if a<b and all(x<128 for x in raw[a:b]):regions.append((a,b,i))
  pos+=length
 if pos!=len(raw) or not regions:raise ValueError('W34 trailing extent')
 rx=re.compile(rb'[A-Za-z_$][A-Za-z0-9_$]{2,80}');freq=collections.Counter()
 for a,b,i in regions:freq.update(rx.findall(raw[a:b]))
 dictionary=[x for x,f in sorted(freq.items(),key=lambda x:((len(x[0])-1)*x[1],x[0]),reverse=True)[:max_dict] if f>1]
 if not dictionary:raise ValueError('no dictionary')
 codes={v:bytes([128+i]) if i<127 else bytes([255,i-127]) for i,v in enumerate(dictionary)}
 out=bytearray(struct.pack('<IIII',0x35335754,len(raw),len(dictionary),len(regions)))
 for word in dictionary:out.extend(bytes([len(word)])+word)
 prev=0
 for a,b,i in regions:
  x=rx.sub(lambda m:codes.get(m.group(0),m.group(0)),raw[a:b])
  out.extend(struct.pack('<III',a-prev,b-a,len(x)));out.extend(raw[prev:a]);out.extend(x);prev=b
 out.extend(raw[prev:])
 return bytes(out),{'dictionaryTokens':len(dictionary),'regions':len(regions),'regionIds':[i for a,b,i in regions],'w34RawCRC':zlib.crc32(raw),'w34RawSHA':hashlib.sha256(raw).hexdigest()}
def main():
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('dest');p.add_argument('--max-dict',type=int,default=383);a=p.parse_args()
 raw=P(a.source).read_bytes();o,r=encode(raw,a.max_dict);prefix=P(a.dest);prefix.with_suffix('.raw').write_bytes(o);c=z.ZstdCompressor(level=22).compress(o);assert z.ZstdDecompressor().decompress(c)==o;prefix.with_suffix('.zst').write_bytes(c);r.update({'transportBytes':len(o),'packedBytes':len(c),'originalPackedBytes':len(z.ZstdCompressor(level=22).compress(raw))});prefix.with_suffix('.json').write_text(json.dumps(r,indent=2));print(r)
if __name__=='__main__':main()
