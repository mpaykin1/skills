
varying vec2 vUv;
uniform sampler2D uPrev, uScene;
uniform vec2 uGridSize, uCellPx, uBufferPx;
uniform float uDt, uRate;
uniform bool uReset; uniform float uFxMode; uniform sampler2D fxLut;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
float auraLum(vec3 c){return dot(c,vec3(0.2126,0.7152,0.0722));}
float tone(vec2 uv){return pow(max(luma(texture2D(uScene,clamp(uv,0.,1.)).rgb),0.),.57);}
void main(){
 vec2 cellIndex=floor(vUv*uGridSize);
 vec2 q=(cellIndex+.5)*uCellPx/uBufferPx,stepPx=uCellPx/uBufferPx;
 
 if(uFxMode>1.5){vec2 pixel=max(vec2(1.0),uCellPx*.27)/uBufferPx;
  float tl = auraLum(texture2D(uScene, q + pixel * vec2(-1.0, -1.0)).rgb);
  float tc = auraLum(texture2D(uScene, q + pixel * vec2( 0.0, -1.0)).rgb);
  float tr = auraLum(texture2D(uScene, q + pixel * vec2( 1.0, -1.0)).rgb);
  float ml = auraLum(texture2D(uScene, q + pixel * vec2(-1.0,  0.0)).rgb);
  float mr = auraLum(texture2D(uScene, q + pixel * vec2( 1.0,  0.0)).rgb);
  float bl = auraLum(texture2D(uScene, q + pixel * vec2(-1.0,  1.0)).rgb);
  float bc = auraLum(texture2D(uScene, q + pixel * vec2( 0.0,  1.0)).rgb);
  float br = auraLum(texture2D(uScene, q + pixel * vec2( 1.0,  1.0)).rgb);

  float gx = -tl - 2.0*ml - bl + tr + 2.0*mr + br;
  float gy = -tl - 2.0*tc - tr + bl + 2.0*bc + br;

  float magnitude = clamp(sqrt(gx*gx + gy*gy) * 2.0, 0.0, 1.0);

  float angle = magnitude > .001 ? atan(gy, gx) * 0.15915494309 + 0.5 : .5;

  float centerLum = auraLum(texture2D(uScene, q).rgb);

 gl_FragColor=vec4(magnitude,angle,centerLum,1.);return;
}
if(uFxMode>.5){
  float values[9];float mn=1.,mx=0.,sum=0.;
  for(int j=0;j<9;j++){
   float x=mod(float(j),3.)-1.,y=1.-floor(float(j)/3.);
   float v=tone(q+vec2(x,y)*stepPx/3.);
   values[j]=v;mn=min(mn,v);mx=max(mx,v);sum+=v;
  }
  float mean=sum/9.,mid=(mn+mx)*.5,mask=0.,bit=1.;
  for(int j=0;j<9;j++){mask+=step(mid,values[j])*bit;bit*=2.;}
  float h=fract(sin(dot(mod(cellIndex,251.),vec2(12.9898,78.233)))*43758.5453);float ramp=clamp(mean+(h-.5)*.10*smoothstep(.06,.24,mean),0.,1.);float index=mx-mn<.16?512.+floor(ramp*255.+.5):mask;
  float glyph=texture2D(fxLut,vec2((index+.5)/768.,.5)).r;
  gl_FragColor=vec4(mean,mn,glyph,mx);return;
 }

 float target=tone(q);
 float tl=tone(q+vec2(-stepPx.x,stepPx.y)),t=tone(q+vec2(0.,stepPx.y)),tr=tone(q+stepPx);
 float l=tone(q-vec2(stepPx.x,0.)),r=tone(q+vec2(stepPx.x,0.));
 float bl=tone(q-stepPx),b=tone(q-vec2(0.,stepPx.y)),br=tone(q+vec2(stepPx.x,-stepPx.y));
 float gx=-tl-2.*l-bl+tr+2.*r+br;
 float gy=tl+2.*t+tr-bl-2.*b-br;
 float mag=length(vec2(gx,gy));
 float edgeIdx=0.;
 if(mag>.001){
  float angle=mod(atan(gy,gx)+3.14159265+0.39269908,3.14159265);
  float sector=floor(angle/(3.14159265/4.));
  edgeIdx=sector==0.?1.:sector==1.?3.:sector==2.?0.:2.;
 }
 float prev=texture2D(uPrev,(cellIndex+.5)/uGridSize).r;
 const float MAX_STEP=.85;
 float k = min(1.0 - exp(-uDt * uRate), MAX_STEP);
 float delta=target-prev;
 // Ensure RGBA8 convergence even with small dt; clear history when camera cuts/resizes.
 float next=uReset?target:prev+sign(delta)*min(abs(delta),max(abs(delta)*k,1./255.));
 float residual=abs(target-next);
 float activity=smoothstep(.01,.12,residual);
 gl_FragColor=vec4(next,activity,edgeIdx/3.,clamp(mag*.45,0.,1.));
}
