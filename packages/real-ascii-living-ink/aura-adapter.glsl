
vec4 auraImage(vec2 uv){
 vec2 px=uv*resolution,idx=floor(px/uCellSize),local=fract(px/uCellSize);
 vec4 edgeData=texture2D(morphMemory,(idx+.5)/morphGrid);
 float edgeMag=edgeData.r;
 float cellLum=pow(max(edgeData.b,0.),.51);
 float uEdgeWeight=.32,uContrast=1.18;
 float intensity = mix(cellLum, edgeMag, uEdgeWeight);
 intensity = clamp(intensity * uContrast, 0.0, 1.0);
 float base=intensity*9.;
 float charIndex=floor(base);
 float dA=sampleSdf(charIndex,local),dB=sampleSdf(min(9.,charIndex+1.),local);
 float dist=mix(dA,dB,fract(base));
 // Retain the directional glyphs from MORPH for pronounced edges.
 float theta=(edgeData.g-.5)*6.2831853;
 float sector=floor(mod(theta+3.14159265+.39269908,3.14159265)/.78539816);
 float e=sector==0.?1.:sector==1.?3.:sector==2.?0.:2.;
 float contour=sampleSdf(10.+e,local);
 float edgeWeight=smoothstep(.12,.68,edgeMag);
 float aa=max(.045,fwidth(dist)*.5);
 float glyphMask=mix(smoothstep(.5-aa,.5+aa,dist),smoothstep(.5-aa,.5+aa,contour),edgeWeight*.82);
 float tone=pow(max(l(uv),0.),.48);
 float floorTone=tone*.64;
 float visibility=smoothstep(.07,.33,max(cellLum,edgeMag*.58));
 float color=mix(floorTone,max(floorTone,.43+intensity*.64),glyphMask*visibility);
 return vec4(vec3(color),1.);
}
