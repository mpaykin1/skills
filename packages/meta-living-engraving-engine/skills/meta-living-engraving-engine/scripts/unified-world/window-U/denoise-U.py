from PIL import Image
from pathlib import Path
import numpy as np,subprocess,json,hashlib,tempfile
P=Path('.');exe=Path('oidn/bin/oidnDenoise').resolve();receipt=[]
def pfm(path,a):
 h,w,c=a.shape
 with open(path,'wb') as f:f.write(f'PF\n{w} {h}\n-1.0\n'.encode());f.write(np.flipud(a).astype('<f4').tobytes())
def read(p):
 with open(p,'rb') as f:
  assert f.readline().strip()==b'PF';w,h=map(int,f.readline().split());scale=float(f.readline());return np.flipud(np.frombuffer(f.read(),dtype='<f4' if scale<0 else '>f4').reshape(h,w,3))
for name in ['world','chapel-new','chapel-old','ruined-abbey-new','ruined-abbey-old']:
 src=P/f'U-native-{name}-raw.png';a=np.asarray(Image.open(src).convert('RGB'),dtype=np.float32)/255.0
 with tempfile.TemporaryDirectory() as z:
  inp=Path(z)/'in.pfm';out=Path(z)/'out.pfm';pfm(inp,a)
  proc=subprocess.run([str(exe),'-d','cpu','--ldr',str(inp),'--srgb','-q','high','--threads','8','-o',str(out),'-v','1'],check=True,capture_output=True,text=True)
  b=read(out);assert np.isfinite(b).all() and b.shape==a.shape;dst=P/f'U-native-{name}-OIDN.png';Image.fromarray(np.uint8(np.clip(b,0,1)*255+.5)).save(dst)
 receipt.append({'raw':str(src),'raw_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'denoised':str(dst),'denoised_sha256':hashlib.sha256(dst.read_bytes()).hexdigest(),'device':'CPU','filter':'OIDN RT LDR sRGB high quality','cli_log':proc.stdout+proc.stderr,'mae':float(np.mean(np.abs(a-b))),'dimensions':list(a.shape)})
 print('OIDN',name,receipt[-1]['mae'],flush=True)
Path('oidn-receipt.json').write_text(json.dumps({'version':'2.3.3','frames':receipt},indent=2))
