"""Replay exact source-derived PBR candidate with the native baked tile. Not a browser runtime."""
import gzip,hashlib,sys
from pathlib import Path
import numpy as np
from pack_maps import candidate_with_roughness
source,tile,out=map(Path,sys.argv[1:])
data=source.read_bytes();raw=gzip.decompress(tile.read_bytes())
if len(raw)!=256*256*4:raise ValueError('invalid tile byte length')
a=np.frombuffer(raw,dtype='<f4').reshape((256,256))
candidate,receipt=candidate_with_roughness(data,a)
if out.exists():raise ValueError('no overwrite')
out.write_bytes(candidate);print(hashlib.sha256(candidate).hexdigest())
