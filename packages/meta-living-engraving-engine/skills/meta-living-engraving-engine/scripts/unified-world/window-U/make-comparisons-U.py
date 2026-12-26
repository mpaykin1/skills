from PIL import Image,ImageDraw
from pathlib import Path
def make(name,files,labels):
 ims=[Image.open(f).convert('RGB')for f in files];w,h=ims[0].size;pad=30;out=Image.new('RGB',(w*len(ims),h+pad),(18,15,24));d=ImageDraw.Draw(out)
 for i,(im,label)in enumerate(zip(ims,labels)):
  out.paste(im,(i*w,pad));d.text((i*w+8,8),label,fill=(235,225,240))
 out.save(name,quality=95)
for o in ['landscape','portrait']:
 for n in ['chapel-macro','chapel-side','ruined-abbey-macro','ruined-abbey-side']:
  make(f'U-{o}-{n}-comparison.jpg',[f'U-{o}-{m}-{n}.png'for m in ['old','packed']],['0.1.18 prior','0.1.19 window layer'])
for n in ['chapel','ruined-abbey']:
 make(f'U-native-{n}-comparison.jpg',[f'U-native-{n}-{m}-OIDN.png'for m in ['old','new']],['0.1.18 same camera','0.1.19 glass / cloth / interior'])
