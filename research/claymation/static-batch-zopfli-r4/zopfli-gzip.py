"""Optional deterministic offline GZIP transport via native libzopfli (Apache 2.0).
Preserves bytes exactly. Explicit fallback to conventional gzip if dependency
not available in caller; do not silently mark an unavailable dependency PASS.
"""
import ctypes as C,ctypes.util,gzip,sys,hashlib
from pathlib import Path
class Opt(C.Structure):
 _fields_=[(n,C.c_int) for n in ('verbose','verbose_more','numiterations','blocksplitting','blocksplittinglast','blocksplittingmax')]
def compress(raw,iterations=8):
 if not 1<=iterations<=100:raise ValueError('invalid iterations')
 path=ctypes.util.find_library('zopfli')
 if not path:raise RuntimeError('libzopfli not available')
 lib=C.CDLL(path);lib.ZopfliInitOptions.argtypes=[C.POINTER(Opt)];lib.ZopfliInitOptions.restype=None
 lib.ZopfliCompress.argtypes=[C.POINTER(Opt),C.c_int,C.POINTER(C.c_ubyte),C.c_size_t,C.POINTER(C.c_void_p),C.POINTER(C.c_size_t)];lib.ZopfliCompress.restype=None
 opt=Opt();lib.ZopfliInitOptions(C.byref(opt));opt.numiterations=iterations
 buf=(C.c_ubyte*len(raw)).from_buffer_copy(raw);ptr=C.c_void_p();size=C.c_size_t()
 lib.ZopfliCompress(C.byref(opt),0,buf,len(raw),C.byref(ptr),C.byref(size))
 try:
  if not ptr or size.value<18:raise RuntimeError('gzip encode failed')
  out=C.string_at(ptr,size.value)
 finally:
  free=C.CDLL(None).free;free.argtypes=[C.c_void_p];free.restype=None;free(ptr)
 if gzip.decompress(out)!=raw:raise RuntimeError('lossless gate failed')
 return out
if __name__=='__main__':
 raw=Path(sys.argv[1]).read_bytes();out=compress(raw);Path(sys.argv[2]).write_bytes(out);print(f'{len(raw)} -> {len(out)} bytes; decoded SHA256 {hashlib.sha256(raw).hexdigest()}')
