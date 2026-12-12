// Bridge-only mesh shadow maps. Two static portal lamps and two moving headlamps.
uniform sampler2D bridgeShadow0,bridgeShadow1,bridgeShadow2,bridgeShadow3;
uniform mat4 bridgeVP0,bridgeVP1,bridgeVP2,bridgeVP3;
uniform vec3 bridgeLamp0,bridgeLamp1;
uniform int bridgeMovingActive;
float bridgeShadowPCF(sampler2D tex,mat4 vp,vec3 p){
 vec4 clip=vp*vec4(p,1.);if(clip.w<=0.)return 1.;vec3 uv=clip.xyz/clip.w*.5+.5;
 if(any(lessThan(uv,vec3(0.)))||any(greaterThan(uv,vec3(1.))))return 1.;
 vec2 px=1./vec2(textureSize(tex,0));float vis=0.;
 for(int x=0;x<2;x++)for(int y=0;y<2;y++)vis+=step(uv.z-.0013,texture(tex,uv.xy+(vec2(float(x),float(y))-.5)*px).r);
 return vis*.25;
}
float bridgeHeadVisibility(vec3 p,float x){if(bridgeMovingActive==0||p.z<27.||p.z>62.)return 1.;return x<0.?bridgeShadowPCF(bridgeShadow2,bridgeVP2,p):bridgeShadowPCF(bridgeShadow3,bridgeVP3,p);}
float bridgeLampVisibility(vec3 p,int i){return i==0?bridgeShadowPCF(bridgeShadow0,bridgeVP0,p):bridgeShadowPCF(bridgeShadow1,bridgeVP1,p);}
float bridgeLampFog(vec3 p,int i){vec3 d=(i==0?bridgeLamp0:bridgeLamp1)-p;if(d.y<=0.||d.y>8.)return 0.;float r=length(d.xz);return (1.-smoothstep(.25+d.y*.58,.5+d.y*.94,r))*exp(-d.y*.10)*bridgeLampVisibility(p,i);}
