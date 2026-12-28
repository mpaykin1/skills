import {buildWaterLightVisibility,selectTransmittedLamp,selectTransmittedLampArea} from './sol-water-light.mjs';
import {buildWaterContact} from './sol-water-contact.mjs';
// A02 original depth-aware calm rain-flooded basin. Three r160 Reflector remains the optical source.
// Actual below-water color/depth prior to blending, common clock driving geometry and normal.
export function createFloodWater(T,Reflector,scene,renderer,root,opts){
 const level=.225,near=opts.camera.near,far=opts.camera.far,V=(x,y,z)=>new T.Vector3(x,y,z);
 const waterState={model:'STD09 natural aperiodic gravity-capillary waves, depth-constrained Snell screen refraction',level,transmission:true,reflection:true,rain:true,moonGlint:true,impact:false,transmissionSamples:[],reflectionSamples:[],transmissionRenders:0,reflectionRenders:0,depthTarget:null,reflectionTarget:{width:640,height:640,approxRGBA16FBytes:640*640*8,approxDepthBytes:640*640*4,scope:'attachment byte estimate only, not measured GPU allocation'},submergedDrawMeshes:0};
 // Read the live object transforms before batching so open spans and distinct solids remain distinct.
 const contact=buildWaterContact(T,root,level);
 waterState.contact=contact.receipt;
 // The opaque lower wall fully occludes the direct lamp at water height.
 // Reuse the existing transmitting pane as the secondary areal emitter.
 const windowLight=selectTransmittedLamp(T,opts.kiosk,opts.glazing,opts.reflectionGuide,opts.lampPosition);
 const areaSource=selectTransmittedLampArea(T,opts.kiosk,opts.glazing,opts.lampPosition,8);
 const visibility=buildWaterLightVisibility(T,root,level,windowLight.point,opts.moonPosition,opts.lampFixture,areaSource);
 const area=visibility.area,areaEnabled=!!area&&!new URLSearchParams(location.search).has('area-lamp-base');
 const metricMirrorEnabled=!new URLSearchParams(location.search).has('mirror-metric-base');
 waterState.mirrorMetricDepthEnabled=metricMirrorEnabled;
 waterState.mirrorMetricDepth={method:'actual oblique reflector inverse projection; opaque receiver depth only, not transparent pane surface',enabled:metricMirrorEnabled};
 waterState.areaLampEnabled=areaEnabled;
 waterState.areaLamp=area?.receipt??areaSource.receipt;
 const areaDummy=new T.DataTexture(new Uint8Array(4),1,1,T.RGBAFormat);areaDummy.needsUpdate=true;
 const areaPoints=Array.from({length:8},(_,i)=>{let c=area?.clusters[i];return c?new T.Vector4(c.point.x,c.point.y,c.point.z,c.weight):new T.Vector4();});
 waterState.transmittedLamp={...windowLight,point:windowLight.point.toArray()};
 waterState.visibility=visibility.receipt;
 const rects=opts.contacts.map(o=>{const b=new T.Box3().setFromObject(o);return new T.Vector4(b.min.x,b.min.z,b.max.x,b.max.z)}).slice(0,8);
 while(rects.length<8)rects.push(new T.Vector4(400,400,401,401));
 const uniforms={color:{value:new T.Color(0x102029)},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},time:{value:0},
 tBelow:{value:null},tBelowDepth:{value:null},screenSize:{value:new T.Vector2(844,490)},nearFar:{value:new T.Vector2(near,far)},stdProjection:{value:new T.Matrix4()},sourceWarm:{value:1},sourceCold:{value:1},
 solWater:{value:1},depthFilter:{value:1},useIncident:{value:1},solContact:{value:contact.texture},solOrigin:{value:new T.Vector2(...contact.origin)},
 solSpan:{value:new T.Vector2(...contact.span)},solSwell:{value:contact.swell},
 incidentLight:{value:visibility.texture},incidentOrigin:{value:new T.Vector2(...visibility.origin)},
 areaLamp:{value:areaEnabled?1:0},areaPoints:{value:areaPoints},
 areaVis0:{value:area?.visible[0]??areaDummy},areaVis1:{value:area?.visible[1]??areaDummy},
 areaClear0:{value:area?.clear[0]??areaDummy},areaClear1:{value:area?.clear[1]??areaDummy},
 areaOrigin:{value:new T.Vector2(...(area?.origin??[0,0]))},areaSpan:{value:new T.Vector2(...(area?.span??[1,1]))},
 incidentSpan:{value:new T.Vector2(...visibility.span)},reflectedDepth:{value:null},mirrorSize:{value:new T.Vector2(640,640)},reflectionLamp:{value:1},reflectionMoon:{value:1},
 mirrorMetricDepth:{value:metricMirrorEnabled?1:0},mirrorInvProjection:{value:new T.Matrix4()},
 debugMode:{value:0},useReflection:{value:1},useTransmission:{value:1},rainEnabled:{value:1},moonGlint:{value:1},contactRects:{value:rects},
 transmittedLampPosition:{value:windowLight.point},lampPosition:{value:opts.lampPosition.clone()},moonPosition:{value:opts.moonPosition.clone()},waterLevel:{value:level},impact:{value:new T.Vector4(0,0,-100,0)}};
 // Same low-band field in vertex and pixel. World XZ, real meters, finite depth ~0.18m.
 const low=`
 uniform float solWater,solSwell; uniform sampler2D solContact; uniform vec2 solOrigin,solSpan;
 float signedShore(vec2 p,float wave){
   vec2 uv=(p-solOrigin)/solSpan;
   if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 2.;
   vec3 s=(texture2D(solContact,uv).rgb-.5)*4.;
   float f=clamp(wave/solSwell,-1.,1.);
   return f<0.?mix(s.g,s.r,-f):mix(s.g,s.b,f);
 }
 uniform float time; uniform vec4 contactRects[8];uniform float rainEnabled;uniform vec4 impact;
 float contactD(vec2 p){float d=10.;for(int j=0;j<8;j++){vec4 q=contactRects[j];vec2 a=max(max(q.xy-p,p-q.zw),vec2(0.));d=min(d,length(a));}return d;}
 float contactAtt(vec2 p){return .22+.78*smoothstep(.035,.78,contactD(p));}
 // Smooth world-space aperiodic packet envelopes; no tile or screen-space repeat.
 float wh12(vec2 q){return fract(sin(dot(q,vec2(103.7,299.1)))*43758.5453);}
 float wn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(wh12(i),wh12(i+vec2(1.,0.)),f.x),mix(wh12(i+vec2(0.,1.)),wh12(i+1.),f.x),f.y);}
 vec2 warpWater(vec2 p){return p+vec2(.36*(wn(p*.29+vec2(11.,3.))-.5),.26*(wn(p*.34+vec2(-7.,19.))-.5));}
 float packet(vec2 p,vec2 d,float k,float omega,float phase,float a,float e){return a*e*sin(dot(p,d)*k-time*omega+phase);}
 vec2 packetSlope(vec2 p,vec2 d,float k,float omega,float phase,float a,float e){return a*e*k*d*cos(dot(p,d)*k-time*omega+phase);}
 float inheritedWave(vec2 p){vec2 q=warpWater(p);float a=.55+.45*wn(p*.61+5.),b=.51+.49*wn(p*.49-17.);return contactAtt(p)*(
 packet(q,vec2(.29,.957),3.91,5.08,.71,.0039,a)+packet(q,vec2(-.61,.792),5.63,6.45,2.4,.0027,b)+
 packet(q,vec2(.86,.51),8.27,8.90,-1.65,.0019,a)+packet(q,vec2(-.91,.414),11.4,10.42,4.3,.0012,b)+
 packet(q,vec2(.48,-.877),15.31,12.25,.32,.0008,.70));}
 vec2 inheritedSlope(vec2 p){vec2 q=warpWater(p);float a=.55+.45*wn(p*.61+5.),b=.51+.49*wn(p*.49-17.);return
 packetSlope(q,vec2(.29,.957),3.91,5.08,.71,.0039,a)+packetSlope(q,vec2(-.61,.792),5.63,6.45,2.4,.0027,b)+
 packetSlope(q,vec2(.86,.51),8.27,8.90,-1.65,.0019,a)+packetSlope(q,vec2(-.91,.414),11.4,10.42,4.3,.0012,b)+
 packetSlope(q,vec2(.48,-.877),15.31,12.25,.32,.0008,.70);}
 float openFetch(vec2 q,float shore){
   float shield=signedShore(q-vec2(.17,.67),0.);
   return smoothstep(.18,1.65,shore)*mix(.55,1.,smoothstep(-.02,.66,shield));
 }
 float swellWave(vec2 p,float shore){
   vec2 q=warpWater(p);
   float f=openFetch(p,shore);
   float a=.57+.43*wn(p*.32+vec2(12.1,8.));
   return f*(packet(q,vec2(.16,.987),2.47,3.83,.17,.0028,a)+
     packet(q,vec2(-.42,.907),3.18,4.52,1.92,.0017,1.)+
     packet(q,vec2(.58,.815),4.71,5.92,-.81,.0011,a));
 }
 float surfaceWave(vec2 p){
   if(solWater<.5)return inheritedWave(p);
   float shore=signedShore(p,0.);
   float edge=smoothstep(-.015,.42,shore);
   float distanceToBank=max(0.,shore);
   float backWave=.00065*smoothstep(.025,.14,distanceToBank)*exp(-2.9*distanceToBank)*
     sin(distanceToBank*11.4-time*9.7+wn(p*.72+vec2(7.1,2.4))*2.8);
   return inheritedWave(p)*(.23+.77*edge) + swellWave(p,shore) + backWave;
 }

 `;
 const shader={name:'Depth-resolved actual floodwater with Fresnel and local rain',uniforms,vertexShader:low+`
 uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 wp;varying float vd;
 void main(){vec3 q=position;vec3 wr=(modelMatrix*vec4(q,1.)).xyz;q.z+=surfaceWave(wr.xz);wp=(modelMatrix*vec4(q,1.)).xyz;vec4 v=modelViewMatrix*vec4(q,1.);vd=-v.z;vUv=textureMatrix*vec4(q,1.0);gl_Position=projectionMatrix*v;}
 `,fragmentShader:low+`
 uniform vec3 color;uniform sampler2D tDiffuse,tBelow,tBelowDepth,reflectedDepth; uniform vec2 mirrorSize;uniform vec2 screenSize,nearFar;uniform mat4 stdProjection;
 uniform float mirrorMetricDepth;uniform mat4 mirrorInvProjection;
 uniform sampler2D incidentLight; uniform vec2 incidentOrigin,incidentSpan;
 uniform float areaLamp;uniform vec4 areaPoints[8];
 uniform sampler2D areaVis0,areaVis1,areaClear0,areaClear1;uniform vec2 areaOrigin,areaSpan;
 uniform float reflectionLamp,reflectionMoon,depthFilter,useIncident,sourceWarm,sourceCold,useReflection,useTransmission,moonGlint,waterLevel,debugMode;uniform vec3 lampPosition,moonPosition,transmittedLampPosition;
 varying vec4 vUv;varying vec3 wp;varying float vd;
 float h12(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1.,0.)),f.x),mix(h12(i+vec2(0.,1.)),h12(i+1.),f.x),f.y);}
 // Randomized world-cell rainfall, events have a finite lifetime and expanding physical front.
 float rainField(vec2 p){vec2 cell=p*2.7,i=floor(cell),f=fract(cell);float result=0.;float scale=2.7;
 for(int j=0;j<=1;j++)for(int k=0;k<=1;k++){vec2 off=vec2(float(j)*(f.x<.5?-1.:1.),float(k)*(f.y<.5?-1.:1.)),id=i+off;float seed=h12(id+vec2(31.7,14.2));vec2 c=vec2(h12(id+7.),h12(id-12.));float period=1.3+seed*1.8;float age=mod(time+h12(id+17.)*period,period);float speed=.32+.24*h12(id+51.);
 float dist=length(f-off-c)/scale;float delta=dist-speed*age;float width=.019+.010*seed;
 float env=exp(-pow(delta/width,2.)-age*3.2)*smoothstep(0.,.055,age)*(1.-smoothstep(.49,.78,age));
 // Closed canopy reduces freely falling rain; sparse roof drips remain and open front receives showers.
 float roofCover=(p.y>-23.&&p.y<7.&&p.x>-4.1&&p.x<7.1)?.34:1.;
 result+=.0011*env*cos(delta*115.)*step(.37,seed)*roofCover;}
 return result*rainEnabled*contactAtt(p);
 }
 float pointImpact(vec2 p){float age=time-impact.z;float r=length(p-impact.xy);float front=r-.45*age;float a=exp(-pow(front/.028,2.)-max(0.,age)*2.5)*smoothstep(0.,.045,age)*(1.-smoothstep(.7,1.,age));return impact.w*.0025*a*cos(front*125.);}
 vec2 rainSlope(vec2 p){vec2 cell=p*2.7,i=floor(cell),f=fract(cell);vec2 g=vec2(0.);
 for(int j=0;j<=1;j++)for(int k=0;k<=1;k++){vec2 off=vec2(float(j)*(f.x<.5?-1.:1.),float(k)*(f.y<.5?-1.:1.)),id=i+off;float seed=h12(id+vec2(31.7,14.2));vec2 c=vec2(h12(id+7.),h12(id-12.)),delta2=(f-off-c)/2.7;float dist=length(delta2),period=1.3+seed*1.8,age=mod(time+h12(id+17.)*period,period),speed=.32+.24*h12(id+51.),delta=dist-speed*age,width=.019+.010*seed;
 float env=exp(-pow(delta/width,2.)-age*3.2)*smoothstep(0.,.055,age)*(1.-smoothstep(.49,.78,age));float roofCover=(p.y>-23.&&p.y<7.&&p.x>-4.1&&p.x<7.1)?.34:1.;
 float deriv=.0011*env*(-2.*delta/(width*width)*cos(delta*115.)-115.*sin(delta*115.))*step(.37,seed)*roofCover;g+=delta2/max(dist,.001)*deriv;}
 return g*rainEnabled;
 }
 float waveAA(float k,float footprint){return 1.-smoothstep(.82,2.65,k*footprint);}
 vec2 slope(vec2 p,float shore){float att=contactAtt(p),footprint=max(length(dFdx(p)),length(dFdy(p)));vec2 q=warpWater(p),longG=inheritedSlope(p),g=longG;
 // Independent, directional gravity-capillary packet bands, each with different local phase/amplitude.
 // Slow envelope derivative neglected; no claim full fluid solver.
 float e0=.42+.58*noise2(p*.77+vec2(5.1,-6.2)),e1=.42+.58*noise2(p*.93+vec2(-10.,13.));
 float e2=.40+.60*noise2(p*1.27+vec2(3.,23.)),phase=2.2*noise2(p*.51+13.);
 g+=packetSlope(q,vec2(.12,.993),22.7,15.12,phase,.00110,e0*waveAA(22.7,footprint));
 g+=packetSlope(q,vec2(.48,.877),31.4,17.82,2.71-phase*.7,.00089,e1*waveAA(31.4,footprint));
 g+=packetSlope(q,vec2(-.34,.940),37.9,19.42,4.18+phase*.4,.00075,e2*waveAA(37.9,footprint));
 g+=packetSlope(q,vec2(.84,.543),47.2,21.84,-1.30+phase,.00055,e0*waveAA(47.2,footprint));
 g+=packetSlope(q,vec2(-.73,.684),58.6,24.34,.75-phase*.37,.00047,e1*waveAA(58.6,footprint));
 g+=packetSlope(q,vec2(.35,-.937),71.1,27.13,3.4+phase*.6,.00032,e2*waveAA(71.1,footprint));
 g+=packetSlope(q,vec2(-.52,-.854),87.9,30.36,-2.1+phase*.3,.00022,e0*waveAA(87.9,footprint));
 g+=rainSlope(p)*(.96*waveAA(73.,footprint));vec2 delta=p-impact.xy;float r=length(delta),age=time-impact.z,front=r-.45*age,env=exp(-pow(front/.028,2.)-max(0.,age)*2.5)*smoothstep(0.,.045,age)*(1.-smoothstep(.7,1.,age));g+=delta/max(.001,r)*impact.w*.0025*env*(-2.*front/(.028*.028)*cos(front*125.)-125.*sin(front*125.));if(solWater<.5)return g*att;
   // Analytical spatial slopes of the same waves; slow noise envelopes are locally constant.
   const float stepM=.08333333;
   vec2 dk=vec2(signedShore(p+vec2(stepM,0.),0.)-signedShore(p-vec2(stepM,0.),0.),
     signedShore(p+vec2(0.,stepM),0.)-signedShore(p-vec2(0.,stepM),0.)) / (2.*stepM);
   float s0=max(0.,signedShore(p,0.));
   float edge=smoothstep(-.015,.42,s0);
   float fraction=clamp((s0+.015)/.435,0.,1.);
   float fetch=openFetch(p,s0);
   float a=.57+.43*wn(p*.32+vec2(12.1,8.));
   vec2 swell=fetch*(packetSlope(q,vec2(.16,.987),2.47,3.83,.17,.0028,a)+
     packetSlope(q,vec2(-.42,.907),3.18,4.52,1.92,.0017,1.)+
     packetSlope(q,vec2(.58,.815),4.71,5.92,-.81,.0011,a));
   float bankPhase=s0*11.4-time*9.7+wn(p*.72+vec2(7.1,2.4))*2.8;
   float bankAmp=.00065*smoothstep(.025,.14,s0)*exp(-2.9*s0);
   vec2 bank=dk*bankAmp*(11.4*cos(bankPhase)-2.9*sin(bankPhase));
   vec2 damping=dk*inheritedWave(p)*.77*6.*fraction*(1.-fraction)/.435;
   // Keep the inherited physically sourced capillary/rain-band energy on open water.
   // Attenuation occurs only at the actual SDF boundary, never by an image-space strip.
   vec2 microBands=(g-longG)*smoothstep(.012,.19,shore);
   // inheritedWave already includes legacy contactAtt; use its derivative factor here too.
   return longG*att*(.23+.77*edge)+damping+swell+bank+microBands;
 }
  float linDepth(float d){return nearFar.x*nearFar.y/(nearFar.y-(nearFar.y-nearFar.x)*d);}
 vec3 validSample(sampler2D sm,vec2 uv,vec3 fallback){float use=step(.001,uv.x)*step(uv.x,.999)*step(.001,uv.y)*step(uv.y,.999);return mix(fallback,texture2D(sm,clamp(uv,.001,.999)).rgb,use);}
 float mirrorViewDepth(vec2 uv){
   vec2 q=clamp(uv,.001,.999);float d=texture2D(reflectedDepth,q).x;
   // Exact inherited proxy when feature OFF. Cleared depth has no finite
   // opaque receiver: retain the original far sentinel, not a fabricated plane.
   float legacy=linDepth(d);
   if(mirrorMetricDepth<.5||d>=1.)return legacy;
   // Reflector applies an oblique near clip to the projection. The usual
   // near/far scalar inverse is not metric; reconstruct actual view-space z.
   // The depth texture is nearest-filtered. Unproject the actual sampled
   // texel center instead of the caller's subtexel coordinate.
   vec2 depthUv=(floor(q*mirrorSize)+.5)/mirrorSize;
   vec4 view=mirrorInvProjection*vec4(depthUv*2.-1.,d*2.-1.,1.);
   if(abs(view.w)<1e-8)return legacy;
   float metric=-view.z/view.w;
   return metric>0.&&metric<1e6?metric:legacy;
 }
 float mirrorTap(vec2 q,float centerDepth){
   float tapDepth=mirrorViewDepth(q);
   // Same inherited thresholds, source-independent normalized weights.
   // Depth texture contains the opaque receiver, not transparent emissive pane depth.
   float delta=abs(tapDepth-centerDepth)/max(.1,centerDepth);
   return 1.-.91*smoothstep(.025,.19,delta);
 }
 // The weighted angular power maps contain actual per-pane sampled outward
 // radiance and occlusion (0..2 normalized Lambertian distribution). They
 // are independent of reflected camera and always share the same local source.
 float areaChannel(vec4 a,vec4 b,int k){
   if(k==0)return a.r;if(k==1)return a.g;if(k==2)return a.b;if(k==3)return a.a;
   if(k==4)return b.r;if(k==5)return b.g;if(k==6)return b.b;return b.a;
 }
 float finiteGlazingLocal(vec3 V,vec3 N,vec2 p){
   vec2 uv=(p-areaOrigin)/areaSpan;
   if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;
   vec4 av=mix(texture2D(areaClear0,uv),texture2D(areaVis0,uv),useIncident);
   vec4 bv=mix(texture2D(areaClear1,uv),texture2D(areaVis1,uv),useIncident);
   float total=0.;
   for(int k=0;k<8;k++){
     float w=areaPoints[k].w;float incident=2.*areaChannel(av,bv,k);
     if(w>0.&&incident>0.){
       vec3 ld=areaPoints[k].xyz-wp;float ld2=max(.16,dot(ld,ld));vec3 ll=normalize(ld),hl=normalize(ll+V);
       vec2 along=normalize(ld.xz+vec2(1e-7,0.)),crossAxis=vec2(-along.y,along.x);
       vec2 lp=vec2(dot(p,crossAxis)*8.7,dot(p,along)*25.3);
       float lo=noise2(lp+vec2(.65*noise2(p*1.29),.4*noise2(p*.94))+vec2(-time*.13,time*.08));
       float gate=smoothstep(.38,.88,lo)*(.64+.36*noise2(p*vec2(19.,23.)-8.2));
       vec3 tangent=hl-N*dot(N,hl);float lx=dot(tangent.xz,crossAxis),ly=dot(tangent.xz,along);
       // The original R2 anisotropic source lobe, attenuation and breakup;
       // total emitter weights are 1 before visibility. No extra light gain.
       total+=w*incident*exp(-.5*pow(lx/.084,2.)-.5*pow(ly/.270,2.))/(1.+ld2*.18)*gate*pow(max(0.,dot(N,hl)),5.);
     }
   }
   return total;
 }
 void main(){
 vec2 p=wp.xz,sp=gl_FragCoord.xy/screenSize;
 float shore=2.;
 if(solWater>.5){
   shore=signedShore(p,wp.y-waterLevel);
   if(shore<.004)discard;
 }
 vec3 V=normalize(cameraPosition-wp),I=-V;
 // The actual depth receiver establishes local geometric thickness before estimating refracted path.
 float rayScale=clamp(vd/max(.02,length(cameraPosition-wp)),.18,1.);
 float d0=linDepth(texture2D(tBelowDepth,clamp(sp,.001,.999)).x),path0=clamp((d0-vd)/rayScale,.015,3.5);
 float verticalDepth=clamp(path0*abs(I.y),.018,.86);
 float depthDamp=.52+.48*smoothstep(.035,.17,verticalDepth);
 vec2 grad=slope(p,shore)*depthDamp;
 vec3 N=normalize(vec3(-grad.x,1.,-grad.y));float nv=max(.0,dot(N,V));float fresnel=.02037+.97963*pow(1.-nv,5.);
 vec2 camX=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])),camZ=vec2(-camX.y,camX.x);
 vec2 projectedGrad=vec2(dot(grad,camX),dot(grad,camZ));float rough=.082+.095*noise2(p*.81)+.033*(1.-contactAtt(p));
 vec2 ruv=vUv.xy/vUv.w+vec2(-projectedGrad.x,projectedGrad.y)*.015;
 if(solWater>.5){
   float boundary=1.-smoothstep(.045,.85,shore);
   // Only the true contact edge gets extra roughness. Preserve inherited open-water
   // anisotropic reflection distortion and material-dependent footprint.
   rough=clamp(rough+boundary*(.015+.010*smoothstep(.07,.24,length(grad))),.07,.26);
 }
 // Short irregular anisotropic real planar-reflection footprint, smaller than R5's broad smearing.
 float spread=rough*(.008+.020*fresnel);float j=.76+.48*noise2(p*vec2(7.3,11.7)+11.);vec3 base=vec3(.020,.037,.042),R;
 if(solWater>.5 && depthFilter>.5 && useReflection>.5){
   float centerDepth=mirrorViewDepth(ruv);
   // Reuse the four actual inherited anisotropic taps, only reject samples across
   // reflected depth jumps. On uniform depth the weights/footprint equal the old path.
   vec2 qa=ruv+vec2(.32,1.1)*spread*j;
   vec2 qb=ruv-vec2(.41,1.0)*spread*j;
   vec2 qc=ruv+vec2(-.14,1.8)*spread*j;
   vec2 qd=ruv+vec2(.15,-1.65)*spread*j;
   float wa=.16*mirrorTap(qa,centerDepth),wb=.16*mirrorTap(qb,centerDepth);
   float wc=.10*mirrorTap(qc,centerDepth),wd=.10*mirrorTap(qd,centerDepth);
   R=(validSample(tDiffuse,ruv,base)*.48+validSample(tDiffuse,qa,base)*wa+
     validSample(tDiffuse,qb,base)*wb+validSample(tDiffuse,qc,base)*wc+
     validSample(tDiffuse,qd,base)*wd)/(.48+wa+wb+wc+wd);
 }else{
   R=validSample(tDiffuse,ruv,base)*.48;
   R+=validSample(tDiffuse,ruv+vec2(.32,1.1)*spread*j,base)*.16;
   R+=validSample(tDiffuse,ruv-vec2(.41,1.0)*spread*j,base)*.16;
   R+=validSample(tDiffuse,ruv+vec2(-.14,1.8)*spread*j,base)*.10;
   R+=validSample(tDiffuse,ruv+vec2(.15,-1.65)*spread*j,base)*.10;
 }
 vec2 rq=vec2(dot(p,camX)*6.9,dot(p,camZ)*29.3)+vec2(.61*noise2(p*.91),.47*noise2(p*1.07));
 float coverage=.90+.10*smoothstep(.25,.82,noise2(rq+vec2(time*.13,-time*.17)));
 R=mix(base,R,useReflection)*(.82+.04*(1.-smoothstep(.10,.22,rough)))*coverage;
 // Snell refraction (n_air / n_water), constrained by actual screen-space depth and clip.
 // Not ray-traced: sample must remain inside the actual receiver and below surface.
 vec3 tr=refract(I,N,1./1.333);float trLen=verticalDepth/max(.16,-tr.y);vec3 hit=wp+tr*trLen;
 vec4 hp=stdProjection*viewMatrix*vec4(hit,1.);vec2 snellUV=hp.xy/max(.001,hp.w)*.5+.5;
 // Near-surface thickness yields a restrained physical displacement; clamp grazing collapse.
 vec2 shift=clamp(snellUV-sp,vec2(-.013,-.016),vec2(.013,.016));
 vec2 refr=sp+shift*(.54-.40*fresnel)+vec2(-projectedGrad.x,projectedGrad.y)*.0013*(1.-fresnel);
 float de=linDepth(texture2D(tBelowDepth,clamp(refr,.001,.999)).x);
 float valid=step(.002,refr.x)*step(refr.x,.998)*step(.002,refr.y)*step(refr.y,.998)*step(vd+.002,de)*step(abs(de-d0),max(.58,.22*d0));
 refr=mix(sp,refr,valid);float db=linDepth(texture2D(tBelowDepth,clamp(refr,.001,.999)).x);
 float waterPath=clamp((db-vd)/rayScale,.015,3.5);waterPath=max(waterPath,clamp(trLen*.78,.015,3.5)*valid);
 vec3 below=texture2D(tBelow,refr).rgb;float turbidity=.93+.17*noise2(p*.61+vec2(5.,13.))+.06*(1.-contactAtt(p));vec3 T=exp(-vec3(1.83,1.13,.90)*waterPath*turbidity);
 vec3 scatter=vec3(.010,.018,.019);vec3 Cbelow=mix(scatter,below*(.75+.035*(1.-smoothstep(.16,.72,waterPath))),T);Cbelow=mix(scatter,Cbelow,useTransmission);
 vec3 C=mix(Cbelow,R,fresnel);
 // Actual directional/point-light half-vector; aperiodic crosswise streak breakup from world metric field.
 vec3 lm=normalize(moonPosition-wp),hm=normalize(lm+V),ld=(solWater>.5?transmittedLampPosition:lampPosition)-wp;float ld2=max(.16,dot(ld,ld));vec3 ll=normalize(ld),hl=normalize(ll+V);
 vec2 moonAlong=normalize(lm.xz),moonCross=vec2(-moonAlong.y,moonAlong.x),lampAlong=normalize(ll.xz),lampCross=vec2(-lampAlong.y,lampAlong.x);
 vec2 mp=vec2(dot(p,moonCross)*7.9,dot(p,moonAlong)*29.4),lp=vec2(dot(p,lampCross)*8.7,dot(p,lampAlong)*25.3);
 float mo= noise2(mp+vec2(.63*noise2(p*1.13),.42*noise2(p*.83))+vec2(time*.11,-time*.16)),lo=noise2(lp+vec2(.65*noise2(p*1.29),.4*noise2(p*.94))+vec2(-time*.13,time*.08));
 float moonBreak=smoothstep(.35,.90,mo)*(.62+.38*noise2(p*vec2(23.,17.)+3.7));
 float lampBreak=smoothstep(.38,.88,lo)*(.64+.36*noise2(p*vec2(19.,23.)-8.2));
 vec3 mT=hm-N*dot(N,hm),lT=hl-N*dot(N,hl);float mx=dot(mT.xz,moonCross),my=dot(mT.xz,moonAlong),lx=dot(lT.xz,lampCross),ly=dot(lT.xz,lampAlong);
 float wx=.043+.016*noise2(p*.87),wy=.179+.053*noise2(p*.76+7.);
 // Keep the original world-metric directional, aperiodic fragment gates.
 // The additional long-wave slopes still modulate their physical half-vector and
 // the actual incident-source visibility; no nearly constant replacement gate.
 float micro=exp(-.5*pow(mx/wx,2.)-.5*pow(my/wy,2.))*moonBreak*pow(max(0.,dot(N,hm)),5.);
 // The transmitting pane is a finite emitter, wider than the original point source.
 float localCross=solWater>.5?.084:.059,localAlong=solWater>.5?.270:.225;
 float local=exp(-.5*pow(lx/localCross,2.)-.5*pow(ly/localAlong,2.))/(1.+ld2*.18)*lampBreak*pow(max(0.,dot(N,hl)),5.);
 if(solWater>.5){
   // The half-vector and generated wave normals split the highlights; retain spatially varying energy.
   float shoreGloss=smoothstep(.045,.25,shore);
   vec2 lightUV=(p-incidentOrigin)/incidentSpan;
   vec2 inner=smoothstep(vec2(0.),vec2(.025),lightUV)*(vec2(1.)-smoothstep(vec2(.975),vec2(1.),lightUV));
   vec2 lit=mix(vec2(1.),texture2D(incidentLight,clamp(lightUV,0.,1.)).rg,inner.x*inner.y*useIncident);
   micro*=mix(.65,1.10,shoreGloss)*reflectionMoon*lit.y;
   local*=mix(.55,1.18,shoreGloss)*reflectionLamp*lit.x;
   if(areaLamp>.5)local=finiteGlazingLocal(V,N,p)*mix(.55,1.18,shoreGloss)*reflectionLamp;
 }
 if(solWater>.5){
   C+=vec3(.60,.75,.86)*micro*.43*moonGlint*sourceCold+
      vec3(.95,.49,.16)*local*1.57*sourceWarm;
 }else{
   C+=vec3(.60,.75,.86)*micro*.43*moonGlint*sourceCold+vec3(.95,.46,.12)*local*.78*sourceWarm;
 }
 // Quiet dark troughs; do not draw bright circular crest texture independently of actual illumination.
 float crest=smoothstep(.10,.22,length(grad))*smoothstep(.61,.93,noise2(p*vec2(18.,41.)+time*.10));
 C+=vec3(.032,.050,.057)*crest*.055;
 if(debugMode==1.){gl_FragColor=vec4(vec3(fresnel),1.);return;}
 if(debugMode==2.){gl_FragColor=vec4(vec3(clamp(waterPath/1.6,0.,1.)),1.);return;}
 if(debugMode==3.){gl_FragColor=vec4(N*.5+.5,1.);return;}
 if(debugMode==4.){gl_FragColor=vec4(R,1.);return;}
 if(debugMode==5.){gl_FragColor=vec4(Cbelow,1.);return;}
 if(debugMode==7.){gl_FragColor=vec4(vec3(clamp(shore*.52,0.,1.)),1.);return;}
 if(debugMode==8.){gl_FragColor=vec4(local*sourceWarm,micro*moonGlint,0.,1.);return;}
 if(debugMode==6.){gl_FragColor=vec4(.5+(refr-sp)*18.,valid,1.);return;}
 gl_FragColor=vec4(C,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`};
 const o=new Reflector(new T.PlaneGeometry(60,98,96,140),{color:0x425e69,textureWidth:640,textureHeight:640,multisample:0,clipBias:.004,shader});o.name='depth-resolved shallow rain basin actual planar reflector';o.rotation.x=-Math.PI/2;o.position.set(0,level,-28);o.material.transparent=false;o.material.depthWrite=true;o.renderOrder=8;scene.add(o);
 const mirror=o.getRenderTarget();
 mirror.depthTexture=new T.DepthTexture(mirror.width,mirror.height,T.UnsignedIntType);
 mirror.depthTexture.minFilter=T.NearestFilter;
 mirror.depthTexture.magFilter=T.NearestFilter;
 o.material.uniforms.reflectedDepth.value=mirror.depthTexture;
 function waveMode(on){
   o.material.uniforms.solWater.value=on?1:0;
   // Sum of absolute wave amplitudes, including the largest local envelope.
   waterState.waveEnvelopeM=on?.01651:.01026;
   const size=on&&opts.compact?576:640;
   if(mirror.width!==size)mirror.setSize(size,size);
   o.material.uniforms.mirrorSize.value.set(size,size);
   waterState.reflectionTarget={width:size,height:size,approxRGBA16FBytes:size*size*8,
      approxDepthBytes:size*size*4,scope:'attachment byte estimate, not measured GPU allocation'};
 }
 waveMode(!new URLSearchParams(location.search).has('water-base'));
 o.userData.solContactAt=contact.sample;
 o.userData.solWaterMode=on=>{waveMode(on);o.userData.invalidate();};
 o.userData.solWaterFeature=(name,on)=>{
   if(name!=='depthFilter'&&name!=='useIncident'&&name!=='areaLamp'&&name!=='mirrorMetricDepth')throw Error('Unknown water feature '+name);
   if(name==='areaLamp'){on=!!area&&on;waterState.areaLampEnabled=on;}
   if(name==='mirrorMetricDepth'){waterState.mirrorMetricDepthEnabled=!!on;waterState.mirrorMetricDepth.enabled=!!on;}
   o.material.uniforms[name].value=on?1:0;
   o.userData.invalidate();
 };
 o.userData.reflectionSource=(name,on)=>{
   opts.reflectionSources.hideSource(name,on);
   if(name==='lamp')o.material.uniforms.reflectionLamp.value=on?1:0;
   if(name==='moon')o.material.uniforms.reflectionMoon.value=on?1:0;
   o.userData.invalidate();
 };
 // Main receiver pass is clipped to below water, projects the actual scene into a color target plus real depth attachment.
 const target=new T.WebGLRenderTarget(400,250,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:true,stencilBuffer:false});
 target.depthTexture=new T.DepthTexture(400,250,T.UnsignedIntType);target.depthTexture.minFilter=T.NearestFilter;target.depthTexture.magFilter=T.NearestFilter;
 o.material.uniforms.tBelow.value=target.texture;o.material.uniforms.tBelowDepth.value=target.depthTexture;
 const plane=new T.Plane(V(0,-1,0),level+.012),drawing=new T.Vector2();let hide=[],lastKey='';
 function visible(q){let x=q;while(x){if(!x.visible)return false;x=x.parent;}return true}
 o.userData.initWater=()=>{root.updateMatrixWorld(true);hide=[];let n=0;root.traverse(q=>{if(!q.isMesh||!visible(q))return;const b=new T.Box3().setFromObject(q);if(b.min.y>level+.025)hide.push(q);else n++;});for(const q of scene.children)if(q!==root&&q!==o&&(q.isMesh||q.isLine||q.isPoints))hide.push(q);waterState.submergedDrawMeshes=n;};
 o.userData.prepareTransmission=(camera)=>{renderer.getDrawingBufferSize(drawing);o.material.uniforms.screenSize.value.copy(drawing);o.material.uniforms.stdProjection.value.copy(camera.projectionMatrix);
 const aspect=drawing.x/drawing.y,w=Math.max(128,Math.min(580,Math.round(drawing.x*.58))),h=Math.max(128,Math.min(580,Math.round(w/aspect)));if(w!==target.width||h!==target.height){target.setSize(w,h);waterState.depthTarget={width:w,height:h,approxColorDepthBytes:w*h*8,format:'RGBA8 color + unsigned int depth',scope:'attachment lower-bound bytes, not GPU allocation'};lastKey='';}
 const u=o.material.uniforms,key=camera.position.toArray().join(',')+camera.quaternion.toArray().join(',')+u.sourceWarm.value+u.useTransmission.value;
 if(key===lastKey||u.useTransmission.value===0)return;lastKey=key;
 const oldRT=renderer.getRenderTarget(),oldClips=renderer.clippingPlanes,oldBg=scene.background,oldShadow=renderer.shadowMap.autoUpdate,was=o.visible,vis=hide.map(q=>[q,q.visible]);
 const t=performance.now();try{o.visible=false;for(const [q,v]of vis)q.visible=false;scene.background=new T.Color(0x08131a);renderer.clippingPlanes=[plane];renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);waterState.transmissionRenders++;}finally{renderer.setRenderTarget(oldRT);renderer.clippingPlanes=oldClips;scene.background=oldBg;renderer.shadowMap.autoUpdate=oldShadow;o.visible=was;for(const [q,v]of vis)q.visible=v;}
 if(waterState.transmissionSamples.length<300)waterState.transmissionSamples.push(performance.now()-t);
 };
 // Reflector owns actual mirrored virtual camera/clipping. The actual moon's directional specular above replaces only the disc in the mirrored target, avoiding double count; sky remains.
 const metricLastProjection=new T.Matrix4();let metricHaveProjection=false;const reflect=o.onBeforeRender;o.onBeforeRender=function(r,s,c,...args){if(o.material.uniforms.useReflection.value===0)return;const moon=opts.moon,was=moon?.visible,old=performance.now();
 const restore=opts.reflectionSources.apply(o.material.uniforms.solWater.value > .5);try{if(moon)moon.visible=false;reflect.call(this,r,s,c,...args);waterState.reflectionRenders++;
   // Three r160 exposes the actual virtual camera after its oblique projection
   // has been installed. Compute our own inverse (not the stale standard one).
   if(o.material.uniforms.mirrorMetricDepth.value>.5&&o.camera?.projectionMatrix){
     if(!metricHaveProjection||!metricLastProjection.equals(o.camera.projectionMatrix)){
       metricLastProjection.copy(o.camera.projectionMatrix);o.material.uniforms.mirrorInvProjection.value.copy(metricLastProjection).invert();metricHaveProjection=true;
       waterState.mirrorMetricDepth.projection=metricLastProjection.elements.slice();
       waterState.mirrorMetricDepth.inverse=o.material.uniforms.mirrorInvProjection.value.elements.slice();
     }
   }}finally{if(moon)moon.visible=was;restore();}if(waterState.reflectionSamples.length<300)waterState.reflectionSamples.push(performance.now()-old);};
 o.userData.opticsState=(name,on)=>{let u=o.material.uniforms;if(name==='reflection')u.useReflection.value=on?1:0;else if(name==='transmission')u.useTransmission.value=on?1:0;else if(name==='moon-glint')u.moonGlint.value=on?1:0;else if(name==='rain-impact')u.rainEnabled.value=on?1:0;else if(name==='debug-fresnel')u.debugMode.value=on?1:0;else if(name==='debug-depth')u.debugMode.value=on?2:0;else if(name==='debug-normal')u.debugMode.value=on?3:0;else if(name==='debug-reflection')u.debugMode.value=on?4:0;else if(name==='debug-transmission')u.debugMode.value=on?5:0;else if(name==='debug-refraction')u.debugMode.value=on?6:0;else if(name==='debug-contact')u.debugMode.value=on?7:0;else if(name==='debug-glints')u.debugMode.value=on?8:0;else if(name==='controlled-impact')u.impact.value.set(-.8,3.1,on?u.time.value-.19:-100,on?1:0);else throw Error('unknown optics QA');lastKey='';return{name,on,level,time:u.time.value};};
 o.userData.invalidate=()=>{lastKey='';};o.userData.waterState=waterState;
 return o;
}
