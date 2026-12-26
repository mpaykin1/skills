// Original industrial wall materials only, in place: no geometry, new texture or draw resources.
// World-metric irregular masonry, plaster and timber, plus directional grime.
const M14O_GLSL=`
varying vec3 vM14oWorld; varying vec3 vM14oN;
uniform float uM14oEnable; uniform float uM14oKind; uniform float uM14oSeed;
uniform vec3 uM14oBase; uniform vec3 uM14oAlt; uniform vec3 uM14oJoint;
float o14Hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float o14Noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(o14Hash(i),o14Hash(i+vec2(1,0)),f.x),mix(o14Hash(i+vec2(0,1)),o14Hash(i+vec2(1,1)),f.x),f.y);}
vec2 o14Rand(vec2 p){return vec2(o14Hash(p+vec2(9.1,18.7)),o14Hash(p+vec2(44.3,3.8)));}
float o14Cell(vec2 p,vec2 seed,out float own){
 vec2 q=floor(p),f=fract(p),id=vec2(0.);float a=99.,b=99.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+.16+.68*o14Rand(q+g+seed)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=q+g;}else if(d<b)b=d;}
 own=o14Hash(id+seed+19.);return max(0.,sqrt(b)-sqrt(a));
}
void o14Surface(vec3 world,vec3 normalWorld,out vec3 color,out float h,out float rough){
 vec3 n=normalize(normalWorld);float side=step(.5,abs(n.x));vec2 p=vec2(mix(world.x,world.z,side),world.y);
 if(abs(n.y)>.65)p=world.xz;
 vec2 seed=vec2(uM14oSeed*.371+19.3*side,uM14oSeed*.613+17.1*step(0.,n.x+n.z));
 float fp=max(length(dFdx(p)),length(dFdy(p))),fineFade=1.-smoothstep(.009,.036,fp),medFade=1.-smoothstep(.032,.125,fp);
 float broad=o14Noise(p*.64+seed),wear=o14Noise(p*vec2(4.6,3.1)+seed+13.),pore=o14Noise(p*39.7+seed*1.3)-.5,grain=o14Noise(p*87.0+seed*1.7)-.5;
 float runoff=smoothstep(.54,.83,o14Noise(p*vec2(8.7,.53)+seed+11.)),rust=smoothstep(.56,.83,o14Noise(p*vec2(4.3,.48)+seed+31.))*smoothstep(.34,.81,broad);
 float damp=exp(-max(0.,world.y)*.74)*(.12+.22*runoff),dirty=.16*runoff+.53*damp;
 vec3 base=mix(uM14oBase,uM14oAlt,clamp(.33+.48*(broad-.5)+.30*wear,0.,1.));
 float mask=1.,shade=1.;h=0.;rough=.94;
 if(uM14oKind<.5){ // irregular brick courses, metric heights/width, actual multi-scale edge chips
  float bh=.120+.034*o14Hash(seed+3.),bw=.278+.103*o14Hash(seed+7.);
  vec2 warp=vec2(.022*(o14Noise(p*6.3+seed)-.5)+.006*(o14Noise(p*22.7+seed+7.)-.5),.020*(o14Noise(p*4.8+seed+15.)-.5)+.003*(o14Noise(p*27.3+seed)-.5));
  vec2 q=p+warp;float row=floor(q.y/bh),sy=fract(q.y/bh),rowseed=o14Hash(vec2(row,seed.x)),width=bw*(.83+.33*rowseed);
  float u=q.x/width+.5*mod(row,2.)+.23*rowseed,sx=fract(u),unit=o14Hash(vec2(floor(u)+seed.x,row+seed.y));
  float edge=min(min(sx,1.-sx)*width,min(sy,1.-sy)*bh),chip=smoothstep(.58,.87,wear)*(1.-smoothstep(.006,.034,edge))*.007;
  float aa=max(.0014,fp*.57),j=.006+.004*o14Hash(vec2(row,seed.y));
  mask=mix(.88,smoothstep(j-aa,j+aa,edge-chip),medFade);
  shade=mix(1.,.72+.52*unit,medFade)*(1.+.13*pore*fineFade);h=.0066*mask*medFade+.0018*pore*fineFade-.0015*chip/.007*medFade;rough=.91+.07*wear;
 }else if(uM14oKind<1.5){ // fieldstone with irregular mortar and stone-specific mottling
  vec2 q=p*vec2(2.45,3.25)+.18*vec2(o14Noise(p*5.3+seed),o14Noise(p*4.1+seed-17.));
  float unit=0.,edge=o14Cell(q,seed,unit);
  float aa=max(.009,fp*2.5),chip=.033*smoothstep(.59,.81,wear);
  mask=mix(.89,smoothstep(.050-aa,.050+aa,edge-chip),medFade);
  shade=mix(1.,.68+.55*unit,medFade)*(1.+.14*pore*fineFade);
  h=.009*mask*medFade+.0027*pore*fineFade;rough=.90+.075*wear;
 }else if(uM14oKind<2.5){ // peeling lime/plaster, old lower staining and genuine optical fine fissures
  float field=o14Noise(p*2.35+seed+37.)+.065*(o14Noise(p*15.3+seed+8.)-.5);
  float c=(1.-smoothstep(.006,.017+fp*.58,abs(field-.5)))*smoothstep(.57,.78,o14Noise(p*1.12+seed+5.))*medFade;
  float peel=smoothstep(.62,.80,wear+.12*(broad-.5)),fracture=(1.-smoothstep(.004,.012+fp*.7,abs(o14Noise(p*8.3+seed*1.9)-.5)))*peel*medFade;
  base=mix(base,uM14oJoint,peel*.48);shade=1.-.31*c-.20*fracture-.13*peel+.14*(broad-.5);h=.0026*(wear-.5)-.004*c-.0013*fracture+.001*pore*fineFade;rough=.92+.05*peel;
 }else{ // horizontal aged timber boards, non-periodic ends and narrow grooves
  float bh=.158+.056*o14Hash(seed+9.),yy=p.y+.020*(o14Noise(p*vec2(2.1,3.1)+seed)-.5),row=floor(yy/bh),sy=fract(yy/bh);
  float unit=o14Hash(vec2(row,seed.y)),len=.87+1.35*unit,u=p.x/len+.73*unit,sx=fract(u);
  float edge=min(min(sy,1.-sy)*bh,min(sx,1.-sx)*len),aa=max(.0015,fp*.6);
  mask=mix(.95,smoothstep(.004-aa,.004+aa,edge),medFade);
  float flow=o14Noise(p*vec2(2.9,55.)+seed+vec2(0.,o14Noise(p*2.7+seed)*4.6))-.5;
  float knot=smoothstep(.70,.89,o14Noise(p*vec2(1.7,7.5)+seed+31.));
  shade=mix(1.,.78+.40*o14Hash(vec2(floor(u)+seed.x,row+seed.y)),medFade)*(1.+.26*flow*fineFade-.17*knot*medFade);
  h=.0045*mask*medFade+.0019*flow*fineFade;rough=.90+.08*wear;
 }
 vec3 mortar=uM14oJoint*(.84+.20*wear+.12*pore*fineFade);
 color=mix(mortar,base*shade,mask);
 color*=1.-clamp(dirty,0.,.40);color=mix(color,vec3(.23,.089,.031),rust*.24*mask);
 color*=1.+.09*grain*fineFade;h=clamp(h,-.006,.013);rough=clamp(rough+.035*damp,.78,.99);
}
`;
const M14O_KINDS=['brick','stone','plaster','wood'];
// RGB inputs are linear reflectance values, not display RGB. Distinct materials per source family.
const M14O_PALETTES={
 brick:[[[.34,.17,.095],[.47,.32,.20],[.19,.17,.14]],[[.28,.105,.052],[.37,.20,.10],[.16,.14,.12]],[[.36,.25,.145],[.48,.36,.22],[.20,.19,.16]]],
 stone:[[[.24,.26,.27],[.36,.36,.34],[.15,.15,.14]],[[.21,.23,.25],[.31,.32,.34],[.13,.14,.14]],[[.27,.24,.21],[.39,.34,.28],[.16,.15,.13]]],
 plaster:[[[.39,.34,.27],[.51,.47,.37],[.23,.20,.16]],[[.32,.35,.34],[.47,.46,.42],[.19,.20,.19]],[[.34,.29,.25],[.46,.38,.30],[.18,.15,.13]]],
 wood:[[[.23,.13,.072],[.34,.23,.13],[.10,.064,.042]],[[.17,.125,.085],[.30,.23,.15],[.085,.064,.045]],[[.19,.17,.12],[.31,.27,.19],[.09,.08,.055]]]
};
function m14oProfile(kind,seed){if(!M14O_KINDS.includes(kind)||!Number.isInteger(seed))throw Error('invalid industrial wall family');return {kind,id:M14O_KINDS.indexOf(kind),seed,palette:M14O_PALETTES[kind][((seed%3)+3)%3]};}
function m14oAttach(T,m,kind,seed,audit){
 if(!m?.isMeshStandardMaterial||!m.map||!m.bumpMap)throw Error('original wall material required');
 const q=m14oProfile(kind,seed),on={value:1},params={uM14oEnable:on,uM14oKind:{value:q.id},uM14oSeed:{value:seed},uM14oBase:{value:new T.Color(...q.palette[0])},uM14oAlt:{value:new T.Color(...q.palette[1])},uM14oJoint:{value:new T.Color(...q.palette[2])}};
 m.userData.m14oWall={kind,seed,on};m.onBeforeCompile=s=>{
 const rep=(source,key,v)=>{if(source.split(key).length!==2)throw Error('M14o missing shader marker '+key);return source.replace(key,v);};
 Object.assign(s.uniforms,params);
 s.vertexShader=rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec3 vM14oWorld; varying vec3 vM14oN;');
 s.vertexShader=rep(s.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvM14oWorld=(modelMatrix*vec4(transformed,1.)).xyz;vM14oN=normalize(mat3(modelMatrix)*normal);');
 s.fragmentShader=rep(s.fragmentShader,'#include <common>','#include <common>\n'+M14O_GLSL);
 s.fragmentShader=rep(s.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
 vec3 m14oColor=diffuseColor.rgb;float m14oHeight=0.,m14oRough=.94;
 if(uM14oEnable>.5){o14Surface(vM14oWorld,vM14oN,m14oColor,m14oHeight,m14oRough);diffuseColor.rgb=m14oColor;}
 `);
 s.fragmentShader=rep(s.fragmentShader,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 if(uM14oEnable>.5)roughnessFactor=m14oRough;
 `);
 s.fragmentShader=rep(s.fragmentShader,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(uM14oEnable>.5){
   normal=nonPerturbedNormal;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
   float det=dot(sx,r1)*faceDirection;
   if(abs(det)>1.e-10){vec3 grad=sign(det)*(dFdx(m14oHeight)*r1+dFdy(m14oHeight)*r2);normal=normalize(abs(det)*normal-grad);}
 }
 `);audit.compiled=(audit.compiled||0)+1;
 };
 m.customProgramCacheKey=()=> 'm14o-industrial-metric-material-v1';m.needsUpdate=true;return m;
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14oProfile,M14O_KINDS,M14O_PALETTES};
