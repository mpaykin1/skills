from PIL import Image,ImageDraw

def pair(src,dst,labels):
 ims=[Image.open(f).convert('RGB') for f in src];w,h=ims[0].size;assert all(i.size==(w,h) for i in ims);out=Image.new('RGB',(2*w,h+30),(18,18,20));d=ImageDraw.Draw(out)
 for j,im in enumerate(ims):out.paste(im,(j*w,30));d.text((j*w+8,8),labels[j],fill='white')
 out.save(dst,quality=94)
for n in ['chapel','ruined-abbey']:
 for m,l in [('macro','grille'),('side','fitting')]:pair([f'S-landscape-old-{n}-{m}.png',f'S-landscape-packed-{n}-{m}.png'],f'S-web-{n}-{l}-comparison.jpg',['0.1.16 previous metal | actual WebGL','0.1.17 iron/brass weather | actual WebGL'])
for k in ['grille','fitting']:
 pair([f'S-native-{k}-old-OIDN.png',f'S-native-{k}-new-OIDN.png'],f'S-native-{k}-comparison.jpg',['0.1.16 previous metal | matched native camera/lamp','0.1.17 iron/brass weather | matched native camera/lamp'])
pair(['S-boss-old-OIDN.png','S-boss-new-OIDN.png'],'S-native-boss-comparison.jpg',['0.1.16 original brass fitting | neutral geometry','0.1.17 inset forged boss | neutral geometry'])
