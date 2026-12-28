from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation
sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
arr=lambda f:np.asarray(Image.open(f).convert('RGB'),dtype=np.int32)
w=json.load(open('water-native-proof-r13.json'))['weather'];o=json.load(open('orbit-native-r13.json'))
def diff(a,b):
 x=arr(a);y=arr(b);q=np.max(np.abs(x-y),axis=2);return {'changedAny':int((q>0).sum()),'changed3':int((q>=3).sum()),'meanRGB':float(np.mean(np.abs(x-y))),'maxRGB':int(q.max()),'on':sha(a),'off':sha(b)}
def triangle(p,raw):
 a,b,c=np.array(raw[:9],float).reshape(3,3);p=np.array(p);v0=b-a;v1=c-a;v2=p-a;n=np.cross(v0,v1);norm=np.linalg.norm(n);den=np.dot(v0,v0)*np.dot(v1,v1)-np.dot(v0,v1)**2
 if norm<1e-12 or abs(den)<1e-13:return {'degenerate':True}
 u=(np.dot(v1,v1)*np.dot(v0,v2)-np.dot(v0,v1)*np.dot(v1,v2))/den;v=(np.dot(v0,v0)*np.dot(v1,v2)-np.dot(v0,v1)*np.dot(v0,v2))/den
 return {'planeError':abs(float(np.dot(n,v2)/norm)),'barycentric':[float(1-u-v),float(u),float(v)],'inside':bool(min(1-u-v,u,v)>=-1e-6)}
r=w['probes'][0]['probe'];anchors=[{'anchor':a['anchor'],'runoffCount':len(a['runoffContacts']),'contact':triangle(a['anchor'],a['triangle']),'topGap':float(a['anchor'][1]-a['top']),'downstreamGap':float(a['top']-a['stop'])}for a in r['anchors']]
sample=[{'contact':d['contact'],'triangleAudit':triangle(d['contact']['point'],d['triangle'])}for d in r['samples']if d.get('triangle')]
rain={'source':{k:v for k,v in r.items()if k not in ('anchors','samples')},'anchorAudits':anchors,'sampleAudits':sample,'normalPhases':[{ 'pose':x['n'],'time':x['t'],'active':x['probe']['active'],'drips':x['probe']['dripActive'],'contact':x['probe']['contactsActive'],'leakage':x['probe']['leakage']}for x in w['probes']],'negativePhases':[{ 'time':q['t'],'leakage':q['p']['leakage']}for q in w['negative']],'negativeCleared':{k:w['negativeCleared'][k]for k in ('leakage','negative')},'pairs':{n:diff('weather-'+n+'-on.png','weather-'+n+'-off.png')|w['pairs'][n]for n in w['pairs']},'orientationPairs':{k:v['weather']['pairs']for k,v in o.items()if 'weather'in v},'localSourceResidual':{}}
# Cross-source A/B interaction: weather-on minus weather-off, same source on/off; no inference from general lit scene.
on=arr('hero-on.png');weatherOff=arr('weather-hero-off.png')
for n in ('kiosk','cold-arch','cold-tram'):
 srcOff=arr('hero-'+n+'-off.png');both=arr('compact-weather-'+n+'-both-off.png')
 interaction=(on-weatherOff)-(srcOff-both);mag=np.max(np.abs(interaction),axis=2)
 rain['localSourceResidual'][n]={'changedAny':int((mag>0).sum()),'changed3':int((mag>=3).sum()),'meanRGB':float(np.mean(np.abs(interaction))),'bothOffSHA':sha('compact-weather-'+n+'-both-off.png'),'onRestored':o['compact']['weather']['localLight'][n]['exact']}
# actual GPU debug encodes R extinction 1-T, G world height above water, B range. Geometry depth restricts actual solids.
fog={'source':w['fog']['source'],'pairs':{},'rays':w['fog']['rays'],'orientationPairs':{k:v['weather']['pairs']['height-fog']for k,v in o.items()if 'weather'in v},'scope':'Above-water mesh and folded reflected virtual path only; no direct water shader fog. Diagnostics native encoded, not calibrated optical radiance.'}
for n in w['fog']['pairs']:
 f=arr('fog-'+n+'-debug.png');u=arr('fog-'+n+'-uniform-debug.png');geo=arr('fog-'+n+'-geometry-depth.png')
 # Geometry view background mode e7e7e7; actual depth shaded < e7.
 ratio=np.divide(f[:,:,2],np.maximum(1,geo[:,:,0]));mask=(np.max(geo,axis=2)-np.min(geo,axis=2)<2)&(geo[:,:,0]<220)&(geo[:,:,0]>4)&(f[:,:,2]>4)&(f[:,:,2]<250)&(ratio>.70)&(ratio<1.65)
 # No source-independent claim for transparent/window and reflected areas; metric only on opaque diagnostic subset.
 vals=f[mask]/255.;unif=u[mask]/255.
 fog['pairs'][n]=diff('fog-'+n+'-on.png','fog-'+n+'-off.png')|w['fog']['pairs'][n]|{'diagnosticSolidPixels':int(mask.sum()),'diagnosticExtinctionP10P90':[float(np.percentile(vals[:,0],10)),float(np.percentile(vals[:,0],90))]if len(vals)else None,'uniformNegativeRGBMeanDelta':float(np.mean(np.abs(vals-unif)))if len(vals)else 0,'diagnosticFrames':{'real':sha('fog-'+n+'-debug.png'),'uniform':sha('fog-'+n+'-uniform-debug.png'),'geometryDepth':sha('fog-'+n+'-geometry-depth.png')}}
# Independent source physical geometry checks and source-pair exact proof, no artistic acceptance.
rain['technicalContactPass']=len(anchors)==8 and all(x['contact'].get('inside') and x['contact']['planeError']<1e-6 and abs(x['topGap']-.002)<1e-6 and x['downstreamGap']>.35 for x in anchors) and all(x['triangleAudit'].get('inside') and x['triangleAudit']['planeError']<1e-6 for x in sample) and r['narrowAudit']['mismatches']==0 and max(x['drips']for x in rain['normalPhases'])>0 and max(x['contact']for x in rain['normalPhases'])>0 and all(x['leakage']==0 for x in rain['normalPhases']) and max(x['leakage']for x in rain['negativePhases'])>0 and rain['negativeCleared']['leakage']==0 and all(v['changed'] and v['restored'] for v in rain['pairs'].values())
rain['technicalLightPass']=all(q['onRestored'] for q in rain['localSourceResidual'].values()) and all(q['changed3']>0 for q in rain['localSourceResidual'].values()) and len(set(r['wind'][i][0]for i in range(len(r['wind']))))==3 and len(set(x['active']for x in rain['normalPhases']))>1 and len(set(round(x['speed'],3)for x in r['samples']))>3 and len(set(round(x['phase'],3)for x in r['samples']))>3
rays=w['fog']['source']['rays'];fog['technicalDensityPass']=rays['low']>rays['high']*3 and rays['tier']>rays['near']*3 and rays['underwater']==0 and all(q['changed'] and q['restored'] and q['negativeDifferent'] and q['diagnosticSolidPixels']>0 for q in fog['pairs'].values())
json.dump({'artifactSHA256':sha('Drowned-City-Surface-Forge-compact.html'),'rain':rain,'fog':fog,'scope':'Actual native R13 source tests: no art parity, no full fluid simulation or global fog transport; direct water-front leg remains HOLD.'},open('weather-fog-diagnostics-r13.json','w'),indent=2)
print('technical gates',rain['technicalContactPass'],rain['technicalLightPass'],fog['technicalDensityPass'])
