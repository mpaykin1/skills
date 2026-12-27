"""Optical flow from native foliage frames. Physical jerk from the same shader trajectory."""
import gzip
import json
from pathlib import Path

import cv2
import numpy as np

evidence = Path(__file__).parent / 'evidence'
config = json.loads((evidence / 'leaf-sampling.json').read_text())
w, h, fps = config['w'], config['h'], config['fps']
raw = evidence / 'leaf-frames.gray'
archive = evidence / 'leaf-frames.gray.gz'
data = raw.read_bytes() if raw.exists() else gzip.decompress(archive.read_bytes())
frames = np.frombuffer(data, dtype=np.uint8).reshape(config['frames'], h, w)
assert len(frames) >= 120

x, y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
samples = []
pair_counts = []
vector_sums = []
for a, b in zip(frames, frames[1:]):
    forward = cv2.calcOpticalFlowFarneback(a, b, None, .5, 3, 15, 3, 5, 1.2, 0)
    backward = cv2.calcOpticalFlowFarneback(b, a, None, .5, 3, 15, 3, 5, 1.2, 0)
    inverse = cv2.remap(backward, x + forward[...,0], y + forward[...,1], cv2.INTER_LINEAR)
    gx = cv2.Sobel(a, cv2.CV_32F, 1, 0)
    gy = cv2.Sobel(a, cv2.CV_32F, 0, 1)
    valid = (np.hypot(gx, gy)>12) & (np.linalg.norm(forward+inverse, axis=2)<.35)
    vecs = forward[valid]
    pair_counts.append(len(vecs))
    vector_sums.append(np.sum(vecs, axis=0).tolist())
    samples.extend(np.linalg.norm(vecs, axis=1).tolist())
assert samples and min(pair_counts)>0
assert np.percentile(samples,95) > 0

# Position is already in metres, time in seconds. Full-weight tips normalize all leaves to weight 1.
phase = np.asarray(config['tips'],dtype=np.float64)[None,:]
t = (np.arange(len(frames),dtype=np.float64)*.87/fps)[:,None]
lag=.31*np.sin(phase*1.73)
gust=.73+.17*np.sin(.36*t-lag)+.10*np.sin(.57*t+lag)
a=t*(.64+.11*np.sin(phase))+phase+.22*np.sin(.41*t+lag)
position = np.stack((.115*gust*np.sin(a),.038*gust*np.sin(a*.83+1.1),
                     .054*gust*np.cos(a*.71+phase*.4)),axis=2)
jerk = np.linalg.norm(np.diff(position,n=3,axis=0)*fps**3,axis=2)
report = dict(frames=len(frames), framePairs=len(frames)-1, resolution=[w,h],
              vectorCount=len(samples), minVectorsPerPair=min(pair_counts),
              opticalFlowMedianPx=float(np.median(samples)), opticalFlowP95Px=float(np.percentile(samples,95)),
              tipPhases=len(np.unique(phase)), jerkP95MetresPerSecondCubed=float(np.percentile(jerk,95)),
              jerkMaxMetresPerSecondCubed=float(np.max(jerk)), pairVectors=pair_counts, pairVectorSums=vector_sums)
(evidence/'flow.json').write_text(json.dumps(report,indent=2)+'\n')
archive.write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
assert report['jerkP95MetresPerSecondCubed'] < .05
print({k:v for k,v in report.items() if not k.startswith('pair')})
