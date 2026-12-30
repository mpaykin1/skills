import json
from pathlib import Path
from PIL import Image
import numpy as np
p=Path(__file__).parent;q=p/'proof';n=json.loads((q/'native-progress.json').read_text());runs={x['run']:x for x in n['runs']}
a,b,c,g,m0,m1=[runs['L-'+s] for s in ['base','off','on','lint','mask-base','mask-on']]
keys=['launch','mid','near','collected','rest','jump','pause','resume','approach80','approach106','approach114','approach116']
px=lambda run,k:np.asarray(Image.open(q/f'{run}-{k}.png')).astype(np.int16)
rows=[]
for k in keys:
 assert a['captures'][k]['sha256']==b['captures'][k]['sha256'] and c['captures'][k]['sha256']==g['captures'][k]['sha256']
 old,new,ma,mb=map(lambda r:px(r['run'],k),[a,c,m0,m1])
 d=np.abs(old-new).max(2);o=ma[:,:,0]==255;v=mb[:,:,0]==255;foot=(o&(ma[:,:,1]==255))|(v&(mb[:,:,1]==255));top=o&v&(ma[:,:,1]==128)&(mb[:,:,1]==128);upper=o&v&~foot
 rows.append(dict(capture=k,upperPixels=int(upper.sum()),upperExact=int((upper&(d==0)).sum()),upperMaxRGB=int(d[upper].max()),outsideFootGe3=int(((d>=3)&~foot).sum()),outsidePillarAny=int(((d>0)&~(o|v)).sum()),actualTopExact=int((top&(d==0)).sum()),actualTopPixels=int(top.sum())))
assert all(x['outsidePillarAny']==0 and x['actualTopExact']==x['actualTopPixels'] for x in rows)
s=sum(r['upperExact'] for r in rows)/sum(r['upperPixels'] for r in rows)
assert s<.995 and sum(r['outsideFootGe3'] for r in rows)>0
r=dict(status='REJECTED_NATIVE_UPPER_MATERIAL_PRESERVATION',candidate=json.loads((p/'build.json').read_text())['candidateSHA256'],source=json.loads((p/'build.json').read_text())['sourceSHA256'],upperExactRatio=s,requiredUpperExactRatio=.995,outsideFootGe3=sum(r['outsideFootGe3'] for r in rows),requiredOutsideFootGe3=0,actualFootBandMeters=.6,nativeRows=rows,sourceOffExact=12,onLintExact=12,portraits='Stopped after complete landscape rejection; portrait masks captured but no portrait final pass claimed.',reason='Actual changed side triangulation alters shader derivative/procedural microdetail on upper source side; geometry exact but visual quality gate fails. Preserve failed candidate and private actual images. No threshold relaxation.')
(p/'rejected-r1.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
