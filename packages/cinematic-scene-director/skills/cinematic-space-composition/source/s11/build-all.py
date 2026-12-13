#!/usr/bin/env python3
"""Build an additive Cinematic Space orbit route, retaining exact S10 view 8 and gallery views 0–10."""
from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
args=sys.argv[1:]
direction_only='--direction-only' in args
args=[x for x in args if x!='--direction-only']
if len(args)!=2: raise SystemExit('usage: build-all.py S10.html S11.html [--direction-only]')
base,out=map(Path,args)
assert base.resolve()!=out.resolve()
data=base.read_bytes()
assert hashlib.sha256(data).hexdigest()=='98dd2856a8a55705928d9a6716cca4087b18258af184d76bc496cfb3aa69d588','wrong baseline'
s=data.decode()
def change(a,b):
 global s
 n=s.count(a)
 if n!=1: raise ValueError((a[:90],n))
 s=s.replace(a,b)
def source(group):
 path=p/f'group-{group}'/f'group-{group}.mjs'
 code=path.read_text()
 if re.search(r'^\s*import\b',code,re.M):raise ValueError(f'group {group} must be self contained')
 code=re.sub(r'^export\s+(?=(?:function|const|let|var|class)\b)','',code,flags=re.M)
 v='buildGroup'+group.upper()
 if len(re.findall(r'\bfunction\s+'+v+r'\b',code))!=1:raise ValueError((group,v))
 return f'const {v}=(()=>{{\n'+code+f'\nreturn {v};\n}})();'
src='\n'.join(source(g) for g in 'abcd') if not direction_only else ''
if not direction_only:
 fx=(p/'group-b/group-b-fx.mjs').read_text()
 assert not re.search(r'^\s*import\b',fx,re.M)
 src+='\n'+re.sub(r'^export\s+(?=(?:function|const)\b)','',fx,flags=re.M)
director=(p/'director-route.js').read_text()
if direction_only:
 director=re.sub(r"const EXTRA_IDS=\[[^;]+;", "const EXTRA_IDS=[];",director)
 director=director.replace('function setupExtras(){','function setupExtras(){return;')
 director=director.replace('function drawExtraMetal(portrait,prep,set,mesh){','function drawExtraMetal(portrait,prep,set,mesh){return;')
 director=director.replace('function drawExtraPlasma(portrait,prep,set,mesh){','function drawExtraPlasma(portrait,prep,set,mesh){return;')
