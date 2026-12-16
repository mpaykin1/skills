"""FastNoise2 v1.1.1 native C API. Offline, deterministic, no runtime DLL."""
import argparse, ctypes as C, json, math
from pathlib import Path

def generate(dll, n=131, seed=214, step=1.0):
    if not 8<=n<=512: raise ValueError("Grid resolution out of range")
    d=C.CDLL(str(Path(dll).resolve()))
    d.fnGetMetadataName.argtypes=[C.c_int]; d.fnGetMetadataName.restype=C.c_char_p
    d.fnNewFromMetadata.argtypes=[C.c_int,C.c_uint]; d.fnNewFromMetadata.restype=C.c_void_p
    d.fnDeleteNodeRef.argtypes=[C.c_void_p]; d.fnDeleteNodeRef.restype=None
    d.fnGenUniformGrid2D.argtypes=[C.c_void_p,C.POINTER(C.c_float),C.c_float,C.c_float,C.c_int,C.c_int,C.c_float,C.c_float,C.c_int,C.POINTER(C.c_float)]
    d.fnGenUniformGrid2D.restype=None
    ident=next(i for i in range(d.fnGetMetadataCount()) if d.fnGetMetadataName(i)==b'Simplex')
    node=d.fnNewFromMetadata(ident,0xffffffff)
    if not node:raise RuntimeError("FastNoise2 node unavailable")
    out=[0.]*(n*n)
    try:
        for octv,amp in enumerate((1,.48,.22,.10)):
            a=(C.c_float*(n*n))()
            st=step*2**octv
            d.fnGenUniformGrid2D(node,a,0,0,n,n,st,st,seed+octv*19,None)
            for i,x in enumerate(a):out[i]+=x*amp
    finally:d.fnDeleteNodeRef(node)
    out=[v/1.8 for v in out]
    if not all(map(math.isfinite,out)):raise RuntimeError("Nonfinite noise")
    return {"size":n,"seed":seed,"height":[round(x,6) for x in out]}

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--dll",required=True);p.add_argument("--out",required=True);p.add_argument("--size",type=int,default=131);p.add_argument("--seed",type=int,default=214)
    a=p.parse_args();r=generate(a.dll,a.size,a.seed);Path(a.out).write_text(json.dumps(r,separators=(",",":")),encoding="utf-8");print("FastNoise2",a.size,min(r["height"]),max(r["height"]))
