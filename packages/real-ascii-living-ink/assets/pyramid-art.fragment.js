
// A05 — The Black Pyramid. The monument is deliberately a geometric form in the reference.
const pyramidX=28,pyramidZ=-3.2,pyGroup=new T.Group();pyGroup.position.set(pyramidX,0,pyramidZ);scene.add(pyGroup);
const pyramidHeight=1.27,pyramidRadius=1.40;
const pyGeo=new T.ConeGeometry(pyramidRadius,pyramidHeight,4,24,false);pyGeo.rotateY(Math.PI/4);pyGeo.translate(0,pyramidHeight*.5,0);
const pyramid=new T.Mesh(pyGeo,new T.ShaderMaterial({vertexShader:'varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
varying vec3 p,n;void main(){float grit=fb(p.xz*18.+p.y*7.);float wear=metaNoise(p.xz*125.+p.y*91.);float side=max(0.,dot(normalize(n),normalize(vec3(-.8,.5,.3))));
float seams=pow(max(0.,1.-abs(fract(p.y*11.+.02*grit)-.5)*25.),4.);
float c=.017+side*.045+grit*.022+wear*.016-seams*.009;
float apex=exp(-dot(p-vec3(0.,1.27,0.),p-vec3(0.,1.27,0.))*350.);
gl_FragColor=vec4(vec3(c+apex*.35),1.);}`}));pyramid.name='Obsidian pyramid';pyGroup.add(pyramid);
// A spatial density integral around a twisting, branching plume above the apex.
// Analytic evolving noise field: not a Navier–Stokes solver.
const volumeUniforms={time:clock,center:{value:new T.Vector3(pyramidX,3.62,pyramidZ)},extent:{value:new T.Vector3(2.6,2.35,2.2)}};
const plume=new T.Mesh(new T.BoxGeometry(5.2,4.7,4.4),new T.ShaderMaterial({side:T.FrontSide,transparent:true,depthWrite:false,uniforms:volumeUniforms,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:common+String.raw`
varying vec3 w;uniform float time;uniform vec3 center,extent;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 h=i.xy+vec2(17.,43.)*i.z;float a=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);h+=vec2(17.,43.);float b=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);return mix(a,b,f.z);}
float density(vec3 p){float h=clamp((p.y+2.35)/4.7,0.,1.);float t=time*.36;
 float spiral=h*10.-t;vec2 axis=vec2(sin(spiral)*(.08+.7*h),cos(spiral*.88)*(.08+.38*h));axis.x-=h*h*.9;
 vec2 q=p.xz-axis;float r=.10+.68*pow(h,1.5);
 float noise=n3(p*3.8+vec3(t*.22,-t,0.))*.6+n3(p*8.3+vec3(-t*.15,-t*2.2,0.))*.28+n3(p*17.2+vec3(0.,-t*3.,t*.3))*.12;
 float core=exp(-dot(q,q)/(r*r));float side=exp(-dot(q-vec2(-.65*h,.24*h),q-vec2(-.65*h,.24*h))/(r*r*.85))*.46;
 float shape=(core+side)*smoothstep(0.,.05,h)*(1.-smoothstep(.72,1.,h));
 return max(0.,shape*(noise-.28)*3.2-.045);}
