from PIL import Image, ImageDraw, ImageFilter, ImageFont
import random, math
from pathlib import Path
P=Path(__file__).parent/'assets'; P.mkdir(exist_ok=True)
R=random.Random(2206)
W,H=400,640
font='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'
def f(n):return ImageFont.truetype(font,n)
def rect(d,b,c):d.rectangle(b,fill=c)
def line(d,xy,c,w=1):d.line(xy,fill=c,width=w)
def facade(name,base,accent,sign,kind):
 im=Image.new('RGB',(W,H),base); d=ImageDraw.Draw(im)
 # Hand-designed vertical architectural sections; surface weathering only is stochastic.
 for i in range(21000):
  x,y=R.randrange(W),R.randrange(H); z=R.randrange(-15,18); col=tuple(max(0,min(255,k+z)) for k in base); d.line((x,y,x+R.randrange(1,5),y),fill=col)
 for y in range(10,640,18):line(d,(0,y,400,y),tuple(max(0,k-8) for k in base))
 for x in [14,126,269,381]:
  rect(d,(x,0,x+11,H),(16,23,27));rect(d,(x+1,0,x+3,H),(71,68,63));
 for y in [8,143,280,418]:
  rect(d,(0,y,399,y+15),(12,16,21));rect(d,(0,y+1,399,y+3),(88,79,67));rect(d,(0,y+14,399,y+16),(4,10,14))
 # individual window casings, interior silhouettes (no frozen people)
 for j,y in enumerate([35,172,309]):
  for i,x in enumerate([37,151,290]):
   w=[75,96,73][i]; ht=84
   rect(d,(x-6,y-7,x+w+5,y+ht+6),(12,16,19));rect(d,(x-3,y-4,x+w+2,y+ht+3),(86,76,63));rect(d,(x,y,x+w,y+ht),(12,22,29))
   lit=(i+2*j+kind)%4!=0; c= [(200,121,55),(93,151,149),(147,166,112)][(i+j+kind)%3] if lit else (25,43,48)
   for yy in range(y+3,y+ht-3):
    t=(yy-y)/ht; line(d,(x+3,yy,x+w-3,yy),tuple(int(k*(1-.43*t)) for k in c))
   # curtain folds, shelves and frames
   for k in range(5):
    xx=x+4+k*8; rect(d,(xx,y+4,xx+3,y+ht-3),tuple(int(v*.76) for v in c))
   rect(d,(x+w-25,y+ht-31,x+w-7,y+ht-6),(28,38,40));rect(d,(x+2,y+ht-11,x+w-2,y+ht-6),(32,36,33));
   for xx in [x+w//2,x+w//2+2]:rect(d,(xx,y,xx+1,y+ht),(12,23,28))
   rect(d,(x,y+41,x+w,y+44),(15,24,27));rect(d,(x-7,y+ht+3,x+w+6,y+ht+8),(104,88,68));
  # balconies, plant pots, drain rails
  if j!=1 or kind==1:
   rect(d,(19,y+88,382,y+96),(14,19,22));rect(d,(19,y+87,382,y+89),(93,93,78));
   for xx in range(22,382,11):rect(d,(xx,y+70,xx+2,y+89),(47,54,54))
   line(d,(19,y+70,382,y+70),(93,101,88),2)
  # AC units, side-mounted ductwork
  for xx in [121,264]:
   rect(d,(xx,y+18,xx+27,y+49),(15,20,24));rect(d,(xx+2,y+20,xx+25,y+46),(70,76,72));
   for k in range(5):line(d,(xx+5,y+23+k*4,xx+22,y+23+k*4),(23,32,35),2)
 # street-level frame and glass storefront
 rect(d,(12,433,388,637),(13,21,26));rect(d,(23,450,377,626),(62,59,51));rect(d,(29,456,371,620),(10,23,27));
 for xx in [32,117,205,286]:
  rect(d,(xx,510,xx+75,616),(25,51,53));
  for yy in range(513,615):
   t=(yy-513)/104; line(d,(xx+2,yy,xx+73,yy),tuple(int(k*(1-.58*t)) for k in (70,111,108)))
  rect(d,(xx+5,569,xx+69,574),(32,36,33));rect(d,(xx+5,593,xx+69,598),(32,36,33));
  for k in range(7):
   bx=xx+8+k*9; hh=R.randrange(7,19);rect(d,(bx,569-hh,bx+4,568),R.choice([(140,83,48),(86,128,113),(126,127,80)]))
  line(d,(xx+6,516,xx+6,614),(107,144,138),1)
 # awning segmented canvas, fine stitching, original sign
 d.polygon([(18,481),(381,481),(370,509),(28,509)],fill=(25,39,44));
 for k in range(18):
  a=20+k*20; d.polygon([(a,482),(a+9,482),(a+8,506),(a-1,506)],fill=tuple(int(v*.48) for v in accent))
 rect(d,(20,507,379,511),(9,19,25));rect(d,(38,443,362,478),(7,18,22));rect(d,(42,447,358,474),tuple(int(v*.3) for v in accent));
 d.text((200,461),sign,font=f(23),anchor='mm',fill=accent,stroke_width=0)
 for x in [13,388]:
  line(d,(x,13,x,630),(18,26,28),8);line(d,(x-2,13,x-2,630),(86,81,67),2)
 # hand-placed trailing vegetation in asymmetric planters
 for bx,by in [(51,127),(230,264),(339,400)]:
  rect(d,(bx-17,by,bx+22,by+9),(58,40,28));
  for k in range(45):
   a=R.random()*math.pi*2;rr=R.random()*35;x=bx+math.cos(a)*rr;y=by-10+math.sin(a)*rr*.65
   d.ellipse((x-3,y-2,x+3,y+2),fill=R.choice([(48,79,35),(73,100,42),(27,57,37),(94,107,42)]))
 # overhead cabling, visible ground grime
 for a in [(0,30,120,46,250,26,399,39),(0,292,133,306,261,294,399,309)]:line(d,a,(11,18,22),3)
 im.save(P/(name+'.png'),optimize=True)
facade('tea-terrace',(48,50,43),(248,167,80),'EMBER TEA',0)
facade('relay-house',(38,49,55),(91,232,212),'RELAY / 09',1)
facade('night-market',(54,42,44),(242,89,82),'NIGHT MARKET',2)
# texture for wet road: uneven tiles, potholes and aggregates
im=Image.new('RGB',(512,256),(27,35,38));d=ImageDraw.Draw(im)
for i in range(25000):
 x,y=R.randrange(512),R.randrange(256); k=R.randrange(15,53); d.line((x,y,x+R.randrange(1,7),y),fill=(k,int(k*1.09),int(k*1.14)))
for y in range(0,256,24):
 line(d,(0,y,512,y),(10,19,23),2);line(d,(0,y+2,512,y+2),(45,54,55))
 for x in range(-48+(y//24%2)*30,512,60):line(d,(x,y,x+R.randrange(-3,4),y+24),(12,19,24),2)
im.save(P/'wet-paving.png',optimize=True)
