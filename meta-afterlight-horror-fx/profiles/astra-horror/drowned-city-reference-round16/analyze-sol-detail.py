"""Analyze native local evidence without publishing images."""
import json
from math import sin
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

work = Path(sys.argv[1])
detail = json.loads((work/'detail.json').read_text())

def read(name):
    return np.asarray(Image.open(work/(name + '.png')).convert('RGB'), dtype=np.float64)

def differential(name, control):
    a, b, restore = map(read,(name+'-sol',name+'-without-'+control,name+'-restored-'+control))
    delta = abs(a-b).max(axis=2)
    return {'changedPixels':int((delta > 0).sum()),'peakChannelDelta':int(delta.max()),
            'restoredExactly':bool(np.array_equal(a,restore))}

def dense_flow(a, b):
    """Pyramidal Lucas–Kanade would be excessive at the small measured step."""
    a = gaussian_filter(a, .8)
    b = gaussian_filter(b, .8)
    gy, gx = np.gradient((a+b)/2)
    gt = b-a
    xx,yy,xy = (gaussian_filter(q,2) for q in (gx*gx,gy*gy,gx*gy))
    xt,yt = (gaussian_filter(q,2) for q in (gx*gt,gy*gt))
    determinant = xx*yy-xy*xy
    retained = (determinant > .12) & ((xx+yy)>.90)
    vx = (xy*yt-yy*xt)[retained]/determinant[retained]
    vy = (xy*xt-xx*yt)[retained]/determinant[retained]
    return np.hypot(vx,vy)

names = list(detail['motion'])
shot = [read(name).mean(axis=2) for name in names]
motion = [dense_flow(a,b) for a,b in zip(shot,shot[1:])]
usable = [i for i in motion if len(i)]
velocities = np.concatenate(usable) if usable else np.array([])
fps = detail['motionFps']
step = 1/fps
tracks = []
for sample in detail['probe']['motionSamples']:
    x,y,z = sample['point']
    weight, phase = sample['weight'],sample['phase']
    def coordinate(t):
        return np.array([x+weight*(.019*sin(t*1.17+phase)+.009*sin(t*2.03+phase*1.7)),
                         y,z+weight*.014*sin(t*.93+phase+1.1)])
    points = np.array([coordinate(detail['frames'][name]['time']) for name in names])
    tracks.append({
        'peakSpeedMps':float(np.linalg.norm(np.diff(points,axis=0),axis=1).max()/step),
        'peakJerkMps3':float(np.linalg.norm(np.diff(points,n=3,axis=0),axis=1).max()/step**3)
    })

factors = detail['probe']['factors']
classes = {
    'fresh':lambda a:a['fresh'],
    'weathered':lambda a:a['age']>=.85,
    'dry':lambda a:a['moisture']<=.22,
    'wet':lambda a:a['moisture']>=.68,
    'shade':lambda a:a['shade']>=.99,
    'open':lambda a:a['shade']<=.72,
    'recessed':lambda a:a['recess']>=.28
}
conditions = {}
for name, condition in classes.items():
    subset = [x for x in factors if condition(x)]
    count = sum(x['accepted'] for x in subset)
    conditions[name] = {'samples':len(subset),'accepted':count,
        'rate':count/len(subset) if subset else None}

runoff = {}
for name in detail['frames']:
    if name.startswith('runoff-') and name[7:-3].isdigit() and name.endswith('-on'):
        delta = abs(read(name) - read(name[:-2]+'off')).max(axis=2)
        runoff[name[:-3]] = {'changedPixels':int((delta > 0).sum()),'peakChannelDelta':int(delta.max())}

result = {'isolatedStoneRunoff':runoff,'buildSha256':detail['buildSha256'],'frames':len(detail['frames']),'errors':detail['errors'],
    'networkRequests':detail['requests'],'conditions':conditions,
    'contactSources':{name+'/'+role:differential(name,role) for name,role in
                      [('runoff','rust'),('wood','water'),('stone','water'),('soil','soil')]},
    'wind':{'fps':fps,'pairs':len(motion),'usablePairs':len(usable),'uniqueFrames':len(set(detail['motion'].values())),
            'flowPixelsMedian':float(np.median(velocities)) if len(velocities) else None,
            'flowPixelsP95':float(np.quantile(velocities,.95)) if len(velocities) else None,
            'tipTracks':tracks},
    'fixedSourceAudit':detail.get('collision')}
(work/'detail-analysis.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k!='fixedSourceAudit'}, indent=2))