void main(){vec3 ro=cameraPosition-center,rd=normalize(w-cameraPosition);
 vec3 safe=mix(vec3(-1.),vec3(1.),step(vec3(0.),rd))*max(abs(rd),vec3(.00001));
 vec3 a=(-extent-ro)/safe,b=(extent-ro)/safe;vec3 mn=min(a,b),mx=max(a,b);float lo=max(0.,max(mn.x,max(mn.y,mn.z))),hi=min(mx.x,min(mx.y,mx.z));if(hi<=lo)discard;
 float ds=(hi-lo)/28.;float opacity=0.;float j=metaHash(floor(gl_FragCoord.xy))*.75+.125;
 for(int k=0;k<28;k++){vec3 p=ro+rd*(lo+(float(k)+j)*ds);float a=1.-exp(-density(p)*ds*2.6);opacity+=(1.-opacity)*a;if(opacity>.97)break;}
 gl_FragColor=vec4(vec3(.015),opacity*.94);
}`}));plume.position.copy(volumeUniforms.center.value);plume.name='Evolving volumetric ink precursor';pyGroup.attach(plume);
// Fine grains, sparks and drifting dust use the same plume axis, independent ages.
const pyP=5200,pyPos=new Float32Array(pyP*3),pySpec=new Float32Array(pyP*4);
for(let i=0;i<pyP;i++){let j=i*3,k=i*4;pyPos[j]=tr()-.5;pyPos[j+1]=tr();pyPos[j+2]=tr()-.5;pySpec[k]=tr()*6.283;pySpec[k+1]=.35+tr()*1.4;pySpec[k+2]=tr();pySpec[k+3]=tr();}
const pyPg=new T.BufferGeometry();pyPg.setAttribute('position',new T.BufferAttribute(pyPos,3));pyPg.setAttribute('spec',new T.BufferAttribute(pySpec,4));
const pyDust=new T.Points(pyPg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:common+String.raw`
attribute vec4 spec;uniform float time;varying float alpha,light;
void main(){float h=fract(position.y+time*(.055+spec.y*.022));float a=spec.x+h*9.-time*.36;float r=pow(h,.86)*spec.y;
vec3 p=vec3(sin(a)*r-h*h*.9,1.27+h*5.1,cos(a)*r*.64);
p.x+=position.x*h*2.1;p.z+=position.z*h*1.9;vec4 mv=modelViewMatrix*vec4(p,1.);
gl_Position=projectionMatrix*mv;light=step(.988,spec.z);gl_PointSize=clamp((1.+light*2.+spec.w*.9)*11./max(1.,-mv.z),1.,4.);alpha=sin(h*3.14159)*(.08+spec.w*.40)*mix(1.,2.2,light);}
`,fragmentShader:'varying float alpha,light;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(mix(.035,.98,light)),alpha*(1.-smoothstep(.12,.5,r)));}'}));pyDust.frustumCulled=false;pyGroup.add(pyDust);
// Thin celestial bodies above the ink, in world space, not UI.
const orbitGroup=new T.Group();pyGroup.add(orbitGroup);
for(let i=0;i<3;i++){const r=.14-i*.023,ob=new T.Mesh(new T.SphereGeometry(r,32,20),new T.ShaderMaterial({vertexShader:'varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n;void main(){float c=.045+.78*pow(max(0.,dot(normalize(n),normalize(vec3(-.8,.35,.4)))),.9);gl_FragColor=vec4(vec3(c),1.);}'}));ob.position.set(-.38+i*.13,6.1+i*.64,-.04);orbitGroup.add(ob);}
const poolShader={name:'Ink mirror',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0}},vertexShader:'uniform mat4 textureMatrix;varying vec4 vProj;varying vec3 wp;void main(){vProj=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
uniform sampler2D tDiffuse;uniform float time;varying vec4 vProj;varying vec3 wp;
void main(){vec2 p=vProj.xy/vProj.w;vec2 q=wp.xz-vec2(28.,-3.2);float wave=sin(q.y*15.+q.x*2.-time*.68)*.55+sin(q.y*32.-q.x*5.+time*.92)*.28;vec2 offset=vec2(wave*.0075,sin(q.x*8.+q.y*4.+time*.8)*.003);
float reflected=texture2D(tDiffuse,clamp(p+offset,0.,1.)).r;float ghost=texture2D(tDiffuse,clamp(p+offset*1.75+vec2(.002,0.),0.,1.)).r;reflected=mix(reflected,ghost,.28);
float grit=fb(q*vec2(.8,4.5));float fade=1.-smoothstep(.75,1.,length(q/vec2(13.,13.)));
float base=.84+(grit-.5)*.17;float surface=metaNoise(q*vec2(14.,38.));float c=mix(base,mix(base,reflected,.67+.16*grit),fade);c+=wave*.022+(surface-.5)*.055;gl_FragColor=vec4(vec3(c),1.);}
`};
const mirror=new Reflector(new T.PlaneGeometry(26,26),{textureWidth:640,textureHeight:640,clipBias:.002,multisample:0,shader:poolShader});mirror.rotation.x=-Math.PI/2;mirror.position.set(pyramidX,.008,pyramidZ);mirror.material.uniforms.time=clock;scene.add(mirror);mirror.visible=false;
let mirrorFrames=0;const originalReflect=mirror.onBeforeRender;mirror.onBeforeRender=function(...args){mirrorFrames++;return originalReflect.apply(this,args);};
