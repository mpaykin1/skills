
varying vec2 vUv;
uniform sampler2D uPrev, uScene;
uniform vec2 uGridSize, uCellPx, uBufferPx;
uniform float uDt, uRate;
uniform bool uReset;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
float tone(vec2 uv){return pow(max(luma(texture2D(uScene,clamp(uv,0.,1.)).rgb),0.),.57);}
void main(){
 vec2 cellIndex=floor(vUv*uGridSize);
 vec2 q=(cellIndex+.5)*uCellPx/uBufferPx,stepPx=uCellPx/uBufferPx;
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
