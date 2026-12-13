/* All uniforms use the same clock/camera/placements as the existing composed hull shader.
   Submit an S15 proxy only in the additive pass, with DEPTH_TEST on, depthMask(false),
   blendFunc(ONE,ONE); restore opaque state afterwards. Shader returns preweighted emission. */
export const groupBPlasmaVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
uniform vec2 res;uniform float dist;uniform vec4 placement;uniform vec3 attitude;
out vec3 localJet;flat out vec3 jetEye;
vec3 jrx(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 jry(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
vec3 jrz(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
void main(){
 localJet=p;vec3 o=placement.xyz;float k=max(placement.w,.00001);
 vec3 w=o+k*jrz(jry(jrx(p,attitude.x),attitude.y),attitude.z);
 jetEye=jrx(jry(jrz(vec3(0,0,dist)-o,-attitude.z),-attitude.y),-attitude.x)/k;
 float z=dist-w.z;gl_Position=vec4(w.xy*2.15*min(res.x,res.y)/res,z-.4,z);
}`;
export const groupBPlasmaFS=`#version 300 es
precision highp float;
in vec3 localJet;flat in vec3 jetEye;uniform float time,thrust,quality;out vec4 frag;
void main(){
 // The mesh encloses an analytic volume. Only the entrance is shaded, never a lit polygon.
 bool eyeIn=all(greaterThan(jetEye,vec3(-7.1,-.93,-.93)))&&all(lessThan(jetEye,vec3(0.,.93,.93)));
 if(gl_FrontFacing==eyeIn)discard;
 float h=clamp(thrust,0.,1.);if(h<.001)discard;
 vec3 rd=normalize(localJet-jetEye),ir=mix(vec3(-1.),vec3(1.),greaterThanEqual(rd,vec3(0.)))/max(abs(rd),vec3(.00001));
 vec3 s0=(vec3(-7.1,-.93,-.93)-jetEye)*ir,s1=(vec3(0.,.93,.93)-jetEye)*ir;
 vec3 mi=min(s0,s1),ma=max(s0,s1);float start=max(0.,max(mi.x,max(mi.y,mi.z))),end=min(ma.x,min(ma.y,ma.z));if(end<=start)discard;
 int count=quality<.65?10:16;float ds=(end-start)/float(count),len=mix(3.45,6.90,h);
 vec3 color=vec3(0);
 for(int i=0;i<16;i++){
   if(i>=count)break;vec3 p=jetEye+rd*(start+(float(i)+.5)*ds);float u=-p.x/len;if(u<0.||u>=1.)continue;
   // Waves carry heat away from the socket. Turbulence starts at zero displacement at the lip.
   float ph=-p.x*3.8-time*6.5,travel=u*u;
   vec2 cen=travel*vec2(.087*sin(ph*.81)+.035*sin(ph*1.51),.067*sin(ph*.73+1.8)+.029*cos(ph*1.60));
   vec2 yz=p.yz-cen;float rr=length(yz),rShell=mix(.40,.65,u),rCore=mix(.335,.185,u);
   float wave=.82+.10*sin(ph+yz.y*6.)+.08*sin(ph*1.73+yz.x*11.);
   float edge=1.-smoothstep(.49,.91,rr);float tail=(1.-smoothstep(.60,1.,u))*exp(-1.40*u);
   float core=exp(-2.85*rr*rr/(rCore*rCore))*exp(-3.35*u),sheath=exp(-2.7*rr*rr/(rShell*rShell));
   float strands=.60+.40*sin(ph*.63+yz.x*13.+yz.y*8.+.53*sin(ph*.59));strands=mix(1.,strands,u*.76);
   // Two phase-shifted filaments give the fading sheath structure; their bend vanishes at the rim.
   vec2 f1=yz-vec2(.044+.11*u*sin(ph*.78),.06+.12*u*cos(ph*.64));
   vec2 f2=yz-vec2(-.057+.14*u*cos(ph*.71),-.046+.09*u*sin(ph*.69));
   float w=.004+.010*u,threads=exp(-dot(f1,f1)/w)+.74*exp(-dot(f2,f2)/(w*.82));
   float mouth=exp(-8.*u-7.*rr*rr/.12);
   color+=ds*h*edge*tail*wave*(vec3(4.45,4.86,5.1)*core+vec3(.028,.60,1.54)*sheath*strands+vec3(.18,.75,1.45)*threads+vec3(3.5,3.8,4.)*mouth);
 }
 if(max(color.r,max(color.g,color.b))<.00025)discard;frag=vec4(1.-exp(-color*1.25),0.);
}`;
// Distinct engine program. Preserve the original hull BRDF for all four opaque metal material roles;
// change ONLY the recessed lamp, and allow the brightest part to approach white at high thrust.
export function groupBEngineFS(hullFS){
 const needle='if(material==4){frag=vec4(vec3(.23,.62,.95)*(.85+.15*sin(time*.5+pos.x*2.)),1);return;}';
 const key='uniform vec3 tint;';if(!hullFS.includes(needle)||!hullFS.includes(key))throw Error('S14: unexpected hull shader; review before building');
 return hullFS.replace(key,key+'uniform float thrust;').replace(needle,'if(material==4){float r=length(pos.yz)/.38,h=clamp(thrust,0.,1.),s=1.-smoothstep(.12,.99,r),f=.975+.025*sin(time*4.);vec3 c=mix(vec3(.021,.20,.47),vec3(.82,.96,1.),s);frag=vec4(c*mix(.055,1.,h)*f,1.);return;}');
}
export function groupBThrottle(t,phase=0){return .78+.16*Math.sin(t*.63+phase)+.05*Math.sin(t*1.83+phase*.7)}
