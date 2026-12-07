
uniform sampler2D morphSdf,morphMemory;
uniform float morphCount;
uniform vec2 morphGrid;
float sampleSdf(float idx,vec2 p){
 if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return 0.;
 idx=clamp(idx,0.,morphCount-1.);
 return texture2D(morphSdf,vec2((idx+p.x)/morphCount,p.y)).r;
}
vec4 morphImage(vec2 uv){
 vec2 fragPx=uv*resolution,cellIndex=floor(fragPx/uCellSize);
 vec4 mem=texture2D(morphMemory,(cellIndex+.5)/morphGrid);
 float live=pow(max(l((cellIndex+.5)*uCellSize/resolution),0.),.57);
 float tone=pow(max(l(uv),0.),.48);
 float lum=mix(mem.r,live,smoothstep(.08,.36,abs(live-mem.r))*.65);
 vec2 local=fract(fragPx/uCellSize),pScaled=(local-.5)/.94+.5;
 float h=fract(sin(dot(mod(cellIndex,251.),vec2(12.9898,78.233)))*43758.5453);
 float base=clamp(pow(lum,.76)*9.+(h-.5)*.22,0.,8.999);
 float i=floor(base),f=fract(base),activity=mem.g,uMagnet=.76;
 float morphAmt = clamp(activity * 3.0, 0.0, 1.0);
 float blendZone = max(0.04, mix(1.0, 0.08, uMagnet));
 float tFade = smoothstep(0.0, blendZone, morphAmt);
 float snap = clamp((1.0 - tFade) * uMagnet, 0.0, 1.0);
 float snapped = smoothstep(0.5 - 0.12, 0.5 + 0.12, f);
 float fAdj = mix(f, snapped, snap);
 float dA=sampleSdf(i,pScaled),dB=sampleSdf(i+1.,pScaled);
 float d=mix(dA,dB,fAdj);
 float aa=max(.045,fwidth(d)*.5);
 float mask=smoothstep(.5-aa,.5+aa,d);
 float edge=smoothstep(.22,.58,mem.a);
 float ed=sampleSdf(10.+floor(mem.b*3.+.5),pScaled);
 mask=mix(mask,smoothstep(.5-aa,.5+aa,ed),edge);
 // Local SDF ink halo (not upstream 64-tap separate InkBleed pass).
 float halo=smoothstep(.26,.5,d)*(1.-mask)*.19;
 float ink=(mask+halo)*smoothstep(.09,.35,max(lum,live)+edge*.16);
 float shade=mix(tone*.58,max(tone*.58,.42+lum*.78),clamp(ink,0.,1.));
 return vec4(vec3(shade),1.);
}
