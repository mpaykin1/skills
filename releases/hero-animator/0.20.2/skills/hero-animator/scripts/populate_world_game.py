"""Final legacy-game release stage: no cutout panoramas; populated, collidable authored world."""
import argparse,base64,hashlib,io,json,re
from pathlib import Path
from PIL import Image

FORBIDDEN=['storm_clouds','burning_horizon','smoke_column','ash_hills','city_flames','distant_ruins','burnt_citadel','dead_forest','broken_aqueduct','ground_fog','old_oak','foreground_rocks','molten_cracks','embers']

def validate_assets(pack):
 if pack.get('kind')!='rich-world-assets':raise ValueError('Actual rich world images required')
 for kind in ['arch','tower','wall']:
  b=pack['buildings'][kind]
  if set(b['views'])!={'front','left','right','rear','roof'}:raise ValueError('Five separate PNG views required: '+kind)
  if len(b.get('frontProfile',[]))<16:raise ValueError('Source-derived silhouette required')
  if len(set(b['views'].values()))!=5:raise ValueError('No flipped/duplicate view placeholders')
 hashes=[]
 for key,a in pack['assets'].items():
  data=base64.b64decode(a['url'].split(',',1)[1],validate=True)
  if hashlib.sha256(data).hexdigest()!=a['sha256']:raise ValueError('Asset hash changed '+key)
  with Image.open(io.BytesIO(data)) as im:
   if im.mode!='RGBA' or im.size!=(a['width'],a['height']) or im.getchannel('A').getextrema()[0]!=0:raise ValueError('RGBA mismatch '+key)
   b=im.getchannel('A').point(lambda v:255 if v>=32 else 0).getbbox()
   if not b or min(b[0],b[1],im.width-b[2],im.height-b[3])<3:raise ValueError('Clipped silhouette '+key)
  if a['role']=='effect-frame':hashes.append(a['sha256'])
 if len(set(hashes))!=8:raise ValueError('Eight independently painted fire poses required')
 return True

