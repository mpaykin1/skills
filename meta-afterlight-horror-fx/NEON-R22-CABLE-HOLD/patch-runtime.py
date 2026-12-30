from pathlib import Path
import re,json,hashlib
P=Path.cwd();orig=(P/'runtime-min.js').read_text()
def ch(s,a,b):assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
# Only declared literal primitive geometry and captured prior sign shader, no alteration of old materials/programs.
start=orig.index('let D2=!0,i=!0,e=0;function t(l)')
i=orig.index('D=m1(',start)+len('D=m1(');j=orig.index('),U=a.createVertexArray()',i);args=orig[i:j]
args=ch(args,'layout(location=3) in vec4 mask;','layout(location=3) in vec4 mask;layout(location=4) in vec3 motion;')
args=ch(args,'P=pos;vWeather=mask;vColor=color;vKind=kind;gl_Position=vp*vec4(pos,1.);','P=pos+motion*sin(time*.9+kind.y*.73);vWeather=mask;vColor=color;vKind=kind;gl_Position=vp*vec4(P,1.);')
sweep=(P/'blood-sweep.mjs').read_text();sweep=re.sub(r'(?m)^export\s*\{[^}]+\};\s*','',sweep);sweep=re.sub(r'(?m)^export\s+','',sweep)
geometry=(P/'wire-geometry.mjs').read_text();geometry=re.sub(r'(?m)^import[^\n]+\n','',geometry);geometry=re.sub(r'(?m)^export\s+','',geometry)
helper='\nconst __r22Geo=(()=>{\n'+sweep+'\n'+geometry+'\nreturn {makeWire,poseWire};})();\n'+(P/'wire-renderer-template.js').read_text().replace('__R22_SHADER_ARGS__',args)+'\n'
anchor='var r=(()=>{var l=Object.defineProperty'
assert orig.count(anchor)==1;out=ch(orig,anchor,helper+anchor)
# Locate the exact old R21 housing literal end; insert new initialization after it, never rewrite its data.
i=out.index(',N=t([{id:219')+5;assert out[i]=='['
dep=0;quote=None;esc=False
for j in range(i,len(out)):
 t=out[j]
 if quote:
  if esc:esc=False
  elif t=='\\':esc=True
  elif t==quote:quote=None
  continue
 if t in ['"',"'"]:quote=t;continue
 if t=='[':dep+=1
 elif t==']':
  dep-=1
  if dep==0:break
assert out[j+1]==')'
actual=json.load(open('wire-accepted.json'));keys=['id','district','word','hit','zoneNormal','standoff','mode','extent','count','vertical','recipe','knots','amp'];spec=[{k:p[k]for k in keys}for p in actual]
out=out[:j+2]+',__r22Wires=__r22WireCreate('+json.dumps(spec,separators=(',',':'))+')'+out[j+2:]
out=ch(out,';let j1=e0.draw(p,V,m0,h1);',';if(__r22Enabled&&E&&l2&&(!m0||T2&&__r22Reflect)){window.__r22WireDraw=window.__r22WireDraw||{};window.__r22WireDraw[m0?"reflection":"main"]=__r22Wires.draw(p,V,m0,h1);}let j1=e0.draw(p,V,m0,h1);')
out=ch(out,'w2=G2||N2||h2||j1||Z1||K1;if(!w2)return!1;', '__r22Hit=__r22Wires.pick(M1,i2,G2||N2||h2||j1||Z1||K1?(G2||N2||h2||j1||Z1||K1).distance:400,V),w2=__r22Hit||G2||N2||h2||j1||Z1||K1;if(!w2)return!1;')
out=ch(out,'window.__cityQA={setHousing:', 'window.__cityQA={setWire:v=>__r22Enabled=!!v,setWireReflection:v=>__r22Reflect=!!v,setWireDebug:v=>__r22Debug=v,wireInfo:()=>({stats:__r22Wires.stats,triangles:__r22Wires.triangles,vertices:__r22Wires.vertices,gpuBytes:__r22Wires.gpuBytes,indexBytes:__r22Wires.indexBytes}),wirePick:(p,d)=>__r22Wires.pick(p,P0(d),400,V),wireInspect:()=>G?.hit||null,setHousing:')
(P/'runtime-R22-min.js').write_text(out);(P/'wire-spec-private.json').write_text(json.dumps(spec,separators=(',',':')))
print('old exact runtime',len(orig),'new',len(out),'add',len(out)-len(orig),'spec',len(spec))
