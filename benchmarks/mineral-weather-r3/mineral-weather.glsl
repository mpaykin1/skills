// Fragment shader only. Inputs: preserved source base linear RGB; source
// roughness after original map; bind-space material coordinate; locally
// baked occlusion (0 = open); documented protected-area weight.
// Requires finite inputs. No additional texture reads, attributes or passes.
vec4 metaMineralWeather(vec3 warm,float originalRoughness,vec3 q,float localAO,float protect,float amount){
 float xi=sin(q.x*19.+q.z*12.+sin(q.y*9.));
 float zi=sin(q.z*24.-q.y*8.+sin(q.x*17.)*.7);
 float macro=.5+.5*xi*zi;
 float seamPhase=q.y*105.+q.x*8.+4.*xi+2.1*zi;
 float seamAA=clamp(fwidth(seamPhase),.015,1.8);
 float seam=(1.-smoothstep(.10,.22+seamAA,abs(sin(seamPhase))))*(1.-smoothstep(.35,1.8,seamAA));
 float mineralPatch=smoothstep(.34,.77,macro);
 float crease=clamp(localAO,0.,1.);
 float soot=clamp(.13+mineralPatch*.34+crease*.26+seam*.21,0.,.85);
 vec3 oxide=mix(vec3(.115,.080,.052),vec3(.36,.155,.061),mineralPatch);
 vec3 mineral=mix(warm,oxide,soot);
 if(amount<=0.||protect>=1.)return vec4(warm,originalRoughness);
 float blend=clamp(amount,0.,1.)*(1.-clamp(protect,0.,1.));
 float weatherRough=mix(.84,.99,clamp(.28+mineralPatch*.48+crease*.30+seam*.18,0.,1.));
 return vec4(mix(warm,mineral,blend),mix(originalRoughness,clamp(originalRoughness*weatherRough/.96,.04,1.),blend));
}
