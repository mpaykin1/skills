from pathlib import Path
import json,sys,hashlib,os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gauss
p=Path(os.getenv('FRAMES','native-supported'));base=Path('../drowned-city-reference-round16');sys.path.insert(0,str(base/'qa'))
from art_acceptance import source_differential,semantic_masks,photo,compare_light
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def path(q):return p/q['file']
def img(f):return np.asarray(Image.open(f).convert('RGB'),np.float64)
def pair(f,g):
 a,b=img(f),img(g); d=abs(a-b);x,y=gauss(a,(1.5,1.5,0)),gauss(b,(1.5,1.5,0));vx,vy,c=gauss(a*a,(1.5,1.5,0))-x*x,gauss(b*b,(1.5,1.5,0))-y*y,gauss(a*b,(1.5,1.5,0))-x*y
 return {'ssim':float(np.mean((2*x*y+6.5025)*(2*c+58.5225)/((x*x+y*y+6.5025)*(vx+vy+58.5225)))),'mae':float(d.mean()),'changed3':int((d.max(axis=2)>=3).sum())}
def stats(f,rect):
 a=img(f);h,w=a.shape[:2];x,y,X,Y=rect;a=a[round(h*y):round(h*Y),round(w*x):round(w*X)]/255;l=a@np.array([.2126,.7152,.0722]);return {'medianY':float(np.median(l)),'rmsDetail':float(np.sqrt(np.mean((l-gauss(l,1.5))**2))),'contrast90_10':float(np.quantile(l,.90)-np.quantile(l,.10))}
j={n:json.loads((p/('receipt-'+n+'.json')).read_text()) for n in ['compact','hq','portrait']};c,hq,port=j.values();c0=c['frames'];f=json.loads((base/'frozen-art-contract-r16.json').read_text());s=[];ev=lambda q:{'path':str(path(q)),'sha256':q.get('storedSHA256',q['sha256'])}
for v in f['source_pairs']+f['optics_pairs']+[f['wet_bounce_pair']]:
 n=v['source_id'];d=source_differential('.',v|{'fixed_camera_time_exposure':True,'on':ev(c0['hero']),'off':ev(c0[n+'-off'])});s.append(d|{'exactReon':c0['hero']['sha256']==c0[n+'-reon']['sha256']})
ss={n:pair(path(c0[n]),path(hq['frames'][n])) for n in c0 if n in hq['frames'] and n not in ['off','reon']}
refs=base/'private/IMG_7683(2).jpeg';assert sha(refs)=='b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239'
areas={'foreground saturated bank':[.01,.86,.38,.995],'left shore':[.30,.82,.455,.995],'ballast between rails':[.455,.86,.54,.985],'midground shoulders':[.32,.66,.49,.78]};art={k:{'template':stats(refs,r),'before':stats(path(c0['off']),r),'after':stats(path(c0['hero']),r)}for k,r in areas.items()};sb=semantic_masks(str(refs),str(path(c0['off'])),f['semantic_regions']);sa=semantic_masks(str(refs),str(path(c0['hero'])),f['semantic_regions'])
body=c['body'];checks={n:q['pairs']['ground'] for n,q in j.items()};cpu=json.loads(Path(os.getenv('CPU_PROOF','supported-cpu-proof.json')).read_text());res={'donor':cpu['baseHash'],'native':{n:{'sha':q['srcSha'],'errors':q['errors'],'http':q['external'],'touch':{k:{'selected':v.get('selected'),'sameReturn':v.get('returnExact'),'sameFramebuffer':v.get('returnPixelsExact'),'sides':len(v.get('sides',[]))}for k,v in q['touch'].items()}}for n,q in j.items()},'ab':checks,'atlas':body['ground']['atlas'],'hqComp':ss,'minSSIM':min(q['ssim']for q in ss.values()),'eightMasks':s,'globalLight':compare_light(photo(str(refs)),photo(str(path(c0['hero']))),f['frozen_light_tolerances']),'regionFlagsBefore':sb[1],'regionFlagsAfter':sa[1],'nativeRoute':body['route'],'referenceContextNotParity':art,'physicaliPhone':'not tested','ownerApproval':False}
(p/'native-metric.json').write_text(json.dumps(res,indent=2));print(json.dumps({k:res[k]for k in ('ab','minSSIM','nativeRoute','regionFlagsBefore','regionFlagsAfter')},indent=2));print('8 masks',[(q.get('source_id'),q.get('flags'),q['exactReon']) for q in s])
