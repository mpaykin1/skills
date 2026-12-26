import json,gzip,base64,hashlib,os
from pathlib import Path
from PIL import Image
D=Path('.');pack=D/'exact-shared';cache=D/'viewer-maps';cache.mkdir(exist_ok=True)
def enc(b):return base64.b64encode(gzip.compress(b,compresslevel=9,mtime=0)).decode()
def payload(p,typ):b=Path(p).read_bytes();return {'payload':enc(b),'mime':typ,'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
for n,q in [('albedo',95),('normal',94)]:
 im=Image.open(pack/('shared-'+n+'.png')).convert('RGB');im.save(cache/(n+'.jpg'),quality=q,subsampling=0,optimize=True)
im=Image.open(pack/'shared-orm.png').convert('RGB');im.save(cache/'orm.webp',lossless=True,quality=100,method=4)
maps_exact=[payload(pack/('shared-'+n+'.png'),'image/png') for n in ['albedo','orm','normal']]
maps_mobile=[payload(cache/'albedo.jpg','image/jpeg'),payload(cache/'orm.webp','image/webp'),payload(cache/'normal.jpg','image/jpeg')]
names=['vesper-19','briar-83','foundry-109','vesper-26','briar-102','foundry-144'];pos=[[-2.45,0,.60],[-.55,0,.60],[1.44,0,.60],[-1.50,0,-.78],[.45,0,-.78],[2.43,0,-.78]]
three=Path(os.environ['THREE_FILE']);dec=Path('deps/node_modules/meshoptimizer/meshopt_decoder.js');ff=Path('deps/node_modules/fflate/umd/index.js')
template=Path('lantern-viewer-template.html').read_text().replace('/*FFLATE*/','/* fflate MIT */\n'+ff.read_text()).replace('/*THREE*/',enc(three.read_bytes())).replace('/*MESHOPT*/',enc(dec.read_bytes()))
models=[]
for i,n in enumerate(names):
 g=json.loads((pack/(n+'.gltf')).read_text());q=json.loads((Path('masters')/(n+'-high-receipt.json')).read_text());b=(pack/(n+'.bin')).read_bytes();models.append({'doc':g,'name':n,'payload':enc(b),'pos':pos[i],'yaw':[-.12,.0,.19,.28,-.20,.22][i],'socket':q['light_socket_m'],'height':q['height_m'],'sourceSHA':q['sha256']})
for label,maps,num in [('Exact',maps_exact,6),('Mobile',maps_mobile,6),('Mobile-3',maps_mobile,3)]:
 h=template.replace('/*CONFIG*/{}',json.dumps({'maps':maps,'models':models[:num]},separators=(',',':')));f=Path('Lantern-Forge-'+label+'.html');f.write_text(h);print(f,f.stat().st_size,hashlib.sha256(f.read_bytes()).hexdigest())
