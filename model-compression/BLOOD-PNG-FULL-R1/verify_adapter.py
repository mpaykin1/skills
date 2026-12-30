from pathlib import Path as P
from PIL import Image
from verified_decode import decode_known,sha
import json,tempfile,time,statistics
base=P(__file__).resolve().parent;root=base.parent
rows=json.loads((base/'receipt.json').read_text())['rows'];registry={r['sourceSHA']:{'size':r['size'],'rgbaSHA':r['rgbaSHA']} for r in rows}
(base/'verified-registry.json').write_text(json.dumps(registry,indent=2)+'\n')
r={'rows':[],'rejects':[]}
for row in rows:
 p=root/row['source'];expect=Image.open(p).convert('RGBA').tobytes()
 native=[];pillow=[]
 for i in range(6):
  for method in (['native','pillow'] if i%2==0 else ['pillow','native']):
   t=time.perf_counter_ns()
   if method=='native':w,h,actual=decode_known(p,base/'decoder',registry)
   else:actual=Image.open(p).convert('RGBA').tobytes()
   end=time.perf_counter_ns();assert actual==expect
   (native if method=='native' else pillow).append((end-t)/1e6)
 r['rows'].append({'source':row['source'],'rgbaSHA':sha(expect),'bytes':len(expect),'nativeFullMedianMs':statistics.median(native),'pillowFullMedianMs':statistics.median(pillow)})
with tempfile.TemporaryDirectory() as t:
 p=root/rows[0]['source'];bad=P(t)/'bad.png';bad.write_bytes(p.read_bytes()[:-1]);fake=P(t)/'fake';fake.write_text('#!/bin/sh\nprintf "512 512 1048576\\n"\nhead -c 1048576 /dev/zero > "$2"\n');fake.chmod(0o700)
 for name,src,bin,reg in [('unregistered',bad,base/'decoder',registry),('wrong_digest',p,base/'decoder',{**registry,rows[0]['sourceSHA']:{'size':rows[0]['size'],'rgbaSHA':'0'*64}}),('wrong_dimensions',p,base/'decoder',{**registry,rows[0]['sourceSHA']:{'size':[1,1],'rgbaSHA':rows[0]['rgbaSHA']}}),('fake_decoder',p,fake,registry)]:
  try:decode_known(src,bin,reg);raise AssertionError('false accept '+name)
  except (ValueError,FileNotFoundError):r['rejects'].append(name)
r['status']='SCOPED_PASS';r['endToEndSpeedupMedian']=statistics.median(x['pillowFullMedianMs']/x['nativeFullMedianMs'] for x in r['rows']);(base/'adapter-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(r['status'],len(r['rows']),r['endToEndSpeedupMedian'],r['rejects'])
