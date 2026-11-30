"""Lossless single-member gzip candidate selection for an existing decoder."""
import base64
import hashlib
import json
import time
import zlib

LIMIT = 32 * 1024 * 1024


def decode(blob, limit=LIMIT):
    if not isinstance(blob, bytes) or not 1 <= limit <= LIMIT or len(blob)>LIMIT:
        raise ValueError('invalid gzip input')
    d=zlib.decompressobj(31)
    raw=d.decompress(blob,limit+1)
    if len(raw)>limit or not d.eof or d.unused_data or d.unconsumed_tail:
        raise ValueError('incomplete, concatenated or oversized gzip')
    return raw


def candidates(original, use_zopfli=False):
    raw=decode(original)
    yield 'original',original
    for level,strategy in ((6,zlib.Z_DEFAULT_STRATEGY),(9,zlib.Z_DEFAULT_STRATEGY),(9,zlib.Z_FILTERED),(9,zlib.Z_RLE)):
        c=zlib.compressobj(level,zlib.DEFLATED,31,8,strategy)
        yield f'zlib:{level}:{strategy}',c.compress(raw)+c.flush()
    if use_zopfli and len(raw)<=131072:
        import zopfli.gzip
        yield 'zopfli:5',zopfli.gzip.compress(raw,numiterations=5)


def select(original, use_zopfli=False):
    """Compare real base64 transport bytes with identical existing gzip loader.
    CPU decode timings are local proxies, not browser/startup or peak memory.
    Run in an externally time/memory-bounded worker.
    """
    raw=decode(original); rows=[]; best=original; best_name='original'
    for name,blob in candidates(original,use_zopfli):
        if decode(blob)!=raw: raise ValueError('decoded bytes changed')
        start=time.perf_counter_ns()
        for _ in range(3):
            if decode(blob)!=raw: raise ValueError('decode parity failure')
        ms=(time.perf_counter_ns()-start)/3e6
        encoded=len(base64.b64encode(blob))
        rows.append({'codec':name,'gzip_bytes':len(blob),'base64_bytes':encoded,'local_decode_mean_ms':ms})
        if encoded<len(base64.b64encode(best)):
            best,best_name=blob,name
    return best,{'status':'EXACT_DECODE_PARITY_RUNTIME_UNVERIFIED','raw_sha256':hashlib.sha256(raw).hexdigest(),'raw_bytes':len(raw),'chosen':best_name,'candidates':rows,'base64_bytes_saved':len(base64.b64encode(original))-len(base64.b64encode(best))}


def pareto(rows, objectives):
    """All objectives minimize; only independently admitted comparable rows."""
    import math
    if not 1<=len(rows)<=256 or not objectives or len(set(objectives))!=len(objectives): raise ValueError('invalid candidate set')
    if len({r['id'] for r in rows})!=len(rows): raise ValueError('duplicate candidate id')
    for r in rows:
        if r.get('admitted') is not True or any(type(r.get(k)) not in (int,float) or not math.isfinite(r[k]) or r[k]<0 for k in objectives): raise ValueError('unadmitted or invalid metric')
    def dominates(a,b):
        return all(a[k]<=b[k] for k in objectives) and any(a[k]<b[k] for k in objectives)
    return [r['id'] for r in rows if not any(dominates(a,r) for a in rows)]
