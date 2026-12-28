"""Test actual cropped shapes against documented author-photo anchor points. One hero photo does not supply all-sided geometry; macro and top are separate real native inspections. Crops not scene-level similarity, no threshold granted on appearance."""
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path as P
import numpy as np, json, argparse
r=P(__file__).resolve().parent;ref=r.parent/'drowned-city-reference-round16/private/IMG_7683(2).jpeg';base=r.parent/'drowned-city-reference-round16/compact-hero.png';old=r.parent/'a02-astra-ground-bypass/native-supported/scout-hero.png'
arg=argparse.ArgumentParser();arg.add_argument('--receipt',type=P);arg.add_argument('--out',type=P,required=True);a=arg.parse_args();cases={'photo':ref,'R16':base,'negativeG10':old}
if a.receipt:
 v=json.loads(a.receipt.read_text());cases['selected']=a.receipt.parent/v['frames']['hero']['file']
polys={'C27_fallen_block':[ [43,454],[66,418],[81,410],[93,415],[102,430],[121,438],[134,460],[140,474],[39,474] ],'C27_bank_and_shingle':[[247,453],[283,431],[340,419],[352,414],[337,475],[221,475]],'C28_focal_metal_channel':[[397,436],[430,419],[440,422],[440,427],[404,447],[396,447]],'C28_wet_border_control':[[394,456],[442,434],[443,444],[400,466]]}
def met(v):
 im=Image.open(v).convert('RGB');W,H=im.size; x=np.array(im).astype('f8');y=x@np.array([.2126,.7152,.0722])
 from scipy.ndimage import gaussian_filter
 s={};hi=y-gaussian_filter(y,1.25);mi=gaussian_filter(y,1.25)-gaussian_filter(y,5)
 for k,pts in polys.items():
  mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon([(w*W/828,h*H/481) for w,h in pts],fill=255);m=np.asarray(mask)>0;area=y[m];s[k]={'pixels':int(m.sum()),'luma10med90':np.percentile(area,[10,50,90]).round(3).tolist(),'rmsHigh':round(float(np.mean(hi[m]**2)**.5),4),'rmsMedium':round(float(np.mean(mi[m]**2)**.5),4),'rgbMean':x[m].mean(0).round(2).tolist()}
 return s
out={'rectification':'None. Record regions drawn on the unchanged 828x481 owner photo, then scale X and Y only to native hero resolution. Mesh identity/visibility can differ in the candidate. No aesthetic threshold and no implied comparison of non-hero angles.','referencePolygons':polys,'images':{n:met(v) for n,v in cases.items()}}
a.out.write_text(json.dumps(out,indent=2));print('Saved',a.out)
