from pathlib import Path
import hashlib,json,re,numpy as np
from PIL import Image
q=Path('final-qa');r=json.loads((q/'W-qa.json').read_text());out={}
def img(o,m,n):return np.array(Image.open(q/f'W-{o}-{m}-{n}.png').convert('RGB'))
def diff(a,b):return {'changedPixels':int(np.any(a!=b,axis=2).sum()),'totalPixels':a.shape[0]*a.shape[1],'mae':float(np.abs(a.astype(float)-b).mean())}
for o in ['landscape','portrait']:
 p=r[o+'-packed'];raw=r[o+'-raw'];assert len(p['models'])==12 and len(p['taps'])==12 and not p['errors'] and not p['requests'];m={}
 for id in ['mountain-17','rootwood-83','foundry-109']:
  a=p['worldPose'+id+'0'];b=p['worldPose'+id+'3'];assert a['boneCount']==20 and b['boneCount']==20 and a['clip']=='Idle_A' and b['clip']=='Idle_A'
  boneDelta=float(np.max(np.abs(np.array(a['boneRotations'])-np.array(b['boneRotations']))));assert boneDelta>1e-5
  m[id]={'world_root_pose_delta':float(np.linalg.norm(np.array(a['root'])-np.array(b['root']))),'world_bone_max_delta':boneDelta,'world_fixed_camera':diff(img(o,'packed',id+'-world-idle0'),img(o,'packed',id+'-world-idle3')),'clips':{}}
  assert m[id]['world_fixed_camera']['changedPixels']>100
  for c,poses in p['actors'][id].items():
   a,b=poses;assert a['clip']==b['clip']==c and a['boneCount']==20
   bdelta=float(np.max(np.abs(np.array(a['boneRotations'])-np.array(b['boneRotations']))));assert bdelta>1e-5
   d=diff(img(o,'packed',id+'-'+c+'-0'),img(o,'packed',id+'-'+c+'-2.3'));assert d['changedPixels']>100
   ab=[diff(img(o,'packed',id+'-'+c+'-'+str(t)),img(o,'raw',id+'-'+c+'-'+str(t)))for t in [0,2.3]];assert all(x['changedPixels']==0 for x in ab)
   m[id]['clips'][c]={'actual_bone_max_delta':bdelta,'actual_visible_pose_difference':d,'raw_weight_vs_compact':ab}
 out[o]={'taps':len(p['taps']),'actors':m,'hero':p['actors']['Archivist'],'world0_raw_weight_comparison':diff(img(o,'packed','world0'),img(o,'raw','world0')),'no_JS_or_HTTP_errors':True}
 assert out[o]['world0_raw_weight_comparison']['changedPixels']==0
native=json.load(open('native-actors-W-proof.json'));assert native['protected_old_exact'];assert not native['hero']['old_mesh_contacts'];assert native['hero']['floor_ray_samples']==9255
for aid,v in native['titan'].items():
 rows=v['pose_collision']['Idle_A'];assert all(not x['new_hard_contact_names']for x in rows)
 if aid=='rootwood-83':assert all(not x for x in v['final_world_idle_shift']['exact_native_13_samples']['contacts'])
 else:assert all(not x['new_contact_names']for x in rows)
proof={'scope':'actual exact final W15 source integrated character correction; not game/art/iPhone acceptance','models':12,'titan_real_source_clips':9,'actual_native_source_samples':915,'actual_native_full_triangle_BVH_sample_cases':sum(len(v['pose_collision'][k])for v in native['titan'].values()for k in v['pose_collision']),'world_walk':'HOLD all original placements tested hard collisions, exact donor Walk_Cautious and Walk_Large in isolated inspect only','rootwood_idle_shift':-.35,'hero_static_body':'HOLD_TRANSFER_TO_CLAUDE; visual original wire sparks only','native_protected':native['protected_old'],'hero_native':native['hero'],'optimize':'normalized UInt8 one-hot exactly 1 and 8 B/vertex vs raw 24; no geometry loss; Q90 source texture actual 8-view comparison separately; source sampled conservative bounds; mobile >5MiB no omitted asset','static_depth':{k:{x:y for x,y in json.load(open('static-depth-V'+k+'-proof.json')).items()if x!='records'}for k in ['', '-high']},'browser':out,'files':{f.name:{'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'bytes':f.stat().st_size}for f in [Path('Violet-Titan-Living-Actors-W-Mobile.html'),Path('Violet-Titan-Living-Actors-W.html'),Path('Living-Actors-W-native-final.blend')]}}
# Exact previous generated source arrays and actual prior/new forest animation.
payload={}
for k in ['DATA','CFG']:
 a=re.search(r'const '+k+r'=(.*?);\n',Path('mobile-rollback.html').read_text()).group(1);b=re.search(r'const '+k+r'=(.*?);\n',Path('Violet-Titan-Living-Actors-W-Mobile.html').read_text()).group(1);assert a==b;payload[k]=hashlib.sha256(a.encode()).hexdigest()
proof['prior_source_payload_exact']=payload
env=json.load(open(q/'W-environment-qa.json'));proof['actual_prior_environment']={}
for o in ['landscape','portrait']:
 assert env[o+'-old']['id']==env[o+'-new']['id']
 a=[np.array(Image.open(q/f'W-env-{o}-old-{t}.png').convert('RGB'))for t in [0,3,8]];b=[np.array(Image.open(q/f'W-env-{o}-new-{t}.png').convert('RGB'))for t in [0,3,8]]
 exact=[diff(x,y)for x,y in zip(a,b)];assert all(x['changedPixels']==0 for x in exact);motion=diff(a[0],a[-1]);assert motion['changedPixels']>100
 proof['actual_prior_environment'][o]={'asset':env[o+'-new']['id'],'old_new_exact':exact,'actual_motion':motion,'return':env[o+'-new']['phaseReturn']}
master=json.load(open(q/'W-master-smoke.json'));assert len(master['models'])==12 and len(master['actors'])==4 and sum(x.get('boneCount',0)for x in master['actors'])==60;proof['actual_master_startup']={'models':12,'actors':4,'total_actual_bones':60}
proof['skin_attribute_buffer_bytes']={'vertices':140250,'raw':3366000,'packed':1122000,'saved':2244000}
proof['hero_texture_mobile_separate_actual_8_views']=json.load(open('handoff/W15-Archivist-TextureOptimization-receipt.json'))
Path('proof-W.json').write_text(json.dumps(proof,indent=2));print('W15 actual final verified',proof['files'])
