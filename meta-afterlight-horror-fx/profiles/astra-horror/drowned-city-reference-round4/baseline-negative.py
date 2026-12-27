from pathlib import Path
from PIL import Image
import hashlib,json
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
r=json.load(open('baseline-replay-proof.json'));expected=r['artifactSha256'];hero=r['runs'][0]
def validate(artifact_sha,path,pose,viewport,expected_sha=expected):
 if artifact_sha!=expected_sha:return {'status':'BLOCKED_EVIDENCE','reason':'artifact hash mismatch'}
 if tuple(Image.open(path).size)!=(viewport['width'],viewport['height']):return {'status':'BLOCKED_EVIDENCE','reason':'capture viewport/crop mismatch'}
 if pose['position']!=hero['position'] or pose['angles']!=hero['angles'] or pose['time']!=hero['time']:return {'status':'BLOCKED_EVIDENCE','reason':'frozen camera/time mismatch'}
 if sha(path)!=hero['hash']:return {'status':'BLOCKED_EVIDENCE','reason':'actual hero pixel hash mismatch'}
 return {'status':'MATCHED_NATIVE_BASELINE'}
im=Image.open('baseline-landscape-a.png');im.crop((16,8,im.width-20,im.height-10)).save('baseline-negative-crop.png')
actual=validate(expected,'baseline-landscape-a.png',hero,hero['viewport'])
wrongHash=validate('0'*64,'baseline-landscape-a.png',hero,hero['viewport'])
wrongCrop=validate(expected,'baseline-negative-crop.png',hero,hero['viewport'])
wrongPose=validate(expected,'baseline-landscape-a.png',{**hero,'angles':[.1,.2]},hero['viewport'])
result={'scope':'local baseline capture contract negative tests, not artistic score nor complete architecture negative QA','positive':actual,'wrong_hash':wrongHash,'wrong_crop':wrongCrop,'wrong_camera':wrongPose,'two_independent_replays_exact':r['repeatExact'],'landmarks_repeat_exact':r['landmarksRepeatExact']}
assert actual['status']=='MATCHED_NATIVE_BASELINE' and all(result[k]['status']=='BLOCKED_EVIDENCE'for k in ['wrong_hash','wrong_crop','wrong_camera'])
json.dump(result,open('baseline-negative-proof.json','w'),indent=2);print(result)
