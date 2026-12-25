import json,base64,gzip,hashlib,os
from pathlib import Path
from PIL import Image
D=Path('.');ATLAS=D/'exports-polished';PACK=D/'packed'
# HTML transport can be more compact than GLB; JPEG same-size textures, lossless WebP for ORM/emission.
for name in ['orm','emission']:
 im=Image.open(ATLAS/f'shared-{name}.png').convert('RGB');im.save(PACK/(name+'.webp'),lossless=True,quality=100,method=6)
# Keep 1536 resolution, 4:4:4, independent JPEG normal quality tuned solely for <5MiB and tested visually.
im=Image.open(ATLAS/'shared-normal.png').convert('RGB');im.save(PACK/'world-normal.jpg',quality=89,subsampling=0,optimize=True)
def gz(b):
 a=gzip.compress(b,compresslevel=9,mtime=0);assert gzip.decompress(a)==b;return base64.b64encode(a).decode()
def item(p,mime):
 b=Path(p).read_bytes();return {'payload':gz(b),'mime':mime,'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
maps=[item(PACK/'albedo.jpg','image/jpeg'),item(PACK/'orm.webp','image/webp'),item(PACK/'world-normal.jpg','image/jpeg'),item(PACK/'emission.webp','image/webp')]
motion=json.load(open('animation-data.json'));model=[]
for i,(name,pos) in enumerate([('mountain-17',[-19,0,0]),('rootwood-83',[0,0,-3]),('foundry-109',[19,0,1])]):
 st=json.load(open(PACK/(name+'-pack.json')));rc=json.load(open(ATLAS/(name+'-high-receipt.json')));b=(PACK/(name+'.drc')).read_bytes();assert st['dracoHash']==hashlib.sha256(b).hexdigest()
 model.append({'name':name,'position':pos,'height':rc['height_m'],'attr':st['attributes'],'payload':gz(b),'sha256':st['dracoHash'],'bytes':len(b),'animation':motion[name]})
three=Path(os.environ['THREE_FILE']);draco=Path(os.environ['DRACO_FILE']);ffp=Path(os.environ['FFLATE_FILE'])
h=(D/'animated-template.html.in').read_text();h=h.replace('/*FFLATE*/','/* fflate 0.8.2 MIT license */\n'+ffp.read_text()).replace('/*THREE*/',gz(three.read_bytes())).replace('/*DRACO*/',gz(draco.read_bytes())).replace('/*CONFIG*/{}',json.dumps({'maps':maps,'models':model},separators=(',',':')))
(D/'Titan-Forge-Licensed-Walk.html').write_text(h)
print(json.dumps({'htmlBytes':(D/'Titan-Forge-Licensed-Walk.html').stat().st_size,'maps':[{k:v for k,v in a.items() if k not in ['payload','animation']} for a in maps],'models':[{k:v for k,v in a.items() if k not in ['payload','animation']} for a in model],'threeHeader':three.read_text()[:150]},indent=2))
