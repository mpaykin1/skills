#!/usr/bin/env python3
"""Universal, fail-closed progressive scene scheduler. Reviews are external facts, never inferred from counters."""
import argparse, hashlib, json, sys
from pathlib import Path

STAGES=(
 ('anchor_loop',('anchor_asset','closed_motion','continuous_render')),
 ('spatial_world',('real_depth','camera_motion','occlusion','parallax')),
 ('physical_motion',('world_trajectory','velocity_continuity','contacts_and_collisions')),
 ('ensemble',('secondary_models','independent_clocks','shared_world')),
 ('interactions',('causal_events','state_transitions','physical_reactions')),
 ('living_atmosphere',('world_lighting','spatial_vfx','living_environment','composition')),
 ('complete_world',('inventory_complete','all_clips','reference_fidelity','animation_quality','offline_mobile','performance','seamless_world_loop')),
)
ROLES=('anchor','environment','actor','prop','effect','interface')
def need(x,msg):
 if not x: raise ValueError(msg)
def canon(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def read(p):return json.loads(Path(p).read_text(encoding='utf8'))
def checked_file(root,r):
 p=(root/r['path']).resolve();need(p.is_relative_to(root) and p.is_file() and p.stat().st_size>0,'missing artifact: '+str(r.get('path')))
 with p.open('rb') as f: need(hashlib.file_digest(f,'sha256').hexdigest()==r['sha256'],'changed artifact: '+str(p))
 return p

def validate_profile(manifest,profile,root):
 ids=[a['id'] for a in manifest['assets']];need(ids and len(ids)==len(set(ids)),'empty or duplicate inventory')
 need(profile['schema']=='living-world-v1' and profile['manifest_sha256']==canon(manifest),'profile not bound to manifest')
 need(profile['roles'].keys()==set(ids),'roles must cover exact manifest')
 need(all(r in ROLES for r in profile['roles'].values()),'unknown role')
 physical=profile['physical_models'];need(isinstance(physical,list) and len(physical)==len(set(physical)) and set(physical)<=set(ids),'invalid model IDs')
 need(all(a['id'] in physical for a in manifest['assets'] if a['render_method'] in ('hybrid','rgba_stack')),'physical model omitted')
 anchors=[i for i in ids if profile['roles'][i]=='anchor'];need(len(anchors)==1,'exactly one anchor required');anchor=anchors[0]
 need(not physical or anchor in physical,'physical game must start with physical anchor')
 inventory=checked_file(root,profile['inventory']);need(profile.get('style_reference') and isinstance(profile['style_reference'],list),'style references required')
 for r in profile['style_reference']:checked_file(root,r)
 return anchor

def plan(manifest,profile,state,root):
 anchor=validate_profile(manifest,profile,root)
 need(state.get('profile_sha256')==canon(profile),'state belongs to another profile')
 reviews=state.get('capabilities',{});assets=state.get('assets',{});valid={k for _,ks in STAGES for k in ks};need(set(reviews)<=valid,'unknown capability')
 need(set(assets)<=set(profile['roles']),'unknown asset in state')
 eligible=set()
 for aid,r in assets.items():
  if r.get('status') not in ('technical_candidate','ready'):continue
  if r.get('simplified_procedural') is not False:continue
  if aid in profile['physical_models'] and (r.get('hybrid_complete') is not True or set(r.get('representations',{}))!={'source','rgba_stack','detail_glb','full_glb'}):continue
  try:
   for f in r['artifacts']:checked_file(root,f)
   need(bool(r['artifacts']),'no artifacts')
   if aid in profile['physical_models']:
    for f in r['representations'].values():checked_file(root,f)
  except (KeyError,ValueError,OSError,TypeError):continue
  eligible.add(aid)
 def passed(k):
  r=reviews.get(k,{})
  if r.get('status')!='pass' or not r.get('basis') or not r.get('records'):return False
  if r.get('asset_state_sha256')!=canon(assets):return False
  try:
   for f in r['records']:checked_file(root,f)
  except (KeyError,ValueError,OSError,TypeError):return False
  if k=='anchor_asset' and anchor not in eligible:return False
  if k=='inventory_complete' and eligible!=set(profile['roles']):return False
  return True
 done=[]
 for stage,checks in STAGES:
  missing=[k for k in checks if not passed(k)]
  if missing:break
  done.append(stage)
 else:stage='final_release_preflight';missing=[]
 # Prioritize actual missing physical models; don't inflate progress with additional standalone VFX.
 order=[anchor]+[i for role in ('environment','actor','prop','effect','interface') for i,r in profile['roles'].items() if r==role]
 if stage=='anchor_loop':focus=[anchor]
 elif stage in ('spatial_world','physical_motion','ensemble'):focus=[i for i in order if i in profile['physical_models'] and i not in eligible][:3] or [anchor]
 else:focus=[i for i in order if i not in eligible][:3]
 return {'anchor':anchor,'completed_stages':done,'next_stage':stage,'missing_capabilities':missing,'focus_assets':focus,'technical_candidates':sorted(eligible),'preview_policy':'single continuous scene; previous valid assets retained; no placeholders; no catalog','final_preflight_required':True}

def main():
 p=argparse.ArgumentParser();p.add_argument('manifest');p.add_argument('profile');p.add_argument('state');p.add_argument('root',type=Path);a=p.parse_args()
 try:print(json.dumps(plan(read(a.manifest),read(a.profile),read(a.state),a.root.resolve()),ensure_ascii=False,indent=2))
 except (KeyError,ValueError,TypeError,OSError) as e:print('BLOCKED: '+str(e),file=sys.stderr);return 1
 return 0
if __name__=='__main__':sys.exit(main())
