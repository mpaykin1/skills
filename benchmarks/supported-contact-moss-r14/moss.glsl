// Surface-only moss on the actual supported seam; no geometry or extra draw.
// The source profile is in local pillar units. Moss stops at the real floor,
// and retreats toward the exposed centre of each panel.
float supportMossAmount=0.;
if(artMossEnabled==1 && artMossSupported==1 && artGroundMode==1 && artClass==1 && vGroundSide>=0){
 int k0=vGroundSide*8;float u0=clamp(vGroundUY.x,0.,1.);
 float floorY=artGroundProfile[k0].y;
 for(int k=0;k<7;k++){
  vec2 A=artGroundProfile[k0+k],B=artGroundProfile[k0+k+1];
  if(B.x>A.x&&u0>=A.x&&u0<=B.x){floorY=mix(A.y,B.y,clamp((u0-A.x)/(B.x-A.x),0.,1.));break;}
 }
 float h=vGroundUY.y-floorY;
 // Moisture is an artistic contact/shade proxy, not simulated hydrology.
 if(h>=0.&&h<.48){
   vec2 pp=vec2(dot(vP.xz,vec2(.71,.49)),vP.y);
   float ff=max(length(dFdx(pp)),length(dFdy(pp)));
   float corner=1.-smoothstep(.10,.42,min(u0,1.-u0));
   float shade=1.-max(0.,dot(n,normalize(vec3(-.4,.85,.25))));
   vec3 colony=stoneBand(pp,ff,vec2(7.5,8.5),733u);
   vec3 bunch=stoneBand(pp,ff,vec2(24.,27.),739u);
   float cap=.07+.20*corner+.07*shade+.13*colony.x;
   float shape=1.-smoothstep(cap-.035,cap+.045,h);
   float coverage=smoothstep(-.27,.04,colony.x+.23*corner+.08*shade);
   supportMossAmount=clamp(shape*coverage,0.,1.);
   vec3 dark=vec3(.045,.115,.040),lightMoss=vec3(.19,.31,.085);
   vec3 moss=mix(dark,lightMoss,clamp(.48+.9*colony.x+.55*bunch.x,0.,1.));
   stoneColor=mix(stoneColor,moss,supportMossAmount*.87);
   vec3 tangent=normalize(vec3(n.z,0.,-n.x));
   vec2 relief=clamp(colony.yz*.003+bunch.yz*.0018,vec2(-.14),vec2(.14));
   n=normalize(n-supportMossAmount*(tangent*relief.x+vec3(0.,relief.y,0.)));
 }
}
