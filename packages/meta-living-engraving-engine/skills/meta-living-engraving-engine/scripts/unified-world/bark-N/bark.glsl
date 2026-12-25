// Path-local continuous grain: cyclic radial coordinates plus actual arclength.
// Periodic angular seam is absent; noise is not a repeated image/UV atlas.
varying vec3 barkP;
uniform float barkEnabled;
float barkNoise(vec3 p){return soilNoise(p);}
float groove(float v,float w){return 1.-smoothstep(w,w*3.6,abs(v-.50));}
vec3 surfaceBump(vec3 n,vec3 pos,float h,float scale){
 vec3 dx=dFdx(pos),dy=dFdy(pos),rx=cross(dy,n),ry=cross(n,dx);
 float det=dot(dx,rx);vec3 grad=(rx*dFdx(h)+ry*dFdy(h))*sign(det)/max(abs(det),1e-8);
 grad=clamp(grad,vec3(-1.9),vec3(1.9));return normalize(n-grad*scale);
}
void barkResponse(vec3 P,vec3 n,out vec3 color,out vec3 normal,out float rough,out float cavity){
 float d=length(cameraPosition-vp),near=1.-smoothstep(18.,32.,d);
 vec3 a=P*vec3(1.7,1.7,.29);
 vec2 twist=vec2(barkNoise(a+vec3(1.3,7.1,2.9)),barkNoise(a+vec3(8.9,.4,4.1)))-.5;
 vec3 q=vec3(P.xy+twist*.24,P.z);
 float broad=barkNoise(q*vec3(3.8,3.8,.40));
 float slab=barkNoise(q*vec3(8.1,8.1,.93)+vec3(5.2,1.8,2.3));
 float f1=groove(slab,.037),f2=0.,fine=.5,flakes=0.;float plate=barkNoise(q*vec3(5.3,5.3,2.9)+vec3(2.3,8.7,4.9));float crossCut=groove(plate,.024)*smoothstep(.32,.68,broad);
 float h=.037*(broad-.5)+.025*(slab-.5)-.021*f1-.016*crossCut;
 if(near>.001){
  vec3 w=q+vec3(.06*twist,0.);
  float fineFoot=max(length(dFdx(w.xy)),length(dFdy(w.xy)));
  float fineAA=1.-smoothstep(.015,.060,fineFoot);
  float f=barkNoise(w*vec3(24.,24.,2.4)+vec3(12.,3.,1.));
  float m=barkNoise(w*vec3(15.,15.,5.1)+vec3(3.,7.,11.));
  f2=groove(f,.028)*fineAA;fine=barkNoise(w*vec3(40.,40.,7.7));flakes=smoothstep(.58,.86,m)*(1.-.75*f1)*fineAA;
  h+=near*fineAA*(.010*(m-.5)+.005*(fine-.5)-.009*f2+.007*flakes);
 }
 normal=surfaceBump(n,vp,h,near*.68+.25);
 cavity=clamp(f1*.56+crossCut*.45+f2*near*.26,0.,.87);
 float wet=smoothstep(.52,.81,barkNoise(P*vec3(2.6,2.6,.43)+vec3(21.,5.,6.)))*(.55+.45*broad);
 vec3 dry=mix(vec3(.041,.032,.047),vec3(.121,.087,.098),broad*.58+slab*.42);
 color=dry*(1.-.63*cavity)*(1.-.22*wet)+vec3(.033,.020,.025)*flakes*near+vec3(.017,.012,.015)*smoothstep(.69,.88,plate)*(1.-crossCut)*(.5+near*.5);
 rough=mix(.92,.47,wet);
}
