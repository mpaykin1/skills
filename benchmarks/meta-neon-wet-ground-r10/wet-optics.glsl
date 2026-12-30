// FastNoiseLite-generated single-channel transport mask. Geometric receiver is original terrain only.
// Reuse R9 planar color, emission and depth with one parallax correction for
// the actual receiver-height reflected ray. This is an approximate, depth-gated
// reprojection of the existing y=0 mirror, not a second exact planar render.
bool insideWetUV(vec2 p){return all(greaterThan(p,vec2(.008)))&&all(lessThan(p,vec2(.992)));}
vec2 wetProject(vec3 p){vec4 v=reflectionVP*vec4(p,1.);return v.w>.001?v.xy/v.w*.5+.5:vec2(-2.);}
vec3 wetUnproject(vec2 uv,float dep){vec4 v=wetInvVP*vec4(uv*2.-1.,dep*2.-1.,1.);return v.xyz/max(abs(v.w),.000001)*sign(v.w);}
float terrainWetCoverage(vec3 p,vec3 geomN){vec2 u=(p.xz+80.)/160.;float mask=texture(wetMaskTex,u).r;float edge=1.-smoothstep(65.,78.,max(abs(p.x),abs(p.z)));return smoothstep(.49,.73,mask)*smoothstep(.91,.985,geomN.y)*(1.-smoothstep(-.165,-.09,p.y))*edge;}
void sampleWetGround(vec3 p,vec3 V,vec3 geomN,float wet,inout vec3 c,inout vec3 reflectedGlow,inout float rough){
 vec3 up=vec3(0,1,0),R=reflect(-V,up);vec2 uv0=wetProject(p),uv=uv0;
 vec3 refl=linearize(skyWorld(R,p,time));vec3 glow=vec3(0.);float confidence=0.;
 if(insideWetUV(uv0)&&R.y>.001){
   float d0=texture(wetMirrorDepth,uv0).r;
   if(d0<.99995){vec3 q0=wetUnproject(uv0,d0);float along=dot(q0-p,R);
     if(along>.05){vec2 uv1=wetProject(p+R*along);
       if(insideWetUV(uv1)){float d1=texture(wetMirrorDepth,uv1).r;
         if(d1<.99995){vec3 q1=wetUnproject(uv1,d1);float len=dot(q1-p,R);
           float miss=length(q1-p-R*len);confidence=(1.-smoothstep(.12+len*.006,.62+len*.014,miss))*step(.05,len);uv=uv1;
         }
       }
     }
   }
   vec2 micro=vec2(noise(p.xz*6.4+time*.14),noise(p.zx*5.7-time*.10))-.5;
   vec2 du=micro*mix(.0022,.0008,wet),pixel=1./vec2(textureSize(reflectionImage,0));
   if(insideWetUV(uv+du)){
     // Use the depth-gated corrected sample when valid. A low-confidence fallback
     // at disocclusion is attenuated, never a strong erroneous neon duplicate.
     vec3 col=linearize(texture(reflectionImage,uv+du).rgb);
     if(confidence>0.){
      vec3 blur=linearize(texture(reflectionImage,uv+du+vec2(pixel.x,-pixel.y)*1.1).rgb);
      refl=mix(refl,mix(col,blur,.15*(1.-wet)),confidence);
      if(bloomMode>.5&&bloomReflected>.5&&neonEnabled>.5)glow=texture(reflectEmission,uv+du).rgb*confidence;
     }else{
      refl=mix(refl,linearize(texture(reflectionImage,uv0).rgb),.22);
      if(bloomMode>.5&&bloomReflected>.5&&neonEnabled>.5)glow=texture(reflectEmission,uv0).rgb*.15;
     }
   }
 }
 // Schlick water F0 = ((1.333-1)/(1.333+1))^2. Thin wet film, not opaque flood.
 float F=.02037+.97963*pow(1.-max(0.,dot(up,V)),5.);
 float amount=wet*F*.96;
 // Resolve actual HDR sign radiance instead of adding it twice to tonemapped mirror color.
 // Only existing emission at the reprojected sample may lift the reflected radiance.
 refl=max(refl,glow*.90);
 c=mix(c*(1.-.16*wet),refl,amount);
 reflectedGlow+=glow*amount;rough=mix(rough,.28,wet);
}
