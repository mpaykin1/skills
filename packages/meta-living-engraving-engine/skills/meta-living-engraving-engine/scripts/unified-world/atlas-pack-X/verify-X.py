"""Fail-closed exact old versus packed new raster and decoded data proof; no full-game/iPhone claims."""
from pathlib import Path
import json,hashlib,numpy as np
from PIL import Image
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def pix(a,b):
 A=np.asarray(Image.open(a).convert('RGB'));B=np.asarray(Image.open(b).convert('RGB'));assert A.shape==B.shape
 return {'changed':int(np.any(A!=B,axis=2).sum()),'pixels':A.shape[0]*A.shape[1]}
q=Path('qa');ref=q/'W-reference';r=json.load(open('pack-X-receipt.json'));w=json.load(open(q/'X-actual-source-witness.json'));assert len(w['forest'])==len(r['forest'])==57
assert all(x['name']==y['name']and x['decoded_sha256']==y['sha256']and x['raw_bytes']==y['bytes']for x,y in zip(r['forest'],w['forest']));assert r['height']['decoded_sha']==w['height']['sha256']and r['height']['raw_bytes']==w['height']['bytes']
buf=json.load(open(q/'X-actual-buffer-stats.json'));assert buf['geometryCount']==172 and buf['convertedIndices']==6803682 and max(x['maxIndex']for x in buf['cases'])==29879;assert all(x['maxIndex']<x['vertices']for x in buf['cases']);assert buf['sharedLOD']['groups']==28
old=json.load(open(ref/'W-qa.json'));new=json.load(open(q/'X-qa.json'));frames={};poses={}
for o in ['landscape','portrait']:
 a=old[o+'-packed'];b=new[o+'-packed'];assert a['models']==b['models'] and len(b['taps'])==12 and not b['errors'] and not b['requests'];assert a['actors']==b['actors']
 for k in b:
  if k.startswith('worldPose'):assert a[k]==b[k]
 poses[o]={'models':12,'actual_taps':len(b['taps']),'actor_pose_exact':True,'world_pose_exact':True}
 ff={}
 for k in b['views']:
  x=q/f'X-{o}-packed-{k}.png'
  if k.startswith('forest'):y=ref/f'W-env-{o}-new-{k[6:]}.png'
  elif k=='terrain':y=Path('/tmp/engraving-V')/f'V-{o}-packed-terrain.png'
  else:y=ref/f'W-{o}-packed-{k}.png'
  assert y.exists(),str(y);ff[k]=pix(x,y)
  assert ff[k]['changed']==0,(o,k,ff[k])
 frames[o]=ff
assert sha('mobile-rollback.html')==r['original_sha'];assert sha('Violet-Titan-Atlas-Lossless-X-Mobile.html')==r['candidate_sha'];assert sha('X-repacked.html')==r['candidate_sha'];assert sha('master-rollback.html')=='0ad5d55a9d83c23fa563e38a822c967a1835d640971c8dd777cfb8f42dc3e1ca';assert sha('native-rollback.blend')=='ec99a9a02cf6d80d215d47ec34c2c42b29a573307eabc0cc3a989a0782122e76'
out={'scope':'exact decoded asset and typed-array optimization, actual previous actor/source pose and both orientations raster preservation','before':r['original_bytes'],'after':r['candidate_bytes'],'saved':r['saved_bytes'],'sha256':r['candidate_sha'],'forest_paths_exact':57,'terrain_residual_exact':True,'source_contract':r['source_contract'],'buffer_stats':{k:v for k,v in buf.items()if k!='cases'},'typed_attribute_allocation_saved':buf['indexOld']-buf['indexNew']+buf['flexOld']-buf['flexNew']+buf['sharedLOD']['flexCPUBytesAvoided'],'possible_all_lod_gpu_duplicate_upload_bytes_avoided':buf['indexOld']-buf['indexNew']+buf['flexOld']-buf['flexNew']+buf['sharedLOD']['positionBytesAvoidedIfAllDrawn']+buf['sharedLOD']['flexBytesAvoidedIfAllDrawn'],'actual_frame_pairs':sum(len(x)for x in frames.values()),'actual_exact_frame_pairs':sum(x['changed']==0 for z in frames.values()for x in z.values()),'frames':frames,'poses':poses,'original_HQ_native_exact_retained':True,'expand_repack_byte_exact':True,'mobile_5MiB':'HOLD, required models not omitted; no physical iPhone or art parity claim','optional_color':'separate candidate, not canonical exact release unless separately accepted by owner'}
Path('proof-X.json').write_text(json.dumps(out,indent=2));print('EXACT X',out['actual_frame_pairs'],'frames',out['saved'],'bytes, actual array saved',out['typed_attribute_allocation_saved'])
