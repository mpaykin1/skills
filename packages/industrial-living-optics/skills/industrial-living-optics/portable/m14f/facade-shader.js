/* Actual native shader: physical metric structure and local surface relief without extra high-resolution textures. */
const M14F_GLSL=`
varying vec3 vM14fWorld;
varying vec3 vM14fN;
float m14fHsh(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float m14fNse(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(m14fHsh(i),m14fHsh(i+vec2(1,0)),f.x),mix(m14fHsh(i+vec2(0,1)),m14fHsh(i+vec2(1,1)),f.x),f.y);}
vec2 m14fRand2(vec2 p){return vec2(m14fHsh(p+vec2(8.1,17.7)),m14fHsh(p+vec2(43.7,2.8)));}
float m14fCell(vec2 p, float seed, out float val){
 vec2 q=floor(p),f=fract(p);float a=99.,b=99.;vec2 own=vec2(0);
 for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 j=.17+.66*m14fRand2(q+g+seed);vec2 r=g+j-f;float d=dot(r,r);if(d<a){b=a;a=d;own=q+g;}else if(d<b)b=d;}}
 val=m14fHsh(own+seed+21.);return max(0.,sqrt(b)-sqrt(a));
}
// Returns mortar/solid mask, weathered optical multiplier, physical relief in metres, roughness factor.
vec4 m14fSurface(vec2 uv,vec3 world,vec3 n){
 vec2 t=uv*vec2(4.,-2.)+vec2(0.,2.);float house=clamp(floor(t.x)+4.*floor(t.y),0.,6.),kind=mod(6.-house,4.);
 n=normalize(n);float side=step(.5,abs(n.x));float axis=mix(world.x,world.z,side);
 vec2 p=vec2(axis,world.y),seed=vec2(house*73.17+side*19.3,house*41.5+step(0.,n.x+n.z)*29.1);
 float foot=max(length(dFdx(p)),length(dFdy(p))),fineFade=1.-smoothstep(.008,.035,foot);
 float fine=m14fNse(p*vec2(77.,81.)+seed)-.5,pores=m14fNse(p*32.+seed*1.7)-.5;
 float broad=m14fNse(p*.71+seed),run=m14fNse(p*vec2(3.7,.47)+seed*1.3),damp=exp(-max(0.,p.y)*1.1)*(.045+.16*run);
 float wear=m14fNse(p*vec2(4.7,2.8)+seed*2.3),shade=1.-damp-.05*run+.07*(broad-.5),mask=1.,height=0.,rough=1.;
 if(abs(n.y)>.65)return vec4(1.,shade,0.,1.);
 if(kind<.5){ // physically sized brick courses, offset and independently varied units
  float bh=.137+.018*m14fHsh(seed),bw=.33+.07*m14fHsh(seed+9.);
  vec2 q=p+vec2((m14fNse(p*5.+seed)-.5)*.030+(m14fNse(p*18.+seed)-.5)*.006,(m14fNse(p*4.+seed+12.)-.5)*.018+(m14fNse(p*17.+seed+27.)-.5)*.005);
  float row=floor(q.y/bh),sy=fract(q.y/bh),rowseed=m14fHsh(vec2(row,seed.x));
  float width=bw*(.86+.28*rowseed),u=q.x/width+mod(row,2.)*.5+.30*rowseed,sx=fract(u);
  float edge=min(min(sx,1.-sx)*width,min(sy,1.-sy)*bh)-.0045*max(0.,pores);
  float aa=max(.0013,foot*.58),m=.008+.003*m14fHsh(vec2(row,seed.y));float local= smoothstep(m-aa,m+aa,edge);
  float fade=1.-smoothstep(.045,.15,foot);mask=mix(.91,local,fade);
  float brick=m14fHsh(vec2(floor(u)+seed.x,row+seed.y));shade*=mix(1.,.70+.50*brick,fade);
  float chip=smoothstep(.72,.9,wear)*(1.-smoothstep(.012,.035,edge));shade*=1.-.09*chip;
  height=.007*local*fade+.0014*pores*fade+fine*.0009*fineFade;rough=.96+.045*wear;
 }else if(kind<1.5){ // friable plaster, sparse fissures, soft lime/mottling
  float q=m14fNse(p*2.1+seed+vec2(9.,2.))+.065*(m14fNse(p*12.+seed+3.)-.5),fiss=abs(q-.5),gate=smoothstep(.55,.75,m14fNse(p*.93+seed*1.4));
  float fade=1.-smoothstep(.034,.10,foot),crack=(1.-smoothstep(.006,.016+foot*.7,fiss))*gate*fade;
  float hair=abs(m14fNse(p*5.3+seed*1.9)-.5),branch=(1.-smoothstep(.004,.011+foot*.8,hair))*smoothstep(.59,.77,m14fNse(p*1.8+seed*2.1))*fade;float peel=smoothstep(.58,.76,wear);shade*=1.-.19*crack-.105*branch-.13*peel+.09*(broad-.5);
  height=.0024*(wear-.5)-.0037*crack-.0015*branch+.0011*fine*fineFade;rough=.94+.055*peel;
 }else if(kind<2.5){ // uneven horizontal weathered timber courses, staggered plank ends
  float bh=.19+.036*m14fHsh(seed),y=p.y+(m14fNse(p*vec2(2.4,3.)+seed)-.5)*.019,row=floor(y/bh),sy=fract(y/bh);
  float r=m14fHsh(vec2(row,seed.y)),len=1.1+.6*r,q=p.x/len+.73*r,sx=fract(q);
  float edge=min(min(sy,1.-sy)*bh,min(sx,1.-sx)*len),aa=max(.0013,foot*.6),fade=1.-smoothstep(.063,.19,foot);
  float seam=smoothstep(.004-aa,.004+aa,edge);mask=mix(.97,seam,fade);
  float grain=m14fNse(p*vec2(2.6,68.)+seed+vec2(0.,m14fNse(p*1.9+seed)*4.0))-.5;
  shade*=mix(1.,.86+.24*m14fHsh(vec2(floor(q)+seed.x,row+seed.y)),fade)*(1.+.19*grain*fineFade);
  height=.0044*seam*fade+.0013*grain*fineFade;rough=.95+.04*wear;
 }else{ // irregular stone tessellation; limited expensive cell evaluation to visible detail ranges
  float fade=1.-smoothstep(.10,.34,foot),cellVal=.5,edge=.14;
  if(fade>.001){vec2 q=(p+vec2((m14fNse(p*4.+seed)-.5)*.055+(m14fNse(p*12.+seed+8.)-.5)*.014,(m14fNse(p*3.+seed+9.)-.5)*.049+(m14fNse(p*11.+seed+5.)-.5)*.012))*vec2(2.55,3.6);edge=m14fCell(q,seed.x,cellVal);}
  float local=smoothstep(.026+.013*wear-foot*1.55,.069+.018*wear+foot*1.55,edge-.012*max(0.,pores));mask=mix(.86,local,fade);
  shade*=mix(1.,.70+.53*cellVal,fade);height=.0095*local*fade+.0022*pores*fade+.0008*fine*fineFade;rough=.97;
 }
 shade*=1.+.17*pores*fineFade+.115*fine*fineFade;
 return vec4(clamp(mask,0.,1.),clamp(shade,.54,1.26),height,clamp(rough,.86,1.02));
}
`;
function m14fAttachShader(mat,audit){
 mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vM14fWorld; varying vec3 vM14fN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM14fWorld=(modelMatrix*vec4(transformed,1.)).xyz; vM14fN=normalize(mat3(modelMatrix)*normal);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+M14F_GLSL)
    .replace('#include <map_fragment>',`#include <map_fragment>
     vec4 m14fS=m14fSurface(vMapUv,vM14fWorld,vM14fN);
     vec3 m14fMortar=mix(diffuseColor.rgb*.63,vec3(.13,.12,.10),.28);
     diffuseColor.rgb=mix(m14fMortar,diffuseColor.rgb*m14fS.y,m14fS.x);
    `)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*m14fS.w,.68,1.);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 m14fDX=dFdx(-vViewPosition),m14fDY=dFdy(-vViewPosition);
      vec3 m14fR1=cross(m14fDY,normal),m14fR2=cross(normal,m14fDX);
      float m14fDet=dot(m14fDX,m14fR1)*faceDirection;
      if(abs(m14fDet)>1.e-10){
        vec3 m14fGrad=sign(m14fDet)*(dFdx(m14fS.z)*m14fR1+dFdy(m14fS.z)*m14fR2);
        normal=normalize(abs(m14fDet)*normal-m14fGrad);
      }
    `);
   audit.shaderCompiles++;
 };
 mat.customProgramCacheKey=()=> 'm14f-native-metric-facades-1';
}