def populate(src,pack,base):
 validate_assets(pack)
 protected={name:re.search(r'window\.'+name+r'=(.*?);</script>',src,re.S)[1] for name in ['ASSETS','HERO_PACK','HERO_PROP_PACK']}
 if 'window.HERO_RICH_PACK=' in src:raise ValueError('Already populated; do not stack renderers')
 def once(old,new):
  nonlocal src
  if src.count(old)!=1:raise ValueError('Unsupported source marker: '+old[:95])
  src=src.replace(old,new,1)
 modules='\n'.join((base/('runtime/'+n)).read_text(encoding='utf8') for n in ['rich-world.js','rich-meshes.js'])
 once('<script>window.HERO_PROP_PACK=', '<script>'+modules+'</script><script>window.HERO_RICH_PACK='+json.dumps(pack,separators=(',',':'))+';</script><script>window.HERO_PROP_PACK=')
 once('for(let [n,a] of Object.entries(A))loadTex(n,a);',"for(const [id,p] of Object.entries(HERO_RICH_PACK.assets))A[id]={url:p.url,w:p.width,h:p.height,aw:p.width,ah:p.height,frames:1,alpha:1,speed:0};\n"+FX_TEXTURES+"\nfor(let [n,a] of Object.entries(A))loadTex(n,a);")
 once('const world=HeroInfiniteWorld.create();','const world=HeroInfiniteWorld.create();const richWorld=HeroRichWorld.create({architecture:HERO_RICH_PACK.buildings});const richMeshes=HeroRichMeshes.create(HERO_RICH_PACK,buffer);const drawAudit={legacy:0,names:new Set()};')
 once('function blocked(){return false;}', 'function blocked(x,z,y=0){return richWorld.blocked(x,z,y);}')
 once('HeroAdventure.create({blocked,onSound:', 'HeroAdventure.create({blocked,props:richWorld,onSound:')
 # New game logic preserves the exact same hero art and keyboard module.
 start=src.index('<script>/* Hero Animator: deterministic input-driven adventure state.')+len('<script>');end=src.index('</script>',start)
 src=src[:start]+(base/'runtime/ash-adventure.js').read_text(encoding='utf8')+src[end:]
 once('const oldX=player.x,oldZ=player.z;game.update(dt,input,mouseYaw);player=game.player;input.endFrame();', "richWorld.sync(world);const oldX=player.x,oldZ=player.z;game.update(dt,input,mouseYaw);player=game.player;richWorld.update(dt,game);if(input.pressed('interact'))richWorld.interact(game);input.endFrame();")
 once('function draw(mesh,n,M,options={}){', "function draw(mesh,n,M,options={}){if("+json.dumps(FORBIDDEN)+".includes(n)){drawAudit.legacy++;throw Error('Forbidden cropped panorama layer '+n);}drawAudit.names.add(n);")
 # Removing only one panorama left other cropped rectangles in 0.19.0: remove their ENTIRE draw path.
 start=src.index('for(let [name,x,y,z,w,h,yaw,fog,shift,glow] of drawList)',src.index('const layers=[];'));end=src.index('visibleWorldProps=[];',start)
 src=src[:start]+'// No legacy cropped landscape cards are rendered. Fullscreen original backdrop only.\n'+src[end:]
 once('// Ground shadow: a surface-following decal, independent of hero jump elevation.',GEOMETRY+'\n// Ground shadow: a surface-following decal, independent of hero jump elevation.')
 once('for(const item of layers)paint(...item);',SPRITES+'\nlayers.sort((a,b)=>depth(b)-depth(a));for(const item of layers)paint(...item);\n'+PARTICLES)
 once('completeProps:true,propIds:', 'completeProps:true,richWorld:richWorld.snapshot(),architecture:Object.fromEntries(Object.entries(HERO_RICH_PACK.buildings).map(([k,v])=>[k,{views:Object.keys(v.views),geometry:v.geometry}])),drawAudit:{legacy:drawAudit.legacy,names:[...drawAudit.names]},propIds:')
 for name,data in protected.items():
  if re.search(r'window\.'+name+r'=(.*?);</script>',src,re.S)[1]!=data:raise ValueError('Existing embedded artwork changed: '+name)
 return src

