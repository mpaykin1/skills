from PIL import Image,ImageDraw
from pathlib import Path

def pair(src,dst,labels):
 ims=[Image.open(f).convert('RGB') for f in src];w,h=ims[0].size;assert all(i.size==(w,h) for i in ims);out=Image.new('RGB',(2*w,h+30),(18,18,20));d=ImageDraw.Draw(out)
 for j,im in enumerate(ims):out.paste(im,(j*w,30));d.text((j*w+8,8),labels[j],fill='white')
 out.save(dst,quality=94)
for n in ['chapel','ruined-abbey']:
 pair([f'R-landscape-old-{n}-macro.png',f'R-landscape-packed-{n}-macro.png'],f'R-web-{n}-comparison.jpg',['0.1.15 previous roof | actual WebGL','0.1.16 irregular slate | actual WebGL'])
pair(['R-native-macro-old-OIDN.png','R-native-macro-new-OIDN.png'],'R-native-material-comparison.jpg',['0.1.15 original roof | matched native camera/lamp','0.1.16 weathered slate | matched native camera/lamp'])
pair(['R-clay-old-OIDN.png','R-clay-new-OIDN.png'],'R-native-clay-comparison.jpg',['0.1.15 original | actual neutral geometry diagnostic','0.1.16 edge chips | actual neutral geometry diagnostic'])
