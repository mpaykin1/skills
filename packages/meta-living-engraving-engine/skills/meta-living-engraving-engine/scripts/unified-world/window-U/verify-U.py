import json,re,hashlib,numpy as np
from pathlib import Path
from PIL import Image
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def data(p):
 s=Path(p).read_text();return (re.search(r'const DATA=(\[\{.*?\}\]);\n',s).group(1),re.search(r'const CFG=(\{.*?\});\n',s).group(1))
def img(o,k,n):return np.array(Image.open(f'U-{o}-{k}-{n}.png').convert('RGB'))
def diff(a,b):return int(np.any(a!=b,axis=2).sum())
qa=json.load(open('U-qa.json'));oldp=json.load(open('wood-T/proof-T.json'));geo=json.load(open('geometry-U-proof.json'));pane=json.load(open('pane-audit-U.json'));native=json.load(open('native-U-proof.json'));saved=json.load(open('native-U-saved-proof.json'));assert len(geo)==len(pane['all'])==48 and len(pane['neg'])==4
seeds={'chapel':27,'cottage':3,'gatehouse':11,'workshop':3,'twin-tower':11,'raised-gallery':27,'corner-inn':3,'ruined-abbey':7}
assert all(not x['collisions'] for x in geo) and native['all_prior_native_geometry_uv_color_grain_exact'] and saved['protected_exact'] and all(x['positions_indices_uv_color_exact']for x in saved['checks']) and native['before']==native['after']
assert all(not v['contacts'] for v in native['houses'].values()) and not native['cross_house_collisions'] and not native['same_house_layer_collisions'] and not json.load(open('native-layer-contact-U.json'))['contacts']
metrics={};change={};motion={};payload={};mem={}
for o in ['landscape','portrait']:
 a,b,c=(qa[o+'-'+k]for k in ['packed','raw','old']);assert not any(x['err'] or x['http'] for x in [a,b,c]);assert len(a['touch']['models'])==(11 if o=='landscape' else 4)
 def ident(x):return [(m['id'],m['kind'],m.get('contract'))for m in x['models']]
 assert ident(a)==ident(b)==ident(c);assert a['peel']['plates']==b['peel']['plates']==c['peel']['plates']==1586
 metrics[o]={};change[o]={}
 for n in ['front','ground','overhead','chapel-full','chapel-macro','chapel-side','ruined-abbey-full','ruined-abbey-macro','ruined-abbey-side']:
  x=img(o,'packed',n);y=img(o,'raw',n);z=img(o,'old',n);d=diff(x,y);assert d==0,(o,n,d);assert a['views'][n]['tri']==b['views'][n]['tri'];
  if n.endswith('-macro')or n.endswith('-side'):assert a['views'][n]['detail']==b['views'][n]['detail']==c['views'][n]['detail'],(o,n,'detail camera')
  metrics[o][n]={'pixels':int(x.shape[0]*x.shape[1]),'packed_raw_difference':d};change[o][n]={'intended_old_new_changed_pixels':diff(x,z),'rgb_MAE':float(np.abs(x.astype(float)-z).mean())}
 for n in ['chapel','ruined-abbey']:assert abs(a['touch']['models'][n]['r']-c['touch']['models'][n]['r'])<1e-5
 x=img(o,'packed','motion0');motion[o]={str(t):diff(x,img(o,'packed','motion'+str(t)))for t in [3,8]};assert motion[o]==oldp['fixed_camera_motion'][o],(o,motion[o],oldp['fixed_camera_motion'][o])
 for level in ['low','high']:
  h=level=='high';allcase=[x for x in geo if x['high']==h and x['seed']==seeds[x['family']]];mem[level]={k:sum(x[k]for x in allcase)for k in ['windows','triangles','rawBytes','packedBytes']};mem[level]['reduction']=1-mem[level]['packedBytes']/mem[level]['rawBytes']
 for k,v in a['stats']['buildings'].items():
  assert v['low']['windows']==next(x['windows']for x in geo if x['family']==k and not x['high'] and x['seed']==seeds[k])
for m,suff in [('Mobile','-Mobile'),('Master','')]:
 p='Violet-Titan-Window-U'+suff+'.html';base='mobile-rollback.html'if suff else 'master-rollback.html';assert data(p)==data(base);payload[m]={'all_prior_DATA_and_CFG_exact':True,'sha256':sha(p),'bytes':Path(p).stat().st_size,'rollback_sha256':sha(base),'rollback_bytes':Path(base).stat().st_size}
 assert Path(p).read_text().lower().count('<canvas')==1 and not any(x in Path(p).read_text().lower()for x in ['<button','<audio','<iframe'])
assert data('Violet-Titan-Window-U-Raw-Reference.html')==data('mobile-rollback.html')
allm=[m for g in pane['all']for m in g['measure']]
out={'version':'0.1.19','scope':'real layered glazing, depth, folded fabric and small warm lantern in 8 original house families; deck-safe geometry; prior source exact','payload':payload,'geometry':{'cases':48,'source_windows':len(allm),'protected_parts':sum(x['protectedParts']for x in geo),'deck_clips':sum(x['deckClips']for x in allm),'pane_thickness_range_source':[min(x['paneThickness']for x in allm),max(x['paneThickness']for x in allm)],'actual_closed_edge_pairs':sum(x['closedEdges']for x in allm),'min_positive_pane_volume':min(x['volume']for x in allm),'actual_min_curtain_ring_clearance':min(x['actualCurtainRingClearance']for x in allm),'fold_depth_range':[min(x['foldDepth']for x in allm),max(x['foldDepth']for x in allm)],'warm_windows':sum(x['warm']for x in allm),'collision_candidate_after_deck_clip':sum(x['actualCandidates']for x in geo),'new_collision':0,'raw_geometry_proof_sha256':sha('geometry-U-proof.json'),'independent_pane_proof_sha256':sha('pane-audit-U.json'),'negative_cases':pane['neg']},'native':native,'native_saved_layer_contacts':json.load(open('native-layer-contact-U.json')),'saved_native':saved,'native_scene_sha256':sha('Window-U-native.blend'),'native_scene_bytes':Path('Window-U-native.blend').stat().st_size,'browser':qa,'indexed_raw_exact':metrics,'intentional_old_new_delta':change,'fixed_camera_motion':motion,'atlas_memory':mem,'new_texture_bytes':0,'generator_cpu_benchmark':json.load(open('benchmark-U.json')),'native_world_receipt':json.load(open('oidn-receipt.json')),'master_actual':json.load(open('master-U-proof.json')),'limits':['Browser actual 3D thin pane using Fresnel/alpha approximation, not ray-traced reflection or full screen transmission buffer. Native genuine Cycles glass transmission and local emissive geometry; no claim of cross-renderer art parity.','Original structure and previously approved native mesh position/index/UV/Color/grain exact, 32 deck-crossing variant openings clipped to actual clear band, no new old-native BVH contact. Existing source architecture itself unchanged, not full physics.','Physical iPhone/FPS and Eldermere quality not demonstrated; MODEL_QUALITY_HOLD.']}
assert not out['master_actual']['err']and not out['master_actual']['http']
Path('proof-U.json').write_text(json.dumps(out,indent=2));print('U PROOF',sha('proof-U.json'),'exact pixels',sum(x['pixels']for v in metrics.values()for x in v.values()),'memory',mem,'motion',motion,'delta',change)
