from PIL import Image,ImageDraw
def make(name,files,labels):
 ims=[Image.open(f).convert('RGB')for f in files];w,h=ims[0].size;out=Image.new('RGB',(w*len(ims),h+30),(18,15,24));d=ImageDraw.Draw(out)
 for i,(im,label)in enumerate(zip(ims,labels)):
  out.paste(im,(i*w,30));d.text((i*w+8,8),label,fill=(235,225,240))
 out.save(name,quality=95)
for o in ['landscape','portrait']:
 for n in ['stone','forest']:
  make(f'V-{o}-{n}-receiver-comparison.jpg',[f'V-receiver-{o}-{n}-{m}.png'for m in ['off','on']],['original window spill disabled','motivated window light enabled'])
for n in ['stone','forest','target-stone','target-forest']:
 make(f'V-native-{n}-comparison.jpg',[f'V-native-{n}-{m}-OIDN.png'for m in ['off','on']],['same camera, selected emission off','same camera, actual emitter on'])
