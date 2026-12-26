#!/usr/bin/env python3
"""Lossless storage fallback for a GLB, including GLBs already compressed by Draco/meshopt."""
import argparse,gzip,hashlib,json,pathlib,struct

def sha(data):return hashlib.sha256(data).hexdigest()
def pack(source,output):
    data=source.read_bytes()
    if len(data)<20 or data[:4]!=b'glTF' or struct.unpack_from('<II',data,4)!=(2,len(data)):raise ValueError('Invalid GLB v2 header')
    n=struct.unpack_from('<I',data,12)[0]; doc=json.loads(data[20:20+n]); compressed=gzip.compress(data,compresslevel=9,mtime=0)
    if len(compressed)>=len(data):raise ValueError('No storage benefit: preserve original')
    if gzip.decompress(compressed)!=data:raise ValueError('Round trip mismatch')
    output.write_bytes(compressed)
    return {'source_sha256':sha(data),'packed_sha256':sha(compressed),'original_bytes':len(data),'packed_bytes':len(compressed),'storage_saving_percent':round(100*(1-len(compressed)/len(data)),4),'exact_roundtrip':True,'required_extensions':doc.get('extensionsRequired',[]),'meshes':len(doc.get('meshes',[])),'skins':len(doc.get('skins',[])),'animations':len(doc.get('animations',[])),'scope':'storage only, no GPU/LOD/render or runtime performance claim'}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args();print(json.dumps(pack(a.source,a.output),indent=2))
