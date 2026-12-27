// A02 original depth-aware calm rain-flooded basin. Three r160 Reflector remains the optical source.
// Actual below-water color/depth prior to blending, common clock driving geometry and normal.
export function createFloodWater(T,Reflector,scene,renderer,root,opts){
 const level=.225,near=opts.camera.near,far=opts.camera.far,V=(x,y,z)=>new T.Vector3(x,y,z);
 const waterState={level,transmission:true,reflection:true,rain:true,moonGlint:true,impact:false,transmissionSamples:[],reflectionSamples:[],transmissionRenders:0,reflectionRenders:0,depthTarget:null,submergedDrawMeshes:0};
 const rects=opts.contacts.map(o=>{const b=new T.Box3().setFromObject(o);return new T.Vector4(b.min.x,b.min.z,b.max.x,b.max.z)}).slice(0,8);
 while(rects.length<8)rects.push(new T.Vector4(400,400,401,401));
 const uniforms={color:{value:new T.Color(0x102029)},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},time:{value:0},
 tBelow:{value:null},tBelowDepth:{value:null},screenSize:{value:new T.Vector2(844,490)},nearFar:{value:new T.Vector2(near,far)},sourceWarm:{value:1},sourceCold:{value:1},
 debugMode:{value:0},useReflection:{value:1},useTransmission:{value:1},rainEnabled:{value:1},moonGlint:{value:1},contactRects:{value:rects},
 lampPosition:{value:opts.lampPosition.clone()},moonPosition:{value:opts.moonPosition.clone()},waterLevel:{value:level},impact:{value:new T.Vector4(0,0,-100,0)}};
 // Same low-band field in vertex and pixel. World XZ, real meters, finite depth ~0.18m.
 const low=`
 uniform float time; uniform vec4 contactRects[8];uniform float rainEnabled;uniform vec4 impact;
 float contactD(vec2 p){float d=10.;for(int j=0;j<8;j++){vec4 q=contactRects[j];vec2 a=max(max(q.xy-p,p-q.zw),vec2(0.));d=min(d,length(a));}return d;}
 float contactAtt(vec2 p){return .22+.78*smoothstep(.035,.78,contactD(p));}
 float longWave(vec2 p){return contactAtt(p)*(.0053*sin(dot(p,vec2(.91,.414))*4.28-time*4.72)+.0035*sin(dot(p,vec2(-.37,.929))*6.81-time*6.93+1.7)+.0024*sin(dot(p,vec2(.71,-.704))*10.5-time*9.5-2.4));}
 `;
 const shader={name:'Depth-resolved actual floodwater with Fresnel and local rain',uniforms,vertexShader:low+`
 uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 wp;varying float vd;
 void main(){vec3 q=position;vec3 wr=(modelMatrix*vec4(q,1.)).xyz;q.z+=longWave(wr.xz);wp=(modelMatrix*vec4(q,1.)).xyz;vec4 v=modelViewMatrix*vec4(q,1.);vd=-v.z;vUv=textureMatrix*vec4(q,1.0);gl_Position=projectionMatrix*v;}
 `,fragmentShader:low+`
 uniform vec3 color;uniform sampler2D tDiffuse,tBelow,tBelowDepth;uniform vec2 screenSize,nearFar;
 uniform float sourceWarm,sourceCold,useReflection,useTransmission,moonGlint,waterLevel,debugMode;uniform vec3 lampPosition,moonPosition;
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
 vec2 slope(vec2 p){float att=contactAtt(p),blend=.48+.52*noise2(p*.72);
 vec2 g=.0053*4.28*vec2(.91,.414)*cos(dot(p,vec2(.91,.414))*4.28-time*4.72)+.0035*6.81*vec2(-.37,.929)*cos(dot(p,vec2(-.37,.929))*6.81-time*6.93+1.7)+.0024*10.5*vec2(.71,-.704)*cos(dot(p,vec2(.71,-.704))*10.5-time*9.5-2.4);
 g+=blend*(.0017*26.8*vec2(.23,.973)*cos(dot(p,vec2(.23,.973))*26.8-time*15.4+blend*3.)+.00115*44.1*vec2(.85,-.527)*cos(dot(p,vec2(.85,-.527))*44.1-time*21.2+1.7*blend)+.0009*63.9*vec2(-.58,.815)*cos(dot(p,vec2(-.58,.815))*63.9-time*26.7));
 g+=rainSlope(p);vec2 delta=p-impact.xy;float r=length(delta),age=time-impact.z,front=r-.45*age,env=exp(-pow(front/.028,2.)-max(0.,age)*2.5)*smoothstep(0.,.045,age)*(1.-smoothstep(.7,1.,age));g+=delta/max(.001,r)*impact.w*.0025*env*(-2.*front/(.028*.028)*cos(front*125.)-125.*sin(front*125.));return g*att;}
  float linDepth(float d){return nearFar.x*nearFar.y/(nearFar.y-(nearFar.y-nearFar.x)*d);}
 vec3 validSample(sampler2D sm,vec2 uv,vec3 fallback){float use=step(.001,uv.x)*step(uv.x,.999)*step(.001,uv.y)*step(uv.y,.999);return mix(fallback,texture2D(sm,clamp(uv,.001,.999)).rgb,use);}
 void main(){
 vec2 p=wp.xz,sp=gl_FragCoord.xy/screenSize;
 vec2 grad=slope(p);float hx=grad.x,hz=grad.y;
 vec3 N=normalize(vec3(-hx,1.,-hz)),V=normalize(cameraPosition-wp);
 float nv=max(.0,dot(N,V));float fresnel=.02037+.97963*pow(1.-nv,5.);
 float rough=.105+.11*noise2(p*.83)+.035*(1.-contactAtt(p));vec2 ruv=vUv.xy/vUv.w+vec2(-hx,hz)*.021;
 // Weighted, anisotropic short footprint preserves real reflection silhouettes, breaks up broad polished mirror.
 float spread=rough*(.013+.024*fresnel);vec3 base=vec3(.020,.037,.042),R=validSample(tDiffuse,ruv,base)*.42;
 R+=validSample(tDiffuse,ruv+vec2(.50,1.0)*spread,base)*.16;
 R+=validSample(tDiffuse,ruv-vec2(.55,1.13)*spread,base)*.16;
 R+=validSample(tDiffuse,ruv+vec2(-.26,2.1)*spread,base)*.13;
 R+=validSample(tDiffuse,ruv+vec2(.18,-1.8)*spread,base)*.13;
 R=mix(base,R,useReflection)*.84;
 // Actual depth from opaque receiver clipped to below water level. Distorted samples that hit foreground are rejected.
 vec2 refr=sp+vec2(-hx,hz)*.006*(1.-fresnel);float de=linDepth(texture2D(tBelowDepth,clamp(refr,.001,.999)).x);
 float valid=step(.002,refr.x)*step(refr.x,.998)*step(.002,refr.y)*step(refr.y,.998)*step(vd+.002,de);
 refr=mix(sp,refr,valid);float db=linDepth(texture2D(tBelowDepth,clamp(refr,.001,.999)).x);
 float rayScale=clamp(vd/max(.02,length(cameraPosition-wp)),.18,1.);float waterPath=clamp((db-vd)/rayScale,0.015,3.5);
 vec3 below=texture2D(tBelow,refr).rgb;vec3 T=exp(-vec3(1.75,1.07,.87)*waterPath);
 vec3 scatter=vec3(.010,.018,.019);vec3 Cbelow=mix(scatter,below*.76,T);Cbelow=mix(scatter,Cbelow,useTransmission);
 vec3 C=mix(Cbelow,R,fresnel);
 // Physical direct specular from actual point-light location and directional moon source. Moon disc omitted from its planar target.
 vec3 lm=normalize(moonPosition-wp),hm=normalize(lm+V),ld=lampPosition-wp;float ld2=max(.16,dot(ld,ld));vec3 ll=normalize(ld),hl=normalize(ll+V);
 float rainFine=noise2(p*vec2(9.,27.)+vec2(time*.19,-time*.09));
 vec2 moonAlong=normalize(lm.xz),moonCross=vec2(-moonAlong.y,moonAlong.x),lampAlong=normalize(ll.xz),lampCross=vec2(-lampAlong.y,lampAlong.x);
 vec3 mT=hm-N*dot(N,hm),lT=hl-N*dot(N,hl);float mx=dot(mT.xz,moonCross),my=dot(mT.xz,moonAlong),lx=dot(lT.xz,lampCross),ly=dot(lT.xz,lampAlong);
 float micro=exp(-.5*pow(mx/.050,2.)-.5*pow(my/.22,2.))*smoothstep(.39,.88,rainFine)*pow(max(0.,dot(N,hm)),5.);
 float local=exp(-.5*pow(lx/.074,2.)-.5*pow(ly/.27,2.))/(1.+ld2*.18)*smoothstep(.30,.83,rainFine)*pow(max(0.,dot(N,hl)),5.);
 C+=vec3(.60,.75,.86)*micro*.23*moonGlint*sourceCold+vec3(.95,.46,.12)*local*.61*sourceWarm;
 // Soft broken short near-horizontal crest variation, no painted screen-space trail.
 float crest=smoothstep(.08,.23,length(vec2(hx,hz)))*smoothstep(.62,.93,rainFine);
 C+=vec3(.052,.072,.080)*crest*.09;
 if(debugMode==1.){gl_FragColor=vec4(vec3(fresnel),1.);return;}
 if(debugMode==2.){gl_FragColor=vec4(vec3(clamp(waterPath/1.6,0.,1.)),1.);return;}
 if(debugMode==3.){gl_FragColor=vec4(N*.5+.5,1.);return;}
 if(debugMode==4.){gl_FragColor=vec4(R,1.);return;}
 if(debugMode==5.){gl_FragColor=vec4(Cbelow,1.);return;}
 gl_FragColor=vec4(C,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`};
 const o=new Reflector(new T.PlaneGeometry(60,98,96,140),{color:0x425e69,textureWidth:640,textureHeight:640,multisample:0,clipBias:.004,shader});o.name='depth-resolved shallow rain basin actual planar reflector';o.rotation.x=-Math.PI/2;o.position.set(0,level,-28);o.material.transparent=false;o.material.depthWrite=true;o.renderOrder=8;scene.add(o);
 // Main receiver pass is clipped to below water, projects the actual scene into a color target plus real depth attachment.
 const target=new T.WebGLRenderTarget(400,250,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:true,stencilBuffer:false});
 target.depthTexture=new T.DepthTexture(400,250,T.UnsignedIntType);target.depthTexture.minFilter=T.NearestFilter;target.depthTexture.magFilter=T.NearestFilter;
 o.material.uniforms.tBelow.value=target.texture;o.material.uniforms.tBelowDepth.value=target.depthTexture;
 const plane=new T.Plane(V(0,-1,0),level+.012),drawing=new T.Vector2();let hide=[],lastKey='';
 function visible(q){let x=q;while(x){if(!x.visible)return false;x=x.parent;}return true}
 o.userData.initWater=()=>{root.updateMatrixWorld(true);hide=[];let n=0;root.traverse(q=>{if(!q.isMesh||!visible(q))return;const b=new T.Box3().setFromObject(q);if(b.min.y>level+.025)hide.push(q);else n++;});for(const q of scene.children)if(q!==root&&q!==o&&(q.isMesh||q.isLine||q.isPoints))hide.push(q);waterState.submergedDrawMeshes=n;};
 o.userData.prepareTransmission=(camera)=>{renderer.getDrawingBufferSize(drawing);o.material.uniforms.screenSize.value.copy(drawing);
 const aspect=drawing.x/drawing.y,w=Math.max(128,Math.min(580,Math.round(drawing.x*.58))),h=Math.max(128,Math.min(580,Math.round(w/aspect)));if(w!==target.width||h!==target.height){target.setSize(w,h);waterState.depthTarget={width:w,height:h,approxColorDepthBytes:w*h*8,format:'RGBA8 color + unsigned int depth',scope:'attachment lower-bound bytes, not GPU allocation'};lastKey='';}
 const u=o.material.uniforms,key=camera.position.toArray().join(',')+camera.quaternion.toArray().join(',')+u.sourceWarm.value+u.useTransmission.value;
 if(key===lastKey||u.useTransmission.value===0)return;lastKey=key;
 const oldRT=renderer.getRenderTarget(),oldClips=renderer.clippingPlanes,oldBg=scene.background,oldShadow=renderer.shadowMap.autoUpdate,was=o.visible,vis=hide.map(q=>[q,q.visible]);
 const t=performance.now();try{o.visible=false;for(const [q,v]of vis)q.visible=false;scene.background=new T.Color(0x08131a);renderer.clippingPlanes=[plane];renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);waterState.transmissionRenders++;}finally{renderer.setRenderTarget(oldRT);renderer.clippingPlanes=oldClips;scene.background=oldBg;renderer.shadowMap.autoUpdate=oldShadow;o.visible=was;for(const [q,v]of vis)q.visible=v;}
 if(waterState.transmissionSamples.length<300)waterState.transmissionSamples.push(performance.now()-t);
 };
 // Reflector owns actual mirrored virtual camera/clipping. The actual moon's directional specular above replaces only the disc in the mirrored target, avoiding double count; sky remains.
 const reflect=o.onBeforeRender;o.onBeforeRender=function(r,s,c,...args){if(o.material.uniforms.useReflection.value===0)return;const moon=opts.moon,was=moon?.visible,old=performance.now();try{if(moon)moon.visible=false;reflect.call(this,r,s,c,...args);waterState.reflectionRenders++;}finally{if(moon)moon.visible=was;}if(waterState.reflectionSamples.length<300)waterState.reflectionSamples.push(performance.now()-old);};
 o.userData.opticsState=(name,on)=>{let u=o.material.uniforms;if(name==='reflection')u.useReflection.value=on?1:0;else if(name==='transmission')u.useTransmission.value=on?1:0;else if(name==='moon-glint')u.moonGlint.value=on?1:0;else if(name==='rain-impact')u.rainEnabled.value=on?1:0;else if(name==='debug-fresnel')u.debugMode.value=on?1:0;else if(name==='debug-depth')u.debugMode.value=on?2:0;else if(name==='debug-normal')u.debugMode.value=on?3:0;else if(name==='debug-reflection')u.debugMode.value=on?4:0;else if(name==='debug-transmission')u.debugMode.value=on?5:0;else if(name==='controlled-impact')u.impact.value.set(-.8,3.1,on?u.time.value-.19:-100,on?1:0);else throw Error('unknown optics QA');lastKey='';return{name,on,level,time:u.time.value};};
 o.userData.invalidate=()=>{lastKey='';};o.userData.waterState=waterState;
 return o;
}
