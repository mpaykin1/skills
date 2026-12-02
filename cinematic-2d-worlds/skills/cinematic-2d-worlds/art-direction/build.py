from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np, random, base64,json
p=Path(__file__).parent;random.seed(54)
# Near utility-pillar painting: separate alpha art, hand-authored cross-section, hardware and peeling finish.
w,h=112,480
im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im)
d.polygon([(24,0),(78,0),(92,480),(7,480)],fill=(19,23,23,255));d.polygon([(24,0),(36,0),(24,480),(7,480)],fill=(8,13,15,255));d.polygon([(64,0),(78,0),(92,480),(76,480)],fill=(9,12,15,255))
for j in range(6000):
 y=random.randrange(h);x=random.randrange(29,77);v=random.randrange(14,42);d.line([(x,y),(x+random.randrange(1,4),y+random.randrange(1,8))],fill=(v,v+3,v+1,random.randrange(120,250)),width=1)
for y in [38,142,321,434]:
 d.polygon([(14,y),(82,y-2),(84,y+13),(13,y+15)],fill=(13,17,17,255));d.line([(16,y+2),(81,y)],fill=(56,60,53,255),width=2)
 for x in [20,76]:d.ellipse((x,y+4,x+5,y+9),fill=(62,62,53,255),outline=(5,8,8,255))
d.rounded_rectangle((36,171,74,236),3,fill=(21,30,28,255),outline=(8,10,11,255),width=2);d.rectangle((42,177,67,190),fill=(47,48,32,255));d.line([(43,186),(66,180)],fill=(95,72,39,255),width=1)
for i in range(4):d.line([(41,204+i*6),(67,204+i*6)],fill=(5,10,10,255),width=2)
d.line([(46,236),(46,310),(35,322),(36,480)],fill=(7,10,11,255),width=6);d.line([(47,236),(47,310),(36,322),(37,480)],fill=(34,38,32,255),width=1)
im=im.filter(ImageFilter.GaussianBlur(.55));im.save(p/'pillar.png')
# Original worn blue cloth, irregular woven stripes, water stains and frayed hems.
w,h=232,37;cloth=Image.new('RGBA',(w,h));dr=ImageDraw.Draw(cloth)
for x in range(w):
 stripe=(x//17)%2;end=30+round(2.3*np.sin(x*.2))+random.randrange(-1,3);base=(42,65,79) if stripe==0 else (111,105,83)
 for y in range(end):
  f=.76+.27*np.sin(y/h*3.14)+.1*np.sin(x*.43)+random.uniform(-.12,.12);dr.point((x,y),fill=tuple(max(0,min(255,int(c*f))) for c in base)+(255,))
 if x%17 in (0,1):dr.line((x,0,x,end),fill=(22,30,32,190))
for i in range(250):
 x=random.randrange(w);y=random.randrange(30);dr.line((x,y,x,y+random.randrange(1,5)),fill=(19,29,30,random.randrange(25,110)))
dr.line((0,1,w,1),fill=(24,29,31,255),width=3);cloth.save(p/'awning.png')
art={n:'data:image/'+('jpeg' if n.endswith('.jpg') else 'png')+';base64,'+base64.b64encode((p/n).read_bytes()).decode() for n in ['street.jpg','pillar.png','awning.png']}
html='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Noir</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#101416}canvas{display:block;width:100dvw;height:100dvh;touch-action:none}#err{position:fixed;inset:0;display:grid;place-items:center;color:#e4d9c7;font:16px system-ui}#err[hidden]{display:none}</style><canvas id="view" aria-label="Живой ночной переулок"></canvas><div id="err" hidden>Не удалось загрузить сцену</div><script>const ART='+json.dumps(art,separators=(',',':'))+';\n'+(p/'scene.js').read_text()+'</script></html>'
(p/'demo.html').write_text(html)
