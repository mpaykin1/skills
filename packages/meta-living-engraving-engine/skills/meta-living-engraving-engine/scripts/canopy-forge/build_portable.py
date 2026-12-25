import json,base64,struct,gzip,argparse
from pathlib import Path
import numpy as np
ap=argparse.ArgumentParser();ap.add_argument('--geometry',required=True);ap.add_argument('--three',required=True);ap.add_argument('--fflate',required=True);ap.add_argument('--runtime',default=str(Path(__file__).with_name('canopy-web.js')));ap.add_argument('--output',required=True);args=ap.parse_args();r=json.load(open(args.geometry)); data=[]; bytes_raw=bytes_trans=0
for g in r['groups']:
 p=np.asarray(g['p'],dtype='<f4');i=np.asarray(g['i'],dtype='<u4');assert len(p)%3==0 and len(i)%3==0 and i.max()<len(p)//3
 bits=p.reshape(-1,3).T.copy().view('<u4');delta=bits.copy();delta[:,1:]=bits[:,1:]^bits[:,:-1]
 ids=i.astype(np.int64);di=np.diff(ids,prepend=0);assert np.max(np.abs(di))<=32767
 packed=delta.tobytes()+di.astype('<i2').tobytes()
 assert np.array_equal(np.bitwise_xor.accumulate(delta,axis=1).T.copy().view('<f4').ravel(),p)
 assert np.array_equal(np.cumsum(di).astype('<u4'),i)
 bytes_raw+=len(p.tobytes())+len(i.tobytes());bytes_trans+=len(packed)
 b=gzip.compress(packed,compresslevel=9,mtime=0);data.append({'name':g['name'],'kind':g['kind'],'v':len(p)//3,'t':len(i)//3,'b':base64.b64encode(b).decode()})
vendor=Path(args.three).read_text();ff=Path(args.fflate).read_text()
html='<!doctype html><html lang="ru"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Violet Root Canopy</title><style>*{margin:0}html,body{width:100%;height:100%;background:#140a32;overflow:hidden}canvas{display:block;width:100%;height:100%;touch-action:none}</style><canvas></canvas><script>'+vendor+'\n'+ff+'\nconst DATA='+json.dumps(data,separators=(',',':'))+';\n'+Path(args.runtime).read_text()+'</script></html>'
Path(args.output).write_text(html); print(r['stats'],'raw buffer bytes',bytes_raw,'losslessly transformed bytes',bytes_trans,'HTML size',len(html.encode()))
