from pathlib import Path
import argparse
WIND='''float raHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float raNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(raHash(i),raHash(i+vec2(1,0)),f.x),
    mix(raHash(i+vec2(0,1)),raHash(i+vec2(1,1)),f.x),f.y);
}
// xz wind displacement (unit amplitude); z = gust for material lighting.
vec3 raWind(vec2 worldXZ, float seconds, vec2 direction, float scale, float speed) {
  vec2 dir=direction/max(length(direction),0.0001);
  vec2 p=worldXZ*max(scale,0.0001)-dir*seconds*speed;
  float n=0.5*(raNoise(p)+raNoise(p*2.0+vec2(17.3,9.1)));
  float g=smoothstep(0.15,0.95,n); g*=g;
  return vec3(dir*n*g,g);
}
// world-space displacement, anchored root, h normalized to original geometry.
vec3 raBend(vec3 p, vec3 wind, float h, float amplitude, float stiffness) {
  h=clamp(h,0.0,1.0);
  vec2 d=wind.xy*amplitude*h*h/max(stiffness,0.1);
  return p+vec3(d.x,0.0,d.y);
}'''
ROUTER='''// Semantic subset of Atlas motion-router; explicit per-instance roles.
const profiles={grass:['bend'],foliage:['bend'],branch:['bend'],leaf:['fall','tumble'],dust:['advection']};
const excluded=new Set(['character','dryWood','ground','collider','ui']);
function routeObject(obj){let roles=[obj.role,obj.materialRole,...(obj.tags||[])];if(obj.protected||roles.some(r=>excluded.has(r)))return {effects:[],status:'excluded'};let effects=[...new Set(roles.flatMap(r=>profiles[r]||[]))];return {effects,status:effects.length?'adapter-required':'unassigned'}}
const roleFor=(key,f)=>({id:key,role:f===2?(key==='grass'?'grass':'foliage'):key==='ground'?'ground':key==='trunk'||key==='branch'?'dryWood':key==='leaf'?'leaf':key==='dust'?'dust':'character',protected:f!==2&&!['ground','trunk','branch','leaf','dust'].includes(key),physicsDriven:false});
const routes={};
function atlasRoute(key,f){let id=key+':'+f;if(!routes[id])routes[id]=routeObject(roleFor(key,f));return routes[id].effects.includes('bend')?2:f===2?1:f;}
// CPU parity implementation of the Atlas field (same anchored quadratic height envelope).
function atlasHash(x,y){let q=[x,y,x].map(v=>v*.1031-Math.floor(v*.1031));let d=q[0]*(q[1]+33.33)+q[1]*(q[2]+33.33)+q[2]*(q[0]+33.33);q=q.map(v=>v+d);let h=(q[0]+q[1])*q[2];return h-Math.floor(h)}
function atlasNoise(x,y){let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(atlasHash(i,j),atlasHash(i+1,j),a),mix(atlasHash(i,j+1),atlasHash(i+1,j+1),a),b)}
function atlasWind(x,z,t){let dx=1/Math.hypot(1,.38),dz=.38*dx,u=x*.23-dx*t*.65,v=z*.23-dz*t*.65,n=.5*(atlasNoise(u,v)+atlasNoise(u*2+17.3,v*2+9.1)),g=clamp((n-.15)/.8,0,1);g=g*g*(3-2*g);g*=g;return [dx*n*g,dz*n*g,g]}
'''

