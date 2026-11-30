"""Offline COCO17 motion reference. No image synthesis or automatic pose approval."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path

NAMES = ('nose','left_eye','right_eye','left_ear','right_ear','left_shoulder','right_shoulder','left_elbow','right_elbow','left_wrist','right_wrist','left_hip','right_hip','left_knee','right_knee','left_ankle','right_ankle')
SEGMENTS = {f'{side}_{label}': (f'{side}_{a}',f'{side}_{b}') for side in ('left','right') for label,a,b in [('upper_arm','shoulder','elbow'),('forearm','elbow','wrist'),('thigh','hip','knee'),('shin','knee','ankle')]}

def sha(path):
    h=hashlib.sha256()
    with Path(path).open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()

def wrap(a):return math.atan2(math.sin(a),math.cos(a))
def sub(a,b):return (a[0]-b[0],a[1]-b[1])
def mid(a,b):return ((a[0]+b[0])/2,(a[1]+b[1])/2)
def angle(v):return math.atan2(v[1],v[0])
def norm(v):return math.hypot(*v)
def rotate(v,a):return (v[0]*math.cos(a)-v[1]*math.sin(a),v[0]*math.sin(a)+v[1]*math.cos(a))

def reference_frame(prediction, threshold=.55):
    """Candidate geometry only, never claims a measured 3D pose/contact."""
    if not math.isfinite(threshold) or not 0<threshold<=1:raise ValueError('Invalid threshold')
    points=prediction['keypoints'];scores=prediction['keypoint_scores']
    if len(points)!=17 or len(scores)!=17:raise ValueError('Expected COCO17')
    joints={}; confidence={}
    for name,p,s in zip(NAMES,points,scores):
        if len(p)!=2 or not all(math.isfinite(float(x)) for x in (*p,s)):raise ValueError('Invalid keypoint')
        joints[name]=(float(p[0]),-float(p[1]));confidence[name]=float(s)
    weak=[name for name in NAMES[5:] if confidence[name]<threshold]
    if weak:return {'status':'needs_manual_review','weakJoints':weak,'confidence':confidence}
    hip=mid(joints['left_hip'],joints['right_hip']);shoulder=mid(joints['left_shoulder'],joints['right_shoulder']);torso=sub(shoulder,hip);scale=norm(torso)
    if scale<1:return {'status':'needs_manual_review','reason':'degenerate torso','confidence':confidence}
    # Torso local +x follows pelvis -> shoulders, like a calibrated Rapier segment.
    root=angle(torso);local={k:tuple(x/scale for x in rotate(sub(v,hip),-root)) for k,v in joints.items() if k in NAMES[5:]}
    angles={};lengths={}
    for k,(a,b) in SEGMENTS.items():
        delta=sub(joints[b],joints[a]);length=norm(delta)
        if length<1:return {'status':'needs_manual_review','reason':'degenerate '+k,'confidence':confidence}
        angles[k]=wrap(angle(delta)-root);lengths[k]=length/scale
    return {'status':'candidate','confidence':confidence,'rootAngleYUp':root,'torsoPixels':scale,'angles':angles,'landmarksTorsoUnits':local,'segmentLengthsTorsoUnits':lengths,'contacts':None,'approved':False}

def mapped_candidate(frame,calibration):
    """Explicit direction offsets; no live motor command or artwork modification."""
    if frame['status']!='candidate':raise ValueError('Unreviewed weak pose')
    mapping=calibration['bodyMap'];out={}
    for body,entry in mapping.items():
        key=entry['segment'];offset=float(entry['offsetRadians'])
        if key not in frame['angles'] or not math.isfinite(offset):raise ValueError('Invalid calibration')
        out[body]=wrap(frame['angles'][key]+offset)
    return out

def run(folder,metadata,config,weights,output):
    from importlib.metadata import version
    try:from mmpose.apis import MMPoseInferencer
    except ImportError as e:raise RuntimeError('BLOCKED_RUNTIME: install MMPose/MMCV/MMEngine in compatible environment') from e
    folder=Path(folder).resolve();config=Path(config).resolve();weights=Path(weights).resolve();output=Path(output).resolve()
    if output.exists():raise ValueError('Output already exists')
    for p in (config,weights):
        if not p.is_file():raise ValueError('Trusted local model config and checkpoint required')
    m=json.loads(Path(metadata).read_text('utf8'))
    if m.get('realHumanReference') is not True or m.get('singlePersonCropped') is not True or m.get('sourceApproved') is not True:raise ValueError('Approved real human single-person cropped reference required, not stickman')
    fps=float(m['fps']);threshold=float(m.get('threshold',.55))
    if not math.isfinite(fps) or fps<=0:raise ValueError('Invalid source fps')
    if not math.isfinite(threshold) or not 0<threshold<=1:raise ValueError('Invalid threshold')
    frames=m['frames'];expected=set();numbers=[]
    if not isinstance(frames,list) or not frames:raise ValueError('No frames')
    for f in frames:
        name=f['file'];number=f['number']
        if not isinstance(name,str) or not re.fullmatch(r'[A-Za-z0-9_.-]+\.(?:png|jpg|jpeg)',name,re.I) or name in expected or type(number) is not int:raise ValueError('Invalid or duplicate source frame')
        expected.add(name);numbers.append(number)
        p=folder/name
        if not p.is_file() or p.is_symlink():raise ValueError('Missing or unsafe source frame')
    if numbers!=list(range(numbers[0],numbers[0]+len(numbers))):raise ValueError('Noncontiguous frames')
    if numbers[0]<0:raise ValueError('Negative frame number')
    if set(p.name for p in folder.iterdir() if p.suffix.lower() in ('.png','.jpg','.jpeg'))!=expected:raise ValueError('Unexpected source image')
    infer=MMPoseInferencer(pose2d=str(config),pose2d_weights=str(weights),det_model='whole_image',device='cpu')
    result=[]
    for f in frames:
        p=folder/f['file'];digest=sha(p)
        generator=infer(str(p),show=False,return_vis=False)
        try:batch=next(generator)['predictions']
        finally:generator.close()
        if len(batch)!=1 or len(batch[0])!=1:raise ValueError('Expected exactly one person per image')
        pose=reference_frame(batch[0][0],threshold)
        if m.get('calibration') and pose['status']=='candidate':pose['candidateBodyAngles']=mapped_candidate(pose,m['calibration'])
        pose.update(number=f['number'],time=(f['number']-numbers[0])/fps,sourceFile=p.name,sourceSHA256=digest)
        result.append(pose)
    doc={'schema':1,'type':'human_motion_reference_candidates','approved':False,'coordinateSystem':'image-plane y-up; torso-local +x pelvis-to-shoulders','fps':fps,'mmposeVersion':version('mmpose'),'configSHA256':sha(config),'weightsSHA256':sha(weights),'frames':result,'limitations':['2D projection only; occlusion and depth ambiguous','No inferred contact, no automatic rig retarget, no artwork generation','Human review of identity, timing, angles and contacts required']}
    output.parent.mkdir(parents=True,exist_ok=True)
    with output.open('x',encoding='utf8') as f:json.dump(doc,f,ensure_ascii=False,indent=2,allow_nan=False)
    return doc

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('frames');p.add_argument('metadata');p.add_argument('config');p.add_argument('weights');p.add_argument('output');a=p.parse_args();run(a.frames,a.metadata,a.config,a.weights,a.output)
