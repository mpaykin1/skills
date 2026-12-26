"""Exact compact animation patch for a specific optimized GLB; no geometry in patch."""
import base64,gzip,hashlib,json,struct,sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def split(b):
 n=struct.unpack_from('<I',b,12)[0];return b[20:20+n],b[28+n:]
def rebuild(j,b):
 return b'glTF'+struct.pack('<IIII',2,28+len(j)+len(b),len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b
def pack(base,target):
 j,b=split(base);tj,tb=split(target);n=json.loads(j)['buffers'][0]['byteLength'];assert tb[:n]==b[:n]
 payload={'format':'META-WYVERN-ANIM-1','base_sha256':sha(base),'target_sha256':sha(target),'base_bytes':n,'target_json':base64.b64encode(tj).decode(),'animation_bytes':base64.b64encode(tb[n:]).decode()}
 return base64.b64encode(gzip.compress(json.dumps(payload,separators=(',',':')).encode(),mtime=0,compresslevel=9))+b'\n'
def restore(base,patch):
 d=json.loads(gzip.decompress(base64.b64decode(patch)));assert sha(base)==d['base_sha256'];_,b=split(base);out=rebuild(base64.b64decode(d['target_json']),b[:d['base_bytes']]+base64.b64decode(d['animation_bytes']));assert sha(out)==d['target_sha256'];return out
if __name__=='__main__':
 mode,a,b,out=sys.argv[1:];base=Path(a).read_bytes();data=Path(b).read_bytes();p=pack(base,data) if mode=='pack' else restore(base,data)
 if mode=='pack':assert restore(base,p)==data
 Path(out).write_bytes(p)
