from pathlib import Path
import sys,json
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path('Sand_Throne_Atlas_v11.html')
out=Path(sys.argv[2]) if len(sys.argv)>2 else base.with_name('Sand_Throne_Engraving_v12.html')
html=base.read_text(encoding='utf8')
prefix,s=html.split('</script><script>',1)
s=s.rsplit('</script>',1)[0]
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b,1)
# Patch only material/sky fragment stages, presentation state and camera; do not edit geometry, rigs or asset package.
def shader(name,end,edit):
 global s
 a=s.index(name);b=s.index(end,a);part=s[a:b]
 s=s[:a]+edit(part)+s[b:]
def world(p):
 p=p.replace('uniform int atlasMat,assetId,mode;','uniform int atlasMat,assetId,mode,uEngrave;')
 needle='frag=vec4(col,1.);'
 code="""if(uEngrave==1){
vec3 paper=vec3(.035,.021,.012),inkGold=vec3(.93,.66,.39);
float lum=dot(col,vec3(.299,.587,.114));
float key=max(dot(N,normalize(vec3(-.64,.70,.31))),0.);
float rim=1.-smoothstep(.04,.27,abs(dot(N,V)));
float tone=clamp(.06+key*.78+lum*.22,0.,1.);
if(assetId>=19&&assetId<=26)tone*=.29;
if(assetId==2||assetId==19||assetId==20)tone*=.69;
if(mat==7)tone=.30+.20*key+.20*grain;
if(assetId==1)tone=clamp(.22+key*.87+lum*.12,0.,1.);if(mat==12)tone=max(tone,.58);
if(mat==1)tone=clamp(.12+lum*.72,0.,1.);
vec2 aq=q/max(.024,D*.0013);
float fp=max(length(dFdx(aq)),length(dFdy(aq)));
vec2 st2=fract(aq);float n2=rnd(floor(aq));
float glyphId=mat==8?4.:mat==1?0.:mat==10?6.:3.+floor(n2*3.);
float shape=texture(glyphs,vec2((glyphId+st2.x)/12.,st2.y)).r;
float h=abs(fract(aq.y+aq.x*.28)-.5);
float hatch=1.-smoothstep(.10,.10+max(.035,fwidth(h)),h);
float mark=mix(shape,hatch,mat==8||mat==10?.78:.36);
mark=mix(mark,.42,smoothstep(.45,1.35,fp));
float mass=smoothstep(.38,.72,tone);
float coverage=clamp(mass*.91+mark*(.12+.75*tone)*(1.-mass),0.,1.);
coverage=max(coverage,rim*.78);
coverage*=exp(-D*.0035);
col=mix(paper,inkGold,coverage);
}frag=vec4(col,1.);"""
 assert p.count(needle)==1 and 'uEngrave;' in p
 return p.replace(needle,code.replace('\n',' '))
shader('const fs=','const full=',world)
def sky(p):
 p=p.replace('uniform vec2 res;','uniform vec2 res;uniform int uEngrave;')
 needle='frag=vec4(col,1.);'
 code="""if(uEngrave==1){
vec3 paper=vec3(.035,.021,.012),gold=vec3(.93,.66,.39);
float sunDot=dot(d,normalize(vec3(-.36,.31,-.88)));
float disk=smoothstep(.991,.992,sunDot);
float stripe=1.-smoothstep(.20,.20+max(.04,fwidth(d.y*110.)),abs(fract(d.y*110.)-.5));
float hills=1.-smoothstep(.002,.002+fwidth(d.y)*1.6,abs(d.y-ridge));
float cloud=fb(d.xz/max(.12,d.y+.2)*2.8+vec2(t*.009,0.));
float cloudEdge=(1.-smoothstep(.004,.017,abs(cloud-.61)))*smoothstep(.09,.23,d.y)* (1.-smoothstep(.46,.7,d.y));
col=mix(paper,gold,clamp(disk*(.17+.79*stripe)+hills*.51+cloudEdge*.29,0.,1.));
}frag=vec4(col,1.);"""
 assert p.count(needle)==1 and 'uEngrave;' in p
 return p.replace(needle,code.replace('\n',' '))
