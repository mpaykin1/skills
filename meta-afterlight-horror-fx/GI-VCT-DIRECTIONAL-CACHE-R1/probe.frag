#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D uBase;
uniform sampler3D tx0,tx1,tx2,tx3,tx4,tx5;
uniform sampler2D uPos,uDir;
uniform bool useAniso;
out vec4 outColor;
vec4 directionSample(int face,vec3 q,float l){
 if(face==0)return textureLod(tx0,q,l);
 if(face==1)return textureLod(tx1,q,l);
 if(face==2)return textureLod(tx2,q,l);
 if(face==3)return textureLod(tx3,q,l);
 if(face==4)return textureLod(tx4,q,l);
 return textureLod(tx5,q,l);
}
// VCTRenderer directional weighting and base interpolation; independent WebGL2
// adaptation, explicit sampler dispatch for GLSL ES.
vec4 sampleVolume(vec3 q,vec3 d,float l){
 if(!useAniso)return textureLod(uBase,q,clamp(l,0.,6.));
 vec3 weight=d*d;
 ivec3 face=ivec3(d.x<0.?0:1,d.y<0.?2:3,d.z<0.?4:5);
 float mip=clamp(l-1.,0.,5.);
 vec4 s=weight.x*directionSample(face.x,q,mip)+weight.y*directionSample(face.y,q,mip)+weight.z*directionSample(face.z,q,mip);
 if(l<1.)s=mix(textureLod(uBase,q,0.),s,clamp(l,0.,1.));
 return s;
}
void main(){
 ivec2 k=ivec2(gl_FragCoord.xy);
 vec3 o=texelFetch(uPos,k,0).xyz,d=normalize(texelFetch(uDir,k,0).xyz);
 float step=2./64.,dst=step;vec4 result=vec4(0);
 for(int i=0;i<64;i++){
  if(result.a>=.999999||dst>.80)break;
  vec3 q=o+d*dst;
  if(any(lessThan(q,vec3(0)))||any(greaterThan(q,vec3(1))))break;
  float diameter=2.*.25*dst,l=log2(diameter/step);
  vec4 v=sampleVolume(q,d,l);
  result+=(1.-result.a)*v;
  dst+=diameter*.5;
 }
 outColor=clamp(result,0.,1.);
}
