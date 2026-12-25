#!/usr/bin/env python3
"""Combine exact upstream licensed source clips with their exact upstream native reference mesh. No animation authored or modified."""
import json,struct,hashlib,sys
from pathlib import Path
import numpy as np

def parse(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];assert b[:4]==b'glTF';return json.loads(b[20:20+n]),bytearray(b[28+n:])

def merge(family):
 d=Path(family);source=d/'model.glb';j,b=parse(source);names={n['name']:i for i,n in enumerate(j['nodes'])};j['animations']=[];srcs=[];tree=json.load(open('current-tree.json'));tree={x['path']:x for x in tree['tree']};
 def check(p,rel):
  raw=p.read_bytes();sha=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest();t=tree['static/assets/'+family+'/'+rel];assert sha==t['sha'] and len(raw)==t['size'];return {'name':p.name,'git_blob':sha,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'source_path':t['path']}
 model_info=check(source,'model.glb');skel_info=check(d/'skeleton.glb','skeleton.glb')
 for p in sorted(d.glob('*.glb')):
  if p.name in ('model.glb','skeleton.glb','verified-native.glb'):continue
  info=check(p,'animations/'+p.name);g,gb=parse(p);assert len(g['animations'])==1 and len(g['skins'][0]['joints'])==len(j['skins'][0]['joints']);assert all(n['name'] in names for n in g['nodes'])
  # Every animated node maps to the corresponding source-native reference joint. Verify local rest TRS.
  for node in g['nodes']:
   q=j['nodes'][names[node['name']]]
   for key,dflt in [('translation',[0,0,0]),('rotation',[0,0,0,1]),('scale',[1,1,1])]:
    x=np.asarray(node.get(key,dflt));y=np.asarray(q.get(key,dflt));assert min(np.max(np.abs(x-y)),np.max(np.abs(x+y)) if key=='rotation' else np.inf)<1e-5,(p.name,node['name'],key)
  remap={};anim=g['animations'][0];
  for si in anim['samplers']:
   for k in ('input','output'):
    idx=si[k]
    if idx in remap:si[k]=remap[idx];continue
    a=g['accessors'][idx].copy();v=g['bufferViews'][a['bufferView']].copy();off=v.get('byteOffset',0);raw=gb[off:off+v['byteLength']];b.extend(b'\0'*((-len(b))%4));v['byteOffset']=len(b);v['buffer']=0;b.extend(raw);j['bufferViews'].append(v);a['bufferView']=len(j['bufferViews'])-1;j['accessors'].append(a);remap[idx]=len(j['accessors'])-1;si[k]=remap[idx]
  for c in anim['channels']:c['target']['node']=names[g['nodes'][c['target']['node']]['name']]
  info['clip']=anim['name'];info['channels']=len(anim['channels']);info['duration']=max(j['accessors'][s['input']]['max'][0] for s in anim['samplers']);info['source_key_samples']=sum(j['accessors'][s['input']]['count'] for s in anim['samplers']);srcs.append(info);j['animations'].append(anim)
 b.extend(b'\0'*((-len(b))%4));j['buffers'][0]['byteLength']=len(b);x=json.dumps(j,separators=(',',':'),allow_nan=False).encode();x+=b' '*((-len(x))%4);raw=struct.pack('<4sII',b'glTF',2,28+len(x)+len(b))+struct.pack('<I4s',len(x),b'JSON')+x+struct.pack('<I4s',len(b),b'BIN\0')+b;out=d/'verified-native.glb';out.write_bytes(raw);receipt={'family':family,'license':'CC0 1.0 Universal','commit':'342da14956893dab0d2a4687588c2ce09f423e01','actual_official_model':model_info,'actual_official_skeleton':skel_info,'actual_clip_count':len(srcs),'verified_source_git_blob_sha1':True,'all_local_rest_coords_match':True,'source_clip_values_byte_exact':True,'clips':srcs,'merged_bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'bones':[j['nodes'][n]['name'] for n in j['skins'][0]['joints']]};(d/'receipt.json').write_text(json.dumps(receipt,indent=2));print(family,'clips',len(srcs),'bones',len(receipt['bones']),'source hashes PASS','bytes',len(raw),flush=True)
if __name__=='__main__':
 for family in ['human','kaiju']:merge(family)
