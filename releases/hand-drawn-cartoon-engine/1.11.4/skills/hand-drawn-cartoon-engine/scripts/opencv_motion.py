#!/usr/bin/env python3
"""Read-only native OpenCV diagnostics for authored RGBA clips. Never edits art."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path

import cv2
import numpy as np


def sha(data):
    return hashlib.sha256(data).hexdigest()


def finite(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def load_clip(folder):
    root = Path(folder).resolve()
    manifest = root / 'clip.json'
    if manifest.is_symlink():
        raise ValueError('Manifest symlink')
    m = json.loads(manifest.read_text('utf8'))
    if m.get('schema') != 1 or m.get('approved') is not True or not m.get('actorId') or not m.get('clipId') or type(m.get('loop')) is not bool:
        raise ValueError('Approved shared cel manifest required')
    w, h = m['width'], m['height']
    if any(type(x) is not int or not 1 <= x <= 4096 for x in (w, h)) or w*h > 4_194_304:
        raise ValueError('Unsupported diagnostic canvas size')
    if not isinstance(m.get('frames'), list) or not 2 <= len(m['frames']) <= 10000:
        raise ValueError('Expected 2..10000 frames')
    names = set(); last = None; labels = None
    for f in m['frames']:
        name, n = f['file'], f['number']
        if not isinstance(name, str) or not re.fullmatch(r'cel\.\d+\.png', name) or name in names or type(n) is not int or n < 1 or (last is not None and n != last + 1):
            raise ValueError('Invalid frame order/name')
        if not finite(f['duration']) or f['duration'] <= 0 or not all(finite(f[k]) for k in ('pivotX','pivotY')) or not (0 <= f['pivotX'] <= w and 0 <= f['pivotY'] <= h):
            raise ValueError('Invalid timing/pivot')
        angles = f['angles']
        if not isinstance(angles, dict) or not angles or not all(isinstance(k,str) and k and finite(v) for k,v in angles.items()) or (labels is not None and set(angles) != labels):
            raise ValueError('Inconsistent pose labels')
        labels = set(angles); names.add(name); last = n
    return root, m


def decode(root, m, f):
    path = root / f['file']
    if path.is_symlink() or not path.is_file():
        raise ValueError('Missing frame or symlink: ' + str(path))
    raw = path.read_bytes()
    if sha(raw) != f['sha256']:
        raise ValueError('Frame hash mismatch: ' + str(path))
    if raw[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('Expected PNG')
    im = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_UNCHANGED)
    if im is None or im.dtype != np.uint8 or im.shape != (m['height'], m['width'], 4):
        raise ValueError('Expected original 8-bit RGBA PNG')
    if im[:,:,3].min() != 0 or im[:,:,3].max() == 0:
        raise ValueError('Missing transparent background or visible pose')
    return im


def wrap(a):
    return math.atan2(math.sin(a), math.cos(a))


def aligned(im, frame, anchor):
    # Translation only for analysis, not an exported asset or tween.
    a = im[:,:,3].astype(np.float32) / 255.0
    col = im[:,:,:3].astype(np.float32) / 255.0 * a[:,:,None]
    rgba = np.dstack((col,a))
    mat = np.float32([[1,0,anchor[0]-frame['pivotX']],[0,1,anchor[1]-frame['pivotY']]])
    p = cv2.warpAffine(rgba,mat,(im.shape[1],im.shape[0]),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    # Neutral backdrop prevents invisible RGB from creating apparent motion.
    gray = cv2.cvtColor(p[:,:,:3],cv2.COLOR_BGR2GRAY) + (1-p[:,:,3])*.5
    clipped = float(max(0,1-p[:,:,3].sum()/max(a.sum(),1e-8)))
    return p, np.clip(gray*255,0,255).astype(np.uint8), clipped


def pair(im_a, im_b, a, b, seam=False):
    # Anchor at first pivot, both images in one root-local analysis frame.
    anchor = (a['pivotX'],a['pivotY'])
    pa, ga, ca = aligned(im_a,a,anchor); pb, gb, cb = aligned(im_b,b,anchor)
    mask_a, mask_b = pa[:,:,3] >= .2, pb[:,:,3] >= .2
    union = mask_a | mask_b
    dt = float(a['duration'])  # interval between exposure start times, including seam
    if not union.any():
        raise ValueError('No visible foreground after root alignment')
    params = dict(pyr_scale=.5, levels=3, winsize=15, iterations=3, poly_n=5, poly_sigma=1.2, flags=0)
    flow = cv2.calcOpticalFlowFarneback(ga,gb,None,**params)
    reverse = cv2.calcOpticalFlowFarneback(gb,ga,None,**params)
    yy, xx = np.indices(ga.shape,dtype=np.float32)
    mx,my = xx+flow[:,:,0], yy+flow[:,:,1]
    rev = cv2.remap(reverse,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    target = cv2.remap(pb,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    valid = mask_a & (target[:,:,3]>=.2) & (mx>=0)&(mx<=ga.shape[1]-1)&(my>=0)&(my<=ga.shape[0]-1)
    fb = np.linalg.norm(flow+rev,axis=2)
    speed = np.linalg.norm(flow,axis=2)
    reliable = valid & (fb <= 1.5+.05*speed)
    # Flow confidence is only a proxy, not a proof of correct anatomy.
    sample = int(reliable.sum()); coverage = sample/max(int(mask_a.sum()),1)
    rgba_residual = np.abs(pa-target).mean(axis=2)
    angles = {k:wrap(b['angles'][k]-v)/dt for k,v in a['angles'].items()}
    return dict(start=a['number'],end=b['number'],seam=seam,dt=dt,
        duplicate_pixels=bool(np.array_equal(im_a,im_b)),
        alpha_iou=float((mask_a&mask_b).sum()/union.sum()),
        alpha_area_change=float(abs(mask_b.sum(dtype=np.float64)-mask_a.sum(dtype=np.float64))/max(mask_a.sum(),mask_b.sum(),1)),
        root_aligned_clipping=max(ca,cb),
        flow_coverage=float(coverage),
        flow_speed_px_s=float(np.median(speed[reliable])/dt) if sample else None,
        flow_fb_error_px=float(np.median(fb[valid])) if valid.any() else None,
        motion_compensated_residual=float(np.median(rgba_residual[reliable])) if sample else None,
        joint_speed_rad_s=angles,
        root_speed_px_s=math.hypot(b['pivotX']-a['pivotX'],b['pivotY']-a['pivotY'])/dt)


def audit(folder):
    root,m=load_clip(folder); fs=m['frames']; pairs=[]
    first=prev=decode(root,m,fs[0]); unique={sha(first.tobytes())}
    for a,b in zip(fs,fs[1:]):
        im=decode(root,m,b); unique.add(sha(im.tobytes())); pairs.append(pair(prev,im,a,b)); prev=im
    if m['loop']:
        pairs.append(pair(prev,first,fs[-1],fs[0],True))
    for i,p in enumerate(pairs):
        p['joint_accel_rad_s2']=None
        p['flow_speed_change_px_s2']=None
        if i==0 and not m['loop']: continue
        q=pairs[i-1]; dt=(p['dt']+q['dt'])/2
        p['joint_accel_rad_s2']={k:(v-q['joint_speed_rad_s'][k])/dt for k,v in p['joint_speed_rad_s'].items()}
        if p['flow_speed_px_s'] is not None and q['flow_speed_px_s'] is not None:
            p['flow_speed_change_px_s2']=(p['flow_speed_px_s']-q['flow_speed_px_s'])/dt
    return dict(schema=1,opencv=cv2.__version__,actorId=m['actorId'],clipId=m['clipId'],source_manifest_sha256=sha((root/'clip.json').read_bytes()),
                loop=m['loop'],duration=sum(f['duration'] for f in fs),unique_pixel_frames=len(unique),pairs=pairs,
                verdict='DIAGNOSTICS_ONLY', caveats=['Sparse/stylized drawings, occlusion and hard cuts can invalidate optical flow.', 'Motion residual is not a flicker verdict; authored holds and accents are not defects.', 'Joint labels and actual physical contacts require independent review.'])


def compare(source, candidate):
    ar,a=load_clip(source); br,b=load_clip(candidate)
    # FFmpeg may change only encoded PNG hashes, not any other metadata.
    def canonical(m):
        return {**m,'frames':[{k:v for k,v in f.items() if k!='sha256'} for f in m['frames']]}
    if canonical(a)!=canonical(b):
        raise ValueError('Metadata changed')
    for x,y in zip(a['frames'],b['frames']):
        if not np.array_equal(decode(ar,a,x),decode(br,b,y)):
            raise ValueError('RGBA pixels changed: '+x['file'])
    return {'opencv':cv2.__version__,'frames':len(a['frames']),'exact_rgba_and_manifest_except_png_hashes':True,
            'verdict':'PIXEL_PARITY_ONLY'}


def main():
    ap=argparse.ArgumentParser(description=__doc__); sub=ap.add_subparsers(dest='mode',required=True)
    p=sub.add_parser('audit');p.add_argument('source')
    p=sub.add_parser('compare');p.add_argument('source');p.add_argument('candidate')
    args=ap.parse_args(); result=audit(args.source) if args.mode=='audit' else compare(args.source,args.candidate)
    print(json.dumps(result,ensure_ascii=False,allow_nan=False,indent=2))

if __name__=='__main__': main()