shader('const skyFS=','const postFS=',sky)
rep("set1(p,'lens',rw<rh?1.25:1.8);","set1(p,'lens',engraving?(rw<rh?.82:1.65):(rw<rh?1.25:1.8));seti(p,'uEngrave',engraving?1:0);")
rep('pinch=0,ascii=0;','pinch=0,ascii=0,engraving=true;')
# Camera places the original throne on the left and the original pyramid on the right. No actor transforms altered.
rep('const tours=','''function tableauCamera(){let portrait=innerWidth<innerHeight,E=portrait?[22,10,34]:[9,5.2,20];target=portrait?[0,4,0]:[-9,3.7,-3];let v=sub(E,target);dist=Math.hypot(...v)/(portrait?1.15:1);az=Math.atan2(v[0],v[2]);elev=Math.asin(v[1]/Math.hypot(...v));lastInput=time}
function switchPresentation(){engraving=!engraving;ascii=0;document.body.classList.toggle('engraving',engraving);document.getElementById('visualMode').title=engraving?'Atlas':'Гравюра';if(engraving)tableauCamera()}
tableauCamera();document.body.classList.add('engraving');addEventListener('orientationchange',()=>{if(engraving)tableauCamera()});
const tours=''')
rep("if(time-lastInput>14){","if(!engraving&&time-lastInput>14){")
rep("document.getElementById('visualMode').onclick=()=>ascii=1-ascii;cv.addEventListener('dblclick',()=>ascii=1-ascii);addEventListener('keydown',e=>{if(e.key.toLowerCase()==='a')ascii=1-ascii});","document.getElementById('visualMode').onclick=switchPresentation;cv.addEventListener('dblclick',switchPresentation);addEventListener('keydown',e=>{if(e.key.toLowerCase()==='a')switchPresentation();if(e.key.toLowerCase()==='r'&&engraving)tableauCamera()});")
# Layer classification is read-only metadata, for later crowd/layout integration.
rep('function place(){','''const egyptLayer=id=>[2,17,18,19,20].includes(id)?'foreground-power':[1,3,4,5,6,9,10,11,12,13].includes(id)?'monument':[31,32,33].includes(id)?'sky':'construction';
function place(){''')
rep('window.__sandStats={','window.__sandStats={engraving,layerCounts:actors.reduce((m,a)=>(m[egyptLayer(a.l.id)]=(m[egyptLayer(a.l.id)]||0)+1,m),{}),')
# Scene grammar: rotate throne and seated character together; retain the actual seat socket.
rep("addAsset(2,0,17,1.5);addAsset(19,0,17,1.5,0,'Seated_Idle');","addAsset(2,0,17,1.5,PI);addAsset(19,0,17,1.5,PI,'Seated_Idle');")
rep("addAsset(12,8,16,1.4);","addAsset(12,18,5,1.4);")
# Existing worker geometry and distance-driven gait; independent phases in a shared ground route.
rep("function materialType(b){","function addEgyptCrowds(){for(let i=0;i<16;i++){let a=walk(22,21,-20,2.6,6,.90,.085,i*TAU/16);a.egyptCrowd=true;}}\nfunction materialType(b){")
rep("place();window.__sandAssets","place();addEgyptCrowds();window.__sandAssets")
rep("window.__sandStats={engraving,","window.__sandStats={engraving,crowdActors:actors.filter(a=>a.egyptCrowd).length,")
prefix=prefix.replace('</style>',' .engraving #buildPanel button{border-radius:2px;border-color:#e6ad70;background:#100b07;color:#f3cb98;font-family:monospace}.engraving #status{background:#100b07;color:#e6ad70}</style>')
prefix=prefix.replace('Atlas / ASCII','Atlas / Engraving')
out.write_text(prefix+'</script><script>'+s+'</script></html>',encoding='utf8')
print('BUILT',out.name,out.stat().st_size,flush=True)
