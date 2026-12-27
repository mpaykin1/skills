import numpy as np, json
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
def ssim(a,b):
 a=a.astype(np.float64);b=b.astype(np.float64)
 f=lambda x:gaussian_filter(x,sigma=(1.5,1.5,0),truncate=3.5)
 mu=f(a);nu=f(b);va=f(a*a)-mu*mu;vb=f(b*b)-nu*nu;cov=f(a*b)-mu*nu;c1=6.5025;c2=58.5225
 return float(np.mean(((2*mu*nu+c1)*(2*cov+c2))/((mu*mu+nu*nu+c1)*(va+vb+c2))))
out=[];names=['Ironback','Needlewing','Crownback','Reedclaw']
for n in names:
 for i in range(1,7):
  a=np.asarray(Image.open(f'qa/morph-frames/{n}-source-{i}.png').convert('RGB'));b=np.asarray(Image.open(f'qa/morph-frames/{n}-candidate-{i}.png').convert('RGB'))
  mask=(np.max(np.abs(a.astype('int16')-a[0,0]),axis=2)>5)|(np.max(np.abs(b.astype('int16')-b[0,0]),axis=2)>5)
  ys,xs=np.where(mask);crop=(slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1))
  d=np.abs(a.astype('int16')-b.astype('int16'))
  out.append({'name':n,'frame':i,'SSIM':ssim(a[crop],b[crop]),'MAE':float(d[mask].mean()),'changedPixels':int(np.any(d,axis=2).sum()),'maxDelta':int(d.max())})
print('pairs',len(out),'min SSIM',min(x['SSIM'] for x in out),'MAE max',max(x['MAE'] for x in out),'maxD',max(x['maxDelta'] for x in out))
json.dump(out,open('qa/morph-pixels.json','w'),indent=2)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',23)
im=Image.new('RGB',(1024,1100),(20,26,31));draw=ImageDraw.Draw(im)
for k,n in enumerate(names):
 x=(k%2)*512;y=(k//2)*550;img=Image.open(f'qa/morph-frames/{n}-candidate-2.png').convert('RGB');im.paste(img,(x,y+38));draw.text((x+16,y+7),n+'  |  Optimized',font=font,fill='#dce8ee')
im.save('qa/META-Monsters-Optimized-Morph-W7.jpg',quality=95)
im=Image.new('RGB',(1024,552),(20,26,31));draw=ImageDraw.Draw(im)
for i,k in enumerate(['source','candidate']):
 im.paste(Image.open(f'qa/morph-frames/Ironback-{k}-2.png').convert('RGB'),(i*512,40));draw.text((i*512+16,8),('Original' if i==0 else 'Optimized')+'  |  Ironback',font=font,fill='#dce8ee')
im.save('qa/Ironback-Comparison-Morph-W7.jpg',quality=95)
