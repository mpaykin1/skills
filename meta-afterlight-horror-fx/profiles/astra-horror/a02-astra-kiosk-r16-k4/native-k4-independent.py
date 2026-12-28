"""Future independent native L12 check. Run only after a real native capture, no synthetic frames."""
from pathlib import Path
import hashlib,json,sys
base=Path('../drowned-city-reference-round16');sys.path.insert(0,str(base/'qa'))
from art_acceptance import source_differential
J=lambda p:json.load(open(p));sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();ev=lambda p:{'path':str(p),'sha256':sha(p)}
ct=J(base/'frozen-art-contract-r16.json');q=J('native-k4-gated-compact.json');a=source_differential('.',ct['wet_bounce_pair']|{'fixed_camera_time_exposure':True,'on':ev('k4-compact-hero.png'),'off':ev('k4-compact-wet-bounce-off.png')});v=q['masks'][0];assert a['changed_pixels']==v['changed_pixels'] and a['outside_pixels']==v['outside_pixels'] and a['flags']==v['flags'];print(json.dumps({'contractSHA256':sha(base/'frozen-art-contract-r16.json'),'nativeArtifact':q['artifact'],'originalMask':a,'restored':v['exactReon'],'minimum':v['minimum'],'scopedStatus':q['status'],'noNativePromotionWithoutFullGate':True},indent=2))
