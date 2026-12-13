#!/usr/bin/env python3
"""Add S12 as view 21 while preserving the immutable S11 base and its modes."""
import hashlib,re,sys
from pathlib import Path
d=Path(__file__).resolve().parent
a=sys.argv[1:]
mock='--preview' in a
noatlas='--no-atlas' in a
a=[x for x in a if x not in ('--preview','--no-atlas')]
if len(a)!=2: raise SystemExit('usage: build-s12.py S11.html OUTPUT.html [--preview] [--no-atlas]')
base,out=map(Path,a)
assert base.resolve()!=out.resolve()
b=base.read_bytes()
assert hashlib.sha256(b).hexdigest()=='4d80f512b8f69aacd0114dd32f818c4af1f816e344674c9b0a68e0b8028f80de'
s=b.decode()
def ch(x,y):
 global s
 n=s.count(x)
 if n!=1: raise ValueError((n,x[:120]))
 s=s.replace(x,y)
def mod(file,name):
 f=d/file
 z=f.read_text()
 if re.search(r'^\s*import\b',z,re.M): raise ValueError(file)
 z=re.sub(r'^export\s+(?=(?:function|const|let|var|class)\b)','',z,flags=re.M)
 return 'const '+name+'=(()=>{\n'+z+'\nreturn '+name+';})();\n'
mods=''
for mf,mn in [('near-rib.mjs','buildS12NearRib'),('final-wreck.mjs','buildS12FinalWreck'),('hero-debris.mjs','buildS12HeroDebris')]:
 if mock and not (d/mf).is_file():
  # Existing original S11 models serve only as temporary framing proxies.
  f = {'near-rib.mjs':'(h)=>buildGroupB("S13",h)','final-wreck.mjs':'(h)=>buildGroupD("S06",h)','hero-debris.mjs':'(i,h)=>buildGroupC("S16",h)'}[mf]
  mods+='const '+mn+'='+f+';\n'
 else: mods+=mod(mf,mn)
if not noatlas and (d/'atlas-fleet.mjs').is_file(): mods+=mod('atlas-fleet.mjs','setupS12Fleet')
ch('const SpaceComposition={',mods+(d/'direction-s12.js').read_text()+'\nconst SpaceComposition={')
ch('Cinematic Space · S11 · Орбитальный пролёт','Cinematic Space · S12 · Сквозь обломки')
ch('count=0,mode=11,yaw=0','count=0,mode=21,yaw=0')
ch('SHOT_VIEW=[11,','SHOT_VIEW=[21,11,')
ch('Math.min(LAST_GALLERY,v|0)','Math.min(S12_MODE,v|0)')
ch('setupFast09();orbitalAssets=buildOrbitalAssets();setupExtras();','setupFast09();orbitalAssets=buildOrbitalAssets();setupExtras();s12Prepare();')
ch('if(mode===EVENT_MODE)setShot(t);','if(mode===EVENT_MODE)setShot(t);else if(mode===S12_MODE)setShotS12(t);')
ch('if(mode===EVENT_MODE){gl.uniform1f(U.cinemaRoll','if(mode===EVENT_MODE||mode===S12_MODE){gl.uniform1f(U.cinemaRoll')
ch('if(mode===8||mode===EVENT_MODE){SpaceComposition.draw(mode===EVENT_MODE)}','if(mode===8||mode===EVENT_MODE||mode===S12_MODE){SpaceComposition.draw(mode!==8,mode===S12_MODE)}')
ch('draw(cinematic=false){const portrait','draw(cinematic=false,seq=false){const portrait')
ch('view==8||view==11)?.68','view==8||view==11||view==21)?.68')
ch('view==11?.08*cinemaPass:0.', '(view==11||view==21)?.08*cinemaPass:0.')
ch('view==8||view==11)?-.30','view==8||view==11||view==21)?-.30')
ch('view==11?cinemaRoll:0.', '(view==11||view==21)?cinemaRoll:0.')
ch('if(view==8||view==11){\n bool cinematic=view==11;', 'if(view==8||view==11||view==21){\n bool cinematic=view==11||view==21;bool seq=view==21;')
ch('if(cinematic)center+=vec2(.44*cinemaPass,-.20*cinemaPass);',
   'if(cinematic)center+=vec2(.44*cinemaPass,-.20*cinemaPass);if(seq){center+=portrait?vec2(-.21,.70-.52*cinemaPass):vec2(-.30,.90-.92*cinemaPass);}')
