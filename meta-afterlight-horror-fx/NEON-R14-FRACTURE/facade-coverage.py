"""Actual roadway-facing world-metric facade occupancy diagnostic, not screen pixels.
The source-solid nearest horizontal x ray at every 0.40m y/z sample determines eligible facade.
The sign envelope is a conservative projection, not lit glyph area.
"""
from pathlib import Path
import numpy as np,json,math,collections
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=Path.cwd();B=P.parent/'neon-city-r9-climbers';man=json.load(open(B/'source-world/manifest.json'));inst=json.load(open(B/'source-instances.json'));m=json.load(open(P.parent/'time-bridge-r1/r4-source/r4/world-manifest.json'));signs=json.load(open(B/'charts2.json'))['signs'];r=m['road'];road=lambda z:r['centerAmplitude1']*math.sin(z*r['f1'])+r['centerAmp2']*math.sin(z*r['f2']+r['phase'])
trees=[]
for a in man:
 v=np.fromfile(B/'source-world'/f"{a['i']}.p",'<f4').reshape(-1,3);f=np.fromfile(B/'source-world'/f"{a['i']}.i",'<u4').reshape(-1,3);trees.append((a['i'],a['name'],BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True,epsilon=0),v.min(0),v.max(0)))
D=.4;Z=3.;out=[];eligible=[]
for d in range(8):
 name=inst[d]['name'];lo,hi=map(np.array,inst[d]['bounds']);center=(lo+hi)*.5;ss=[(s['id'],np.array(s['bounds'][0]),np.array(s['bounds'][1]))for s in signs if s['source']==name];zones={};pixels=0;hits=0;signHits=set();support=[]
 for z in np.arange(math.floor(lo[2]/D)*D+D/2,hi[2],D):
  x=road(z);side=1 if center[0]>x else -1;direction=Vector((side,0,0))
  for y in np.arange(1.2+D/2,hi[1],D):
   best=160.;hit=None
   for i,n,t,mn,mx in trees:
    if mn[1]>y or mx[1]<y or mn[2]>z or mx[2]<z:continue
    if side>0 and (mx[0]<x or mn[0]>x+best)or side<0 and(mn[0]>x or mx[0]<x-best):continue
    p,normal,f,dist=t.ray_cast(Vector((x,y,z)),direction,best)
    if p is not None and dist>.01 and dist<best:best=dist;hit=(i,p,normal,f)
   if hit is None or hit[0]!=d or abs(hit[2][1])>.40:continue
   pixels+=1;px=hit[1][0];zone=(math.floor((z-lo[2])/Z),math.floor((y-1.2)/Z));rec=zones.setdefault(zone,[0,0,set(),[]]);rec[0]+=1;rec[3].append({'position':list(hit[1]),'normal':list(hit[2]),'triangle':int(hit[3]),'district':d})
   sids=[i for i,l,h in ss if l[1]<=y<=h[1] and l[2]<=z<=h[2] and l[0]-.65<=px<=h[0]+.65]
   # exact nearest source visible surface plus sign bounds within .65m of that surface.
   if sids:hits+=1;rec[1]+=1;rec[2].update(sids);signHits.update(sids)
 # An eligible 3 x 3m world zone needs >=4 independently sourced facade hits.
 good={k:v for k,v in zones.items()if v[0]>=4};occ={k:v for k,v in good.items()if v[1]>=1}
 row={'district':d,'eligibleZones':len(good),'occupiedZones':len(occ),'eligibleProjectedM2':pixels*D*D,'signEnvelopeProjectedM2':hits*D*D,'signAnchors':len(ss),'roadVisibleEnvelopeSigns':len(signHits),'zoneCoverage':len(occ)/max(1,len(good)),'eligibleSamples':pixels,'envelopeSamples':hits}
 out.append(row);eligible.extend({'district':d,'zBin':k[0],'yBin':k[1],'sourceFacadeSamples':v[0],'visibleSignEnvelopeSamples':v[1],'signIds':sorted(v[2]),'candidateAnchors':sorted(v[3],key=lambda a:(a['position'][1]-(1.2+(k[1]+.5)*Z))**2+(a['position'][2]-(lo[2]+(k[0]+.5)*Z))**2)[:8] if not v[1] else []}for k,v in good.items());print(row,flush=True)
R={'scope':'road-facing projected world facade sample at 0.4m spacing and 3m x 3m cells; nearest actual source triangle abs(normalY)<=.40, y>=1.2, minimum 4 hits per zone. A source sign envelope counts if within .65m and same source district; occupancy is zone-level and projected envelope, not physical sign area or all 360-degree facades.','sampleSpacingM':D,'zoneSideM':Z,'districts':out,'eligibleZones':sum(r['eligibleZones']for r in out),'occupiedZones':sum(r['occupiedZones']for r in out),'eligibleProjectedM2':sum(r['eligibleProjectedM2']for r in out),'signEnvelopeProjectedM2':sum(r['signEnvelopeProjectedM2']for r in out),'roadVisibleEnvelopeSigns':sum(r['roadVisibleEnvelopeSigns']for r in out)}
R['zoneCoverage']=R['occupiedZones']/R['eligibleZones'];R['envelopeProjectedCoverage']=R['signEnvelopeProjectedM2']/R['eligibleProjectedM2'];Path('facade-coverage-private.json').write_text(json.dumps({'summary':R,'zones':eligible},indent=2));Path('facade-coverage.json').write_text(json.dumps(R,indent=2));print('TOTAL',R,flush=True)
