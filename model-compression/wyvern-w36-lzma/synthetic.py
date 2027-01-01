import lzma,struct,zlib,json
from pathlib import Path as P
# Deterministic authored bytes, not any model.
r=bytes((i*i+7*i+(i//13)*11)&255 for i in range(180001))
a=lzma.compress(r,format=lzma.FORMAT_ALONE,filters=[dict(id=lzma.FILTER_LZMA1,preset=9,dict_size=1<<20)])
a=a[:5]+struct.pack('<Q',len(r))+a[13:];P('synthetic-data.bin').write_bytes(r);P('synthetic-data.lzma').write_bytes(a);P('synthetic.json').write_text(json.dumps({'size':len(r),'crc':zlib.crc32(r)}))