ch('vec3 col=horizon02(q,bg);frag=', 'vec3 col=horizon02(q,bg);if(seq)col*=mix(vec3(.79,.90,1.),vec3(.71,.83,.95),cinemaPass);frag=')
ch('const mesh=m=>{gl.bindVertexArray(m.va);gl.drawArrays(gl.TRIANGLES,0,m.n)};',
   'const mesh=m=>{gl.bindVertexArray(m.va);if(m.s12IndexOffset!==undefined)gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,m.s12IndexOffset);else gl.drawArrays(gl.TRIANGLES,0,m.n)};')
anchor=s.index('function setupHull(){')
pos=s.index('return {va,n:data.length/7}',anchor)
assert pos-anchor<1400
s=s[:pos]+s[pos:].replace('return {va,n:data.length/7}','return {va,n:data.length/7,vbo:buf}',1)
ch('y+Math.cos(t*.075+i)*.021,z,k,.3,.55+phase,r,.37);mesh(hullLevels[1]);}',
   'y+Math.cos(t*.075+i)*.021,z,k,.3,.55+phase,r,.37,seq?s12FleetPose:null);mesh(seq?s12FleetMesh(i):hullLevels[1]);}')
ch('let phase=t*.15+i*1.5;set(cargoU', 'if(seq){y+=.13+.08*i+.17*s12Reveal;z+=4*i;k*=1.02;}let phase=t*.15+i*1.5;set(cargoU')
ch('set(hullU,portrait?.72:1.01,portrait?-.88:-1.26,12,portrait?.98:1.12,-.48,.24,-.18,1.65);',
   'if(seq)set(hullU,(portrait?.37:.43)+.60*s12Reveal,(portrait?-.83:-1.19)-.26*s12Reveal,8.75+3*s12Reveal,portrait?1.13:1.38,-.52,.18,-.13,1.28);else set(hullU,portrait?.72:1.01,portrait?-.88:-1.26,12,portrait?.98:1.12,-.48,.24,-.18,1.65);')
ch('function drawExtraMetal(portrait,prep,set,mesh){','function drawExtraMetal(portrait,prep,set,mesh,seq=false){')
ch('for(const i of OPAQUE_EXTRAS){const id=','for(const i of OPAQUE_EXTRAS){if(seq&&i===8)continue;const id=')
ch('set(hullU,portrait?-.76:-.79,portrait?-1.21:-1.59,16,.92,.60,-.24,.19,1.3);','if(seq){const f=s12Reveal;set(hullU,(portrait?-.76:-.79)+.19*f,(portrait?-1.21:-1.59)+(portrait?1.95:2.31)*f,16-2*f,.92+.94*f,.60-.83*f,-.24+.39*f,.19-.41*f,1.28);}else set(hullU,portrait?-.76:-.79,portrait?-1.21:-1.59,16,.92,.60,-.24,.19,1.3);')
ch('if(cinematic)drawExtraMetal(portrait,prep,set,mesh);','if(cinematic)drawExtraMetal(portrait,prep,set,mesh,seq);\n if(seq)s12Near(portrait,prep,set,mesh);')
ch('if(cinematic){x=(portrait?.02', 'if(seq)s12Hero(shipU,portrait,set);else if(cinematic){x=(portrait?.02')
out.write_bytes(s.encode())
print(len(s.encode()),hashlib.sha256(s.encode()).hexdigest(),out)
