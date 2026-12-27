import json,sys,subprocess,tempfile
from pathlib import Path
from PIL import Image
import numpy as np
def pack_folder(folder):
 f=Path(folder);r=json.load(open(f/'receipt.json'));result=[]
 for i,e in enumerate(r['entries']):
  src=Image.open(f/f'{i}.png').convert('RGBA');res=e['res'];boxes=[];layers=[]
  for j in range(e['count']):
   im=src.crop(((j%6)*res,(j//6)*res,(j%6+1)*res,(j//6+1)*res));layers.append(im);bb=im.getchannel('A').getbbox()
   if bb: boxes.append({'id':j,'l':bb[0],'t':bb[1],'r':bb[2],'b':bb[3],'w':bb[2]-bb[0]+2,'h':bb[3]-bb[1]+2})
  with tempfile.NamedTemporaryFile(mode='w',suffix='.json') as tf:
   json.dump(boxes,tf);tf.flush();p=json.loads(subprocess.check_output(['node','pack.mjs',tf.name]))
  dst=Image.new('RGBA',(p['stats']['w'],p['stats']['h']));out=Image.new('RGBA',src.size)
  for b in p['boxes']:dst.paste(layers[b['id']].crop((b['l'],b['t'],b['r'],b['b'])),(b['x']+1,b['y']+1))
  meta=json.dumps({'boxes':p['boxes'],'w':dst.width,'h':dst.height},separators=(',',':'))
  d=f/f'{i}-trim.webp';dst.save(d,lossless=True,method=6,exact=True)
  decoded=Image.open(d).convert('RGBA')
  for b in p['boxes']:
   j=b['id'];out.paste(decoded.crop((b['x']+1,b['y']+1,b['x']+b['w']-1,b['y']+b['h']-1)),((j%6)*res+b['l'],(j//6)*res+b['t']))
  a=np.array(src);c=np.array(out);mask=a[:,:,3]>0
  assert np.array_equal(a[:,:,3],c[:,:,3]) and np.array_equal(a[mask],c[mask]),'visible RGBA mismatch'
  result.append(dict(i=i,areaBefore=src.width*src.height,areaAfter=dst.width*dst.height,rawPackBytes=d.stat().st_size,metadataBytes=len(meta.encode()),fullLosslessWebp=(f/f'{i}-lossless.webp').stat().st_size,visibleExact=True))
 json.dump(result,open(f/'trim.json','w'),indent=2)
 print(folder,{k:sum(x[k] for x in result) for k in ('areaBefore','areaAfter','rawPackBytes','metadataBytes','fullLosslessWebp')})
if __name__=='__main__':
 for f in sys.argv[1:]:pack_folder(f)
