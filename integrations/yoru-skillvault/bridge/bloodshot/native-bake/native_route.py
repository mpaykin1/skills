"""Select a safe independent native preview path; never change the source for compatibility."""
import json,sys,hashlib
from pathlib import Path
from pack_maps import parse_glb
def route(p):
 b=Path(p).read_bytes();d,_=parse_glb(b)
 reasons=[]
 if any(m.get('alphaMode','OPAQUE')!='OPAQUE' for m in d.get('materials',[])):reasons.append('Bloodshot0.1.1 rejects MASK and BLEND')
 if d.get('skins') or d.get('animations'):reasons.append('native studio preview is static; preserve approved skeletal animation in authoritative runtime')
 if d.get('extensionsRequired'):reasons.append('extension compatibility not independently guaranteed')
 if any(x.get('uri') for k in ['buffers','images'] for x in d.get(k,[])):reasons.append('external resources require separately licensed verified import')
 return {'sha256':hashlib.sha256(b).hexdigest(),'route':'authoritative_blender_and_game_render' if reasons else 'native_bloodshot_static_preview_candidate','reasons':reasons,'release_gate':'not_evaluated','never_remove_transparency_for_release':True,'require_actual_frame_and_all_parts':True}
if __name__=='__main__': print(json.dumps(route(sys.argv[1]),indent=2))
