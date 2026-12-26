from PIL import Image,ImageDraw

def pair(src,dst,labels):
 ims=[Image.open(f).convert('RGB') for f in src];w,h=ims[0].size;assert all(i.size==(w,h) for i in ims);out=Image.new('RGB',(2*w,h+30),(18,18,20));d=ImageDraw.Draw(out)
 for j,im in enumerate(ims):out.paste(im,(j*w,30));d.text((j*w+8,8),labels[j],fill='white')
 out.save(dst,quality=94)
for n in ['chapel','ruined-abbey']:
 for m,l in [('macro','door'),('side','beam')]:pair([f'T-landscape-old-{n}-{m}.png',f'T-landscape-packed-{n}-{m}.png'],f'T-web-{n}-{l}-comparison.jpg',['0.1.17 previous timber | actual WebGL','0.1.18 directional aged wood | actual WebGL'])
for k in ['door','beam']:
 pair([f'T-native-{k}-old-OIDN.png',f'T-native-{k}-new-OIDN.png'],f'T-native-{k}-comparison.jpg',['0.1.17 previous timber | matched native camera/lamp','0.1.18 directional aged wood | matched native camera/lamp'])
pair(['T-split-old-OIDN.png','T-split-new-OIDN.png'],'T-native-split-comparison.jpg',['0.1.17 actual extracted beam | neutral geometry','0.1.18 actual extracted split beam | neutral geometry'])
