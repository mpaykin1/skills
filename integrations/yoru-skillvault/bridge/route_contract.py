"""Small routing contract for the existing META dispatcher, not a scheduler or a second registry."""
import json,re
from pathlib import Path
CONFIG=json.loads((Path(__file__).resolve().parent/'routes.json').read_text())
SHA=re.compile(r'[0-9a-f]{64}\Z')
def plan(category, source_sha256, rights, motion_policy='source-only'):
 if not isinstance(source_sha256,str) or not SHA.fullmatch(source_sha256):raise ValueError('source digest required')
 if rights not in ('owner-projects','license-cleared'):raise PermissionError('rights unresolved')
 if motion_policy!='source-only':raise ValueError('only licensed recorded/original approved donor motion allowed')
 if category not in CONFIG['categories']:raise ValueError('unknown category; return to META FINISH')
 r=CONFIG['categories'][category]
 return {'category':category,'source_sha256':source_sha256,'rights':rights,'motion_policy':motion_policy,'production':r['production'],'checks':r['checks'],'stage':'planned_not_executed','release_gate':CONFIG['mandatory_release_gate']}
def feedback(failed_gate, evidence, phase):
 if not isinstance(evidence,dict) or not evidence:raise ValueError('measured evidence required')
 if phase not in ('source','placement','post-pack','rig','world'):raise ValueError('unknown phase')
 if failed_gate not in CONFIG['feedback']:raise ValueError('unknown gate')
 target=CONFIG['feedback'][failed_gate].get(phase,CONFIG['feedback'][failed_gate].get('default'))
 if not target:raise ValueError('unmapped stage')
 return {'failed_gate':failed_gate,'phase':phase,'owner':target,'evidence':evidence,'status':'HOLD_REPAIR_AND_RECHECK','allow_delivery':False,'preserve_previous_accepted':True}
def motion_diagnostics(lines):
 if not isinstance(lines,list) or not lines:raise ValueError('audit not run')
 # Native imported action diagnostics are triage only. Never overwrite approved tracks.
 alerts=[x for x in lines if x.startswith(('LOOP SEAM:','QUATERNION FLIP','FOOT NOT ON FLOOR','FOOT BELOW FLOOR','FOOT SLIDE','SCALE KEYS'))]
 return {'alerts':alerts,'status':'HOLD_NATIVE_MOTION_REVIEW' if alerts else 'DIAGNOSTIC_ONLY','full_motion_acceptance':False,'owner':'Animation Quality + Hero Animator', 'action':'validate against actual donor and world contacts; if no accepted compatible clip, HOLD_TRANSFER_TO_CLAUDE'}
