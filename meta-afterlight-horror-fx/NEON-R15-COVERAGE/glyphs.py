from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from svgpathtools import parse_path,Line
from pathlib import Path
import json,random,math,hashlib
P=Path(__file__).resolve().parent;old=[];rows=json.load(open(P/'new-anchors.json'));assert len(rows)>0
files=['/usr/share/fonts/truetype/artifacts/barlow-condensed/BarlowCondensed_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/bebas-neue/BebasNeue_400Regular.ttf', '/usr/share/fonts/truetype/artifacts/bodoni-moda/BodoniModa_700Bold_Italic.ttf', '/usr/share/fonts/truetype/artifacts/caveat/Caveat_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/cormorant-garamond/CormorantGaramond_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/dm-mono/DMMono_400Regular.ttf', '/usr/share/fonts/truetype/artifacts/eczar/Eczar_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/fraunces/Fraunces_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/ibm-plex-sans/IBMPlexSans_700Bold_Italic.ttf', '/usr/share/fonts/truetype/artifacts/oswald/Oswald_400Regular.ttf', '/usr/share/fonts/truetype/artifacts/playfair-display/PlayfairDisplay_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/space-grotesk/SpaceGrotesk_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/jost/Jost_700Bold_Italic.ttf', '/usr/share/fonts/truetype/artifacts/montserrat/Montserrat_400Regular.ttf', '/usr/share/fonts/truetype/artifacts/raleway/Raleway_700Bold.ttf', '/usr/share/fonts/truetype/artifacts/poppins/Poppins_700Bold.ttf']
fonts=[TTFont(f) for f in files];colors=[[1,.16,.065],[.13,1,.9],[1,.08,.56],[1,.60,.08],[.58,.43,1],[.12,.54,1],[.38,1,.18],[1,.85,.52],[.98,.34,.55],[.1,.85,.54],[.65,.85,1],[.9,.47,.1],[.9,.12,.12],[.8,.8,1],[.45,1,.70],[.97,.92,.76]]
cache={}
def glyph(font_i,ch):
 key=(font_i,ch)
 if key in cache:return cache[key]
 f=fonts[font_i];gs=f.getGlyphSet();n=f.getBestCmap().get(ord(ch))
 if not n:return []
 pen=SVGPathPen(gs);bp=BoundsPen(gs);gs[n].draw(pen);gs[n].draw(bp);x0,y0,x1,y1=bp.bounds
 p=parse_path(pen.getCommands());h=max(1,y1-y0);w=max(1,x1-x0)
 # normalize vertical scale but maintain varied source aspect while fitting sign cell
 xs=min(.92/h,.86/w);ys=.96/h
 cache[key]=[(a,x0,y0,xs,ys,w*xs) for a in p.continuous_subpaths()];return cache[key]
def sample(p,a,b):
 p=p.cropped(a,b) if a!=0 or b!=1 else p
 out=[]
 for seg in p:
  n=1 if isinstance(seg,Line) else 3
  for i in range(n):q=seg.point(i/n);out.append([q.real,q.imag])
 q=p[-1].point(1);out.append([q.real,q.imag]);return out
rng=random.Random(992130);out=old[:]
# original 22 designs untouched in R3; add independently varied typography families
for r in rows:
 i=r['id']
 r=dict(r);word=r['word'];vertical=r['axis']=='v';font_i=(i*7+3)%len(files);damage=(i%16 if i%16!=8 else 10);mode=(i*5+1)%9;colors_i=(i*11+3)%len(colors);paths=[];victim=rng.randrange(len(word));extra=(victim+1)%len(word)
 for k,ch in enumerate(word):
  g=glyph(font_i,ch)
  for j,(p,x0,y0,xs,ys,w) in enumerate(g):
   intervals=[(0,1,True)]
   if k==victim:
    if damage==0: intervals=[(0,.32,True),(.5,.91,True)]
    elif damage==1: intervals=[(0,1,False)]
    elif damage==2: intervals=[(0,.48,True),(.64,1,False)]
    elif damage==3: intervals=[(.30,1,True)]
    elif damage==4: intervals=[] # actual missing glyph
    elif damage==5: intervals=[(0,.25,True),(.42,.60,True),(.81,1,False)]
    elif damage==6: intervals=[(0,1,True)] # hanging letter transformation follows
    elif damage==7: intervals=[(0,.65,False),(.75,1,True)]
    elif damage==8: intervals=[(0,1,True)] # separate floor-supported fragment
    elif damage==9: intervals=[(0,.16,True),(.62,1,True)]
    elif damage==10: intervals=[(0,.53,True)] # half smashed
    elif damage==11: intervals=[(0,1,False)] # burned
    elif damage==12: intervals=[(0,.70,True),(.79,1,True)]
    elif damage==13: intervals=[(.08,.4,True),(.5,.8,False)]
    elif damage==14: intervals=[(0,.3,False),(.45,1,True)]
    elif damage==15: intervals=[(0,1,True)] # displaced split section
   if damage in [5,11,14] and k==extra and j==0:intervals=[(0,.72,True),(.84,1,False)]
   for a,b,on in intervals:
    pts=sample(p,a,b);xx=(k-(len(word)-1)/2)*1.05 if not vertical else 0;yy=((len(word)-1)/2-k)*1.19 if vertical else 0
    q=[]
    for x,y in pts:
     x=(x-x0)*xs-w/2;y=(y-y0)*ys-.48
     if k==victim and damage in [6,15]:
      th=-.58 if damage==6 else .26;x,y=x*math.cos(th)-y*math.sin(th),x*math.sin(th)+y*math.cos(th)-.26
     q.append([round(x+xx,4),round(y+yy,4)])
    paths.append({'p':q,'on':on,'glyph':k,'part':j,'fall':bool(damage==8 and k==victim),'dangle':bool(damage==6 and k==victim)})
 r.update({'id':i,'mode':mode,'damage':damage,'font':Path(files[font_i]).stem,'color':colors[colors_i],'paths':paths,'count':len(word),'vertical':vertical,'style':(i*13)%7,'panel':(i*17)%11,'palette':colors_i});out.append(r)
assert len(out)==len(rows)
(P/'new-glyphs.json').write_text(json.dumps(out,separators=(',',':')))
font_manifest=[{'name':Path(f).stem,'sha256':hashlib.sha256(Path(f).read_bytes()).hexdigest(),'license':'SIL OFL 1.1','licenseSHA':hashlib.sha256(Path(f).with_name('OFL.txt').read_bytes()).hexdigest()} for f in files]
(P/'font-manifest.json').write_text(json.dumps({'fonts':font_manifest,'actual_signs':len(out),'additional_signs':len(out)-len(old),'font_families_used':sorted({r.get('font','original hand-lettered') for r in out}),'damage_recipes_used':sorted({r.get('damage',r['mode']) for r in out}),'parameter_combinations':len(files)*16*len(colors)*2*7*11,'note':'Count is candidate parameter space, not actual verified visual uniqueness; each placement source raycast.'},indent=2))
Path('font-licenses').mkdir(exist_ok=True)
for f in files:
 p=Path(f);(Path('font-licenses')/(p.parent.name+'-OFL.txt')).write_bytes(p.with_name('OFL.txt').read_bytes())
print('signs',len(out),'paths',sum(len(x['paths']) for x in out),'point segments',sum(len(p['p'])-1 for x in out for p in x['paths']))