def build(s):
 def rep(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:100],s.count(a));s=s.replace(a,b,1)
 rep('Лесной табун v3','Лесной табун v4 — HYBRID')
 rep('uniform mat4 vp;uniform float time;out vec3 w,N,local;out vec4 col;', 'uniform mat4 vp;uniform float time,travel;out vec3 w,N,local,localN;out vec4 col;\n'+WIND)
 rep('vec3 q=p;if(color.a>1.5&&color.a<2.5){float k=clamp(p.y*.5+.5,0.,1.);q.x+=.06*k*sin(time*1.7+m3.x*.3+m3.z*.2+p.y*2.);q.z+=.04*k*cos(time*1.2+m3.z*.3);}vec4 a=m*vec4(q,1.);','vec3 q=p;vec4 a=m*vec4(q,1.);if(color.a>1.5&&color.a<2.5){float h=clamp(p.y,0.,1.);vec3 wi=raWind(m3.xz+vec2(0.,travel),time,vec2(1.,.38),.23,.65);a.xyz=raBend(a.xyz,wi,h,.86,.68);}')
 rep('local=p;col=color;','local=p;localN=n;col=color;')
 rep('precision mediump float;in vec3 w,N,local;in vec4 col;uniform vec3 eye;uniform float travel;out vec4 frag;', 'precision highp float;in vec3 w,N,local,localN;in vec4 col;uniform vec3 eye;uniform float travel,time;uniform sampler2D windGlyphs;out vec4 frag;\n'+WIND)
 # Atlas material glyph projection, adapted to normalized local geometry of instanced source meshes.
 rep('float canopy=.76+.24*noise', '''// Atlas surface glyph projection: local normal and coordinates on protected moving parts.
vec3 pp=f>2.5?vec3(w.x,w.y,w.z+travel):local;vec3 nn=f>2.5?n:normalize(localN);vec2 uv=abs(nn.y)>.6?pp.xz:abs(nn.x)>abs(nn.z)?pp.zy:pp.xy;float D=length(eye-w);float cell=max(.045,D*.004);vec2 grid=uv/cell;float r=raHash(floor(grid));float glyph=f>1.5&&f<2.5?(r>.65?13.:r>.35?9.:12.):(r>.65?8.:r>.35?3.:2.);vec2 st=fract(grid);float ink=texture(windGlyphs,vec2((glyph+st.x)/16.,1.-st.y)).r;float footprint=max(length(dFdx(grid)),length(dFdy(grid)));c*=mix(.84+.37*ink,1.,smoothstep(.7,1.5,footprint));
float canopy=.76+.24*noise''')
 rep("for(let k of ['vp','time','eye','travel'])U[k]=G.getUniformLocation(prog,k);}",'''for(let k of ['vp','time','eye','travel','windGlyphs'])U[k]=G.getUniformLocation(prog,k);
const windGlyph=document.createElement('canvas');windGlyph.width=512;windGlyph.height=48;let wg=windGlyph.getContext('2d');wg.fillStyle='black';wg.fillRect(0,0,512,48);wg.fillStyle='white';wg.font='bold 38px monospace';wg.textAlign='center';wg.textBaseline='middle';[...' .:-~=+*#|/,;v%o'].slice(0,16).forEach((s,i)=>wg.fillText(s,i*32+16,24));
const tex=G.createTexture();G.activeTexture(G.TEXTURE2);G.bindTexture(G.TEXTURE_2D,tex);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,windGlyph);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);G.uniform1i(U.windGlyphs,2);}
'''+ROUTER)
 rep('B.set([(e*j+h*d*k)*sx','f=atlasRoute(key,f);B.set([(e*j+h*d*k)*sx')
 # CPU wind uses exact same function once per instance rather than per vertex.
 rep('let pp=new Array(v.length/3);for(let k=0;k<v.length;k+=3){let x=v[k],y=v[k+1],z=v[k+2];if(A[o+19]===2){let a=clamp(y*.5+.5,0,1);x+=.06*a*Math.sin(sim*1.7+tx*.3+tz*.2+y*2);z+=.04*a*Math.cos(sim*1.2+tz*.3)}pp[k/3]=project(A[o]*x+A[o+4]*y+A[o+8]*z+tx,A[o+1]*x+A[o+5]*y+A[o+9]*z+ty,A[o+2]*x+A[o+6]*y+A[o+10]*z+tz);}', 'let pp=new Array(v.length/3),wi=A[o+19]===2?atlasWind(tx,tz+mod(travel,10000),sim):null;for(let k=0;k<v.length;k+=3){let x=v[k],y=v[k+1],z=v[k+2],a=wi?clamp(y,0,1)**2*.86/.68:0;pp[k/3]=project(A[o]*x+A[o+4]*y+A[o+8]*z+tx+(wi?wi[0]*a:0),A[o+1]*x+A[o+5]*y+A[o+9]*z+ty,A[o+2]*x+A[o+6]*y+A[o+10]*z+tz+(wi?wi[1]*a:0));}')
 # CPU fallback retains original 3D triangles; no fake screen glyph overlay.
 rep('get meshCodec(){return "meshoptimizer 0.25.0"}', 'get meshCodec(){return "meshoptimizer 0.25.0"},get hybrid(){return {wind:"Atlas raWind/raBend",glyphs:!CPU,roles:routes}}')
 return s
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args();assert not a.output.exists();a.output.write_text(build(a.source.read_text()),encoding='utf-8')