change('Cinematic Space · S10 · Малый быстрый корабль','Cinematic Space · S11 · Орбитальный пролёт')
change('count=0,mode=8,yaw=0','count=0,mode=11,yaw=0')
change('uniform int view;uniform highp sampler3D weather;', 'uniform int view;uniform float cinemaRoll,cinemaDeck,cinemaPass;uniform highp sampler3D weather;')
change('float a=(view==8?.68:.60)+pitch*.22;', 'float a=((view==8||view==11)?.68:.60)+pitch*.22+(view==11?.08*cinemaPass:0.);')
change('float roll=(view==8?-.30:-.18)+yaw*.08;', 'float roll=((view==8||view==11)?-.30:-.18)+yaw*.08+(view==11?cinemaRoll:0.);')
change('if(view==8){\n bool portrait', 'if(view==8||view==11){\n bool cinematic=view==11;bool portrait')
change('center+=vec2(-yaw*.15,pitch*.12); vec3 ro=', 'center+=vec2(-yaw*.15,pitch*.12);if(cinematic)center+=vec2(.44*cinemaPass,-.20*cinemaPass); vec3 ro=')
change('vec2 q=uv+vec2(0.,portrait?.18:.54);','vec2 q=uv+vec2(0.,portrait?.18:.54);if(cinematic)q.y-=cinemaDeck;')
change('if(view==3||view==5||view==9||view==10){','if(view==3||view==5||view==9||view==10||(view>=12&&view<=20)){')
# Only the cinematic view boosts the existing exhaust, anchored at the original nozzles.
change('time,yaw,pitch,dist,combined;uniform vec4 placement;', 'time,yaw,pitch,dist,combined,cinemaThrust;uniform vec4 placement;')
change('uniform float time,dist,quality;out vec4 frag;\nfloat hash7', 'uniform float time,dist,quality,cinemaThrust;out vec4 frag;\nfloat hash7')
change('(.94+.06*sin(time*2.1)+.02*sin(time*7.));world=orient(animated)', '(.94+.06*sin(time*2.1)+.02*sin(time*7.)+cinemaThrust*(.74+.15*sin(time*5.)));world=orient(animated)')
change('float fade=exp(-u*4.0)', 'float fade=exp(-u*(4.0-cinemaThrust*1.52))')
change('float a=fade*(material==7?.82:.25)*pow(facing,2.8);','float a=fade*(material==7?.82:.25)*pow(facing,2.8-cinemaThrust*1.35)*(1.+cinemaThrust*1.50);')
change("'combined','placement','attitude','composed'])shipU", "'combined','placement','attitude','composed','cinemaThrust'])shipU")
change('prep(shipProgram,shipU);gl.uniform1f(shipU.combined,1);','prep(shipProgram,shipU);gl.uniform1f(shipU.cinemaThrust,cinematic?.94-.22*shotPass:0);gl.uniform1f(shipU.combined,1);')
change('gl.useProgram(shipProgram);gl.uniform1f(shipU.composed,0);','gl.useProgram(shipProgram);gl.uniform1f(shipU.cinemaThrust,0);gl.uniform1f(shipU.composed,0);')
change('const SpaceComposition={',src+'\n'+director+'\nconst SpaceComposition={')
change(' draw(){const portrait=c.height>c.width;gl.clear(gl.DEPTH_BUFFER_BIT);',' draw(cinematic=false){const portrait=c.height>c.width;gl.clear(gl.DEPTH_BUFFER_BIT);')
old=' const set=(u,x,y,z,k,rx,ry,rz,par=1)=>{const d=z*zoom,px=x+yaw*.10*par+sx*par,py=y-pitch*.09*par+sy*par;gl.uniform4f(u.placement,px*d*ax/2.15,py*d*ay/2.15,50-d,k);gl.uniform3f(u.attitude,rx,ry+yaw*.13,rz+pitch*.05)};'
new=old.replace('const set=', 'const baseSet=')+"""
 const sn=cinematic?Math.sin(shotRoll):0,cs=cinematic?Math.cos(shotRoll):1;
 const set=cinematic?(u,x,y,z,k,rx,ry,rz,par=1,save=null)=>{const depthGain=Math.min(1.65,23/z),d=z*zoom*shotCZ,x0=x+shotX*depthGain+(yaw*.11+sx)*par,y0=y+shotY*depthGain+(-pitch*.10+sy)*par;const px=x0*cs-y0*sn,py=x0*sn+y0*cs;
 const wx=px*d*ax/2.15,wy=py*d*ay/2.15,wz=50-d,ar=ry+yaw*.13,az=rz+pitch*.05+shotRoll;gl.uniform4f(u.placement,wx,wy,wz,k);gl.uniform3f(u.attitude,rx,ar,az);if(save){save[0]=wx;save[1]=wy;save[2]=wz;save[3]=k;save[4]=rx;save[5]=ar;save[6]=az;}}:baseSet;
"""
change(old,new)
change("portrait?-.72:-.70,portrait?.55:.57,18,portrait?.95:1.02,.56,.26,portrait?.94:.68,1.25",
"""cinematic?(portrait?-.62:-.60)-.52*shotPass:(portrait?-.72:-.70),cinematic?(portrait?.65:.51)+.12*shotPass:(portrait?.55:.57),cinematic?13.5+4.3*shotPass:18,cinematic?(portrait?1.09:1.18):(portrait?.95:1.02),.56,.26,cinematic?.66+.19*shotPass:(portrait?.94:.68),1.25""")
change(" // Focal fighter: gentle banking"," if(cinematic)drawExtraMetal(portrait,prep,set,mesh);\n // Focal fighter: gentle banking")
change("set(shipU,x,y,16.8,portrait?.73:.89,.27+.13*Math.sin(t*.38),.95+.14*Math.cos(t*.32),-.55+.14*Math.sin(t*.32),.92);",
"""if(cinematic){x=(portrait?.02:.02)+.36*shotPass+.074*shotFly;y=.08+.21*shotPass-.035*shotFly;set(shipU,x,y,10.6+16.0*shotPass,portrait?.85:1.04,.23+.20*shotFly,.84+.35*shotPass,-.43+.35*shotPass,.92);}else set(shipU,x,y,16.8,portrait?.73:.89,.27+.13*Math.sin(t*.38),.95+.14*Math.cos(t*.32),-.55+.14*Math.sin(t*.32),.92);""")
change("mesh(l.exhaust);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(vao);\n }\n};","mesh(l.exhaust);if(cinematic)drawExtraPlasma(portrait,prep,set,mesh);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(vao);\n }\n};")
change("'quality','view','weather'])U[k]","'quality','view','weather','cinemaRoll','cinemaDeck','cinemaPass'])U[k]")
change('setupFast09();orbitalAssets=buildOrbitalAssets();','setupFast09();orbitalAssets=buildOrbitalAssets();setupExtras();')
change('resize();const d=(mode===1?', 'resize();if(mode===EVENT_MODE)setShot(t);const d=(mode===1?')
change('gl.uniform1i(U.view,mode);gl.drawArrays', 'gl.uniform1i(U.view,mode);if(mode===EVENT_MODE){gl.uniform1f(U.cinemaRoll,shotRoll);gl.uniform1f(U.cinemaDeck,shotDeck);gl.uniform1f(U.cinemaPass,shotPass);}gl.drawArrays')
change('if(mode===8){SpaceComposition.draw()}else if(mode===9)', 'if(mode===8||mode===EVENT_MODE){SpaceComposition.draw(mode===EVENT_MODE)}else if(mode>=FIRST_GALLERY&&mode<=LAST_GALLERY){drawExtraGallery(EXTRA_IDS[mode-FIRST_GALLERY])}else if(mode===9)')
change("b.onclick=()=>{mode=(mode+1)%11;zoom=1};", "b.onclick=()=>{mode=SHOT_VIEW[(SHOT_VIEW.indexOf(mode)+1)%SHOT_VIEW.length];zoom=1};")
change('Math.min(10,v|0)','Math.min(LAST_GALLERY,v|0)')
out.write_bytes(s.encode())
print(len(s.encode()),hashlib.sha256(s.encode()).hexdigest(),out)