FX_TEXTURES=r'''
function radialEffect(rgb){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,31);g.addColorStop(0,'rgba('+rgb+',1)');g.addColorStop(.45,'rgba('+rgb+',.45)');g.addColorStop(1,'rgba('+rgb+',0)');x.fillStyle=g;x.fillRect(0,0,64,64);return {url:c.toDataURL(),w:64,h:64,aw:64,ah:64,frames:1,alpha:1,speed:0};}
A.fx_smoke=radialEffect('65,54,47');A.fx_ember=radialEffect('255,161,65');
'''
GEOMETRY=r'''
// Authored PNG multiviews on actual extruded/hollow geometry, before the sprite pass.
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);
for(const o of richWorld.objects){const distance=Math.hypot(o.x-player.x,o.z-player.z);if(distance>68)continue;const fade=Math.min(1,(68-distance)/10),gy=terrainY(o.x,o.z)-.22;
 if(['arch','tower','wall','pillar'].includes(o.type)){
  for(const part of richMeshes.make(o.type))draw(part.mesh,part.texture,model(o.x,gy,o.z,1,1,1,o.yaw),{fog:.8,shade:.45,cutout:.13,opacity:fade,localLight:true});
 }
 if(o.type==='crack'||o.type==='fire')draw(richMeshes.floor,'rich_crack',model(o.x,gy+.045,o.z,o.size[0],1,o.size[2],o.yaw),{opacity:fade,fog:.25,glow:.12+.05*Math.sin(game.time*3+o.x),localLight:true});
}
'''
SPRITES=r'''
for(const o of richWorld.objects){const d=Math.hypot(o.x-player.x,o.z-player.z);if(d>=68)continue;const fade=Math.min(1,(68-d)/10),gy=terrainY(o.x,o.z)-.22;
 if(['rocks','stump','log'].includes(o.type)){
  const id='rich_'+o.type,a=HERO_RICH_PACK.assets[id],h=o.size[1],w=o.size[0],yaw=Math.atan2(cam.x-o.x,cam.z-o.z);
  layers.push([id,o.x,gy+o.y-h*(1-a.pivot[1]/a.height),o.z,w,h,0,fade,.6,0,yaw]);
 }
 if(o.type==='tower'&&!o.rewardUsed)layers.push(['portal',o.x,gy+.2,o.z,.65,.8,Math.floor(frameTime*7)%9,.85,.1,.4,Math.atan2(cam.x-o.x,cam.z-o.z)]);
 if(o.type==='fire')for(let j=0;j<2;j++){
  const frame=(Math.floor(frameTime*8+o.x*1.3+j*3)%8+8)%8,id=HERO_RICH_PACK.fireFrames[frame],a=HERO_RICH_PACK.assets[id],h=1.6+j*.35;
  layers.push([id,o.x+(j-.5)*.9,gy-h*(1-a.pivot[1]/a.height),o.z+(j-.5)*.3,1.75,h,0,fade,.25,.25,Math.atan2(cam.x-o.x,cam.z-o.z)]);
 }
}
'''
PARTICLES=r'''
// Batched, world-space smoke/ash/embers, radial alpha with zero edge pixels; no rectangular cards.
const smoke=[],sparks=[];
function particle(list,x,y,z,size){const yaw=Math.atan2(cam.x-x,cam.z-z),right=[Math.cos(yaw),0,-Math.sin(yaw)],verts=[];for(const [u,v]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const dx=(u-.5)*size;verts.push(x-renderOrigin[0]+right[0]*dx,y+(v-.5)*size,z-renderOrigin[1]+right[2]*dx,u,v,0,0,1);}list.push(...verts);}
for(const o of richWorld.objects)if(o.type==='fire'&&Math.hypot(o.x-player.x,o.z-player.z)<48){for(let i=0;i<4;i++){const phase=((frameTime*.18+i*.27+o.x*.031)%1+1)%1;particle(smoke,o.x+Math.sin(phase*4+i)*phase,terrainY(o.x,o.z)+.5+phase*5,o.z,.2+Math.sin(phase*Math.PI)*2.0);}for(let i=0;i<5;i++){const phase=((frameTime*.6+i*.23+o.z*.07)%1+1)%1;particle(sparks,o.x+Math.sin(i*4+phase*3)*phase,terrainY(o.x,o.z)+phase*3.2,o.z+Math.cos(i)*phase,.06*Math.sin(phase*Math.PI));}}
for(let i=0;i<24;i++){const phase=(frameTime*.08+i*.137)%1;particle(smoke,player.x+Math.sin(i*17.2)*18,1+phase*5,player.z-4+Math.cos(i*13)*18,.035+.045*Math.sin(phase*Math.PI));}
gl.enable(gl.BLEND);gl.depthMask(false);
for(const [name,data,opacity,glow]of[['fx_smoke',smoke,.19,0],['fx_ember',sparks,.8,1]]){if(!V[name])V[name]={buf:gl.createBuffer(),count:0};gl.bindBuffer(gl.ARRAY_BUFFER,V[name].buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);V[name].count=data.length/8;draw(V[name],name,model(renderOrigin[0],0,renderOrigin[1],1,1,1),{opacity,glow,fog:.6,localLight:false});}
'''

def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=Path);p.add_argument('output',type=Path);p.add_argument('--assets',type=Path);a=p.parse_args();base=Path(__file__).resolve().parent.parent
 if a.input.resolve()==a.output.resolve():p.error('Preserve previous game')
 pack=json.loads((a.assets or base/'assets/rich-world-assets.json').read_text(encoding='utf8'));src=populate(a.input.read_text(encoding='utf8'),pack,base);a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(src,encoding='utf8');print(json.dumps({'output':str(a.output),'bytes':a.output.stat().st_size,'sha256':hashlib.sha256(a.output.read_bytes()).hexdigest()}))
if __name__=='__main__':main()
