"""Four independently padded RGB8 mip bands; signed median predictor, exact byte recovery."""
import numpy as np,hashlib,json,zlib
from PIL import Image
from pathlib import Path
P=Path(__file__).parent
atlas=np.frombuffer((P/'facade-relief.rgba').read_bytes(),np.uint8).reshape(512,128,4)
encoded=[];levels=[];records=[]
for l in range(4):
 w=128>>l;pad=2 if l==0 else 1;inside=w-2*pad;tiles=[]
 for band in range(4):
  tex=atlas[band*128+2:band*128+126,2:126,:3]
  if l:tex=np.array(Image.fromarray(tex).resize((inside,inside),Image.Resampling.BOX))
  tiles.append(np.pad(tex,((pad,pad),(pad,pad),(0,0)),mode='wrap'))
 x=np.concatenate(tiles);assert x.shape==(4*w,w,3)
 xi=x.astype(np.int16);L=np.pad(xi[:,:-1],((0,0),(1,0),(0,0)));U=np.pad(xi[:-1],((1,0),(0,0),(0,0)));UL=np.pad(xi[:-1,:-1],((1,0),(1,0),(0,0)))
 pred=np.clip(L+U-UL,np.minimum(L,U),np.maximum(L,U));delta=(xi-pred).astype(np.uint8).transpose(2,0,1).copy();dec=np.zeros((3,4*w,w),np.uint8)
 for row in range(4*w):
  for col in range(w):
   a=dec[:,row,col-1].astype(int) if col else np.zeros(3,int);b=dec[:,row-1,col].astype(int)if row else np.zeros(3,int);c=dec[:,row-1,col-1].astype(int)if row and col else np.zeros(3,int)
   dec[:,row,col]=(delta[:,row,col].astype(int)+np.clip(a+b-c,np.minimum(a,b),np.maximum(a,b)))&255
 data=x.tobytes();assert dec.transpose(1,2,0).tobytes()==data
 levels.append(data);encoded.append(delta.tobytes());records.append({'level':l,'w':w,'h':w*4,'bytes':len(data),'sha':hashlib.sha256(data).hexdigest(),'crc':zlib.crc32(data)})
(P/'atlas.predict').write_bytes(b''.join(encoded));(P/'atlas-levels.json').write_text(json.dumps(records,indent=2));print(records)
