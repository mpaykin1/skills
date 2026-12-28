/*
 * Original visual-only game effect adapter. No weapons, damage, sound or real-world blast model.
 * Host provides authorized scene geometry, verified anchors, camera and optional opaque depth.
 * Artistic units: sizes/times/trajectories specify screen-space staging, not physical explosives.
 */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const v3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite), norm=p=>{const l=Math.hypot(...p)||1;return p.map(v=>v/l);};
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
export function seededRng(seed){let n=seed>>>0;return()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const rand=(rng,a,b)=>mix(a,b,rng());const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const KIND={SMOKE:0,FIRE:1,SPARK:2,MOTE:3,HAZE:4,HALO:5};
const config={
 smoke:{kind:KIND.SMOKE,life:[2.8,5.3],radius:[.24,.64],spread:[.27,.95],rise:[.19,.52],opacity:[.24,.57],aspect:[.85,1.35],delay:[.04,.68]},
 fire:{kind:KIND.FIRE,life:[.54,1.48],radius:[.22,.71],spread:[.45,1.3],rise:[.15,.48],opacity:[.60,.96],aspect:[.76,1.28],delay:[0,.31]},
 spark:{kind:KIND.SPARK,life:[.27,1.21],radius:[.011,.032],spread:[.18,1.72],rise:[-.13,.48],opacity:[.72,1],aspect:[3.6,13],delay:[.02,.41]},
 mote:{kind:KIND.MOTE,life:[.73,2.8],radius:[.022,.086],spread:[.24,1.03],rise:[-.09,.57],opacity:[.38,.92],aspect:[1.1,2.4],delay:[.05,.62]},
 haze:{kind:KIND.HAZE,life:[1.8,4.4],radius:[.72,1.55],spread:[.20,.67],rise:[.04,.19],opacity:[.085,.23],aspect:[1.10,1.70],delay:[.04,.63]},
 halo:{kind:KIND.HALO,life:[.13,.61],radius:[.63,1.57],spread:[0,.05],rise:[0,.04],opacity:[.42,.90],aspect:[.85,1.35],delay:[0,.08]}
};
export const EVENT_PROFILES=Object.freeze({
 distantFlash:{layers:[['halo',2],['haze',7],['mote',7]],duration:[.18,.40],light:[.48,.83],range:[1.8,2.7],palette:'gold',spread:.65},
 rollingFire:{layers:[['halo',1],['fire',24],['smoke',18],['spark',22],['mote',11]],duration:[.8,1.5],light:[.90,1.55],range:[2.4,3.7],palette:'copper',spread:1.0},
 cascadingSparks:{layers:[['spark',48],['mote',12],['smoke',6],['halo',1]],duration:[.34,.68],light:[.24,.58],range:[1.1,2.0],palette:'cream',spread:.74},
 lingeringSmoke:{layers:[['smoke',28],['haze',8],['mote',5]],duration:[.65,1.2],light:[.03,.16],range:[.8,1.5],palette:'ash',spread:1.05},
 emissiveMotes:{layers:[['mote',34],['spark',12],['smoke',4]],duration:[.32,.81],light:[.10,.28],range:[.9,1.7],palette:'amber',spread:.95},
 fogLightPulse:{layers:[['haze',13],['halo',1],['smoke',7]],duration:[.5,1.3],light:[.37,.75],range:[2.3,4.2],palette:'tealGold',spread:.65},
 secondaryEmberBloom:{layers:[['fire',10],['smoke',13],['spark',15],['mote',16]],duration:[.48,1.22],light:[.36,.78],range:[1.9,2.8],palette:'redGold',spread:.75}
});
const palettes={gold:[1,.62,.24],copper:[1,.42,.12],cream:[1,.79,.46],ash:[.32,.35,.37],amber:[1,.48,.10],tealGold:[.72,.62,.33],redGold:[.95,.30,.13]};
function makeParticle(layer,rng,idx,event,profile){
 const c=config[layer],a=rand(rng,0,Math.PI*2),g=rand(rng,.13,1),d=[Math.cos(a)*g,rand(rng,-.16,.32),Math.sin(a)*g];
 const color=palettes[profile.palette].map(x=>clamp(x*rand(rng,.83,1.14),0,1.4));
 if(layer==='smoke')for(let i=0;i<3;i++)color[i]=mix([.30,.34,.38][i],color[i],.11);
 if(layer==='haze')for(let i=0;i<3;i++)color[i]=mix([.32,.38,.44][i],color[i],.26);
 let delayed=rand(rng,...c.delay),life=rand(rng,...c.life),rise=rand(rng,...c.rise),spread=rand(rng,...c.spread)*profile.spread;
 if(event.kind==='cascadingSparks'&&layer==='spark'){delayed+=idx*.011;rise=-rand(rng,.28,.66);spread*=.58;}
 if(event.kind==='lingeringSmoke'&&layer==='smoke'){life*=1.6;delayed+=idx*.055;rise*=1.23;}
 if(event.kind==='emissiveMotes'&&layer==='mote'){delayed+=idx*.018;life*=1.16;}
 if(event.kind==='fogLightPulse'&&layer==='haze'){life*=1.18;delayed+=idx*.035;}
 if(event.kind==='distantFlash'&&layer==='halo'){life*=.92;spread=0;}
 return {kind:c.kind,layer,life,delay:delayed,radius:rand(rng,...c.radius),spread,rise,d,seed:rand(rng,0,257),angle:rand(rng,-Math.PI,Math.PI),twist:rand(rng,-1.2,1.2),opacity:rand(rng,...c.opacity),aspect:rand(rng,...c.aspect),tint:color,motion:[rand(rng,.6,1.5),rand(rng,.5,1.5),rand(rng,-1,1)],id:idx};
}
function animatedParticle(event,p,age){
 const t=age-p.delay;if(t<0||t>=p.life)return null;
 const f=clamp(t/p.life),s=event.scale,dir=p.d,kind=p.kind,sway=Math.sin(p.seed*.091+t*p.motion[0])*p.motion[2],phase=t*p.motion[1];
 const e=(1-Math.exp(-t*(kind===KIND.FIRE?2.9:kind===KIND.SPARK?1.4:1.15))),m=kind===KIND.SPARK||kind===KIND.MOTE;
 // Stylized path; short visual arcs, turbulent drift and gravity-like aesthetic only.
 const horiz=p.spread*e*(m?1.3:1),num=kind===KIND.SPARK?-.32:kind===KIND.MOTE?-.045:0;
 const pos=[event.position[0]+s*(dir[0]*horiz+.055*sway*t),event.position[1]+s*(dir[1]*horiz+p.rise*t+num*t*t+.025*Math.sin(phase+p.seed)),event.position[2]+s*(dir[2]*horiz+.052*Math.cos(phase+p.seed)*t)];
 const v=[s*(dir[0]*p.spread*.72*Math.exp(-t)+.07*Math.cos(phase)),s*(p.rise+2*num*t),s*(dir[2]*p.spread*.72*Math.exp(-t)+.07*Math.sin(phase))];
 const grow=kind===KIND.SMOKE?mix(.68,2.6,smooth(0,1,f)):kind===KIND.HAZE?mix(.68,2.1,f):kind===KIND.FIRE?mix(.45,1.22,smooth(0,.45,f))*mix(1,.78,smooth(.62,1,f)):kind===KIND.HALO?mix(.5,1.65,smooth(0,1,f)):mix(1,.58,f);
 const fade=smooth(0,kind===KIND.HALO?.08:.14,f)*(1-smooth(kind===KIND.SMOKE?.54:kind===KIND.HAZE?.48:.42,1,f));
 let tint=p.tint.slice();if(kind===KIND.FIRE||kind===KIND.SPARK||kind===KIND.MOTE){const cold=smooth(.16,.95,f);tint=tint.map((a,i)=>mix(a,[.62,.10,.025][i],cold*.83));}
 return {id:event.eventId*10000+p.id,kind,position:pos,velocity:v,radius:s*p.radius*grow,aspect:p.aspect,opacity:p.opacity*fade,age:f,tint,seed:p.seed,angle:p.angle+p.twist*t,heat:1-smooth(.18,1,f),layer:p.layer};
}
export class IndustrialVFXTimeline {
 constructor({seed=1,maxParticles=768,maxEvents=16,maxLights=3,wind=[0,0,0],reducedMotion=false}={}){
  if(!Number.isInteger(maxParticles)||maxParticles<1||maxParticles>4096||!Number.isInteger(maxEvents)||maxEvents<1||maxEvents>64||!Number.isInteger(maxLights)||maxLights<0||maxLights>8||!v3(wind))throw Error('bounded VFX contract');
  this.seed=seed>>>0;this.maxParticles=maxParticles;this.maxEvents=maxEvents;this.maxLights=maxLights;this.wind=wind.slice();this.reducedMotion=!!reducedMotion;this.events=[];this.serial=0;this.time=0;
 }
 /** An explicitly authored/verified visual anchor is required. No auto-placement inside unknown geometry. */
 add({kind,position,time=0,scale=1,seed,anchorId}){
  const prof=EVENT_PROFILES[kind];if(!prof||!v3(position)||!Number.isFinite(time)||time<0||!Number.isFinite(scale)||scale<.05||scale>20||typeof anchorId!=='string'||!anchorId)throw Error('valid authorized visual event anchor required');
  if(this.events.length>=this.maxEvents)throw Error('event budget exceeded');
  const eventId=this.serial++,r=seededRng((seed===undefined?this.seed^Math.imul(eventId+1,0x9e3779b9):seed)>>>0);
  const event={eventId,kind,position:position.slice(),time,scale,anchorId,particles:[],light:rand(r,...prof.light),duration:rand(r,...prof.duration),range:rand(r,...prof.range)*scale,tint:palettes[prof.palette].map(v=>clamp(v*rand(r,.85,1.1),0,1.4))};
  let i=0;for(const [layer,n] of prof.layers)for(let k=0;k<n;k++)event.particles.push(makeParticle(layer,r,i++,event,prof));
  event.end=event.time+Math.max(event.duration,...event.particles.map(p=>p.delay+p.life));this.events.push(event);return eventId;
 }
 setTime(seconds){if(!Number.isFinite(seconds)||seconds<0)throw Error('invalid VFX time');this.time=seconds;}
 update(dt){if(!Number.isFinite(dt)||dt<0)throw Error('invalid VFX update');this.time+=dt;}
 clear(){this.events=[];this.time=0;this.serial=0;}
 sample({eye=[0,0,10],forward=[0,0,-1],time=this.time,visible=()=>true}={}){
  if(!v3(eye)||!v3(forward)||Math.hypot(...forward)<1e-8||!Number.isFinite(time)||time<0)throw Error('valid world camera/time required');
  const f=norm(forward),out=[],lights=[];
  for(const e of this.events){const age=time-e.time;if(age<0||time>=e.end||!visible(e))continue;
   for(const p of e.particles){let q=animatedParticle(e,p,age);if(!q||q.opacity<.002)continue;
    // Wind acts in visual world units, leaving emitter source anchor immutable.
    for(let i=0;i<3;i++)q.position[i]+=this.wind[i]*Math.max(0,age-p.delay)*(q.kind===KIND.SMOKE||q.kind===KIND.HAZE?.75:.20);
    if(this.reducedMotion){q.opacity*=q.kind===KIND.HALO?.32:.88;q.velocity=q.velocity.map(v=>v*.72);}
    q.depth=dot(q.position.map((v,k)=>v-eye[k]),f);if(q.depth<=.02)continue;out.push(q);
   }
   const t=age/e.duration;if(t<1){let envelope=smooth(0,.13,t)*(1-smooth(.24,1,t));if(this.reducedMotion)envelope*=.52;
    const intensity=e.light*envelope,dp=Math.hypot(...e.position.map((v,i)=>v-eye[i]));if(intensity>.001)lights.push({position:e.position.slice(),color:e.tint.slice(),intensity,range:e.range,score:intensity/(1+dp*.035),eventId:e.eventId});}
  }
  // Oldest/least visible particles lose only over-budget slots; never an unbounded allocation.
  if(out.length>this.maxParticles){out.sort((a,b)=>(b.opacity*b.radius-a.opacity*a.radius)||a.id-b.id);out.length=this.maxParticles;}
  // One globally back-to-front premultiplied batch, with additive emission represented by RGB and low alpha.
  out.sort((a,b)=>b.depth-a.depth||a.id-b.id);lights.sort((a,b)=>b.score-a.score||a.eventId-b.eventId);
  return {time,particles:out,lights:lights.slice(0,this.maxLights),activeEvents:this.events.filter(e=>time>=e.time&&time<e.end&&visible(e)).length};
 }
}
// Actual production GLSL: shared by the Three.js host and the native Mesa proof.
// The three attributes store centers, velocities and visual shape, no external bitmap.
export const VERTEX_SHADER=`
precision highp float;
in vec3 position;in vec3 aCenter;in vec3 aVelocity;in vec4 aVisual;in vec4 aAux;in vec3 aTint;
uniform mat4 modelViewMatrix,projectionMatrix;
out vec2 vLocal;flat out vec4 vVisual;flat out vec4 vAux;flat out vec3 vTint;out float vDepth;
void main(){
 vec4 center=modelViewMatrix*vec4(aCenter,1.);vec3 vel=mat3(modelViewMatrix)*aVelocity;
 float kind=aAux.x,a=aAux.z;vec2 y=vec2(-sin(a),cos(a));
 if(kind>1.5&&kind<3.5){vec2 d=vel.xy;float l=length(d);if(l>.0001)y=d/l;}
 vec2 x=vec2(y.y,-y.x);vec2 off=(x*position.x+y*position.y*aVisual.y)*aVisual.x;
 gl_Position=projectionMatrix*(center+vec4(off,0.,0.));
 vLocal=position.xy;vDepth=-center.z;vVisual=aVisual;vAux=aAux;vTint=aTint;
}
`;
export const FRAGMENT_SHADER=`
precision highp float;
in vec2 vLocal;flat in vec4 vVisual;flat in vec4 vAux;flat in vec3 vTint;in float vDepth;
uniform float uTime,uUseDepth,uQuality,uOutputSRGB;
uniform vec2 uResolution,uNearFar;
uniform sampler2D uOpaqueDepth;
out vec4 outColor;
float hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){return .56*n3(p)+.28*n3(p*2.07+vec3(7.1,2.9,4.3))+.16*n3(p*4.12+vec3(1.4,8.2,3.7));}
float displayDepth(float z){float n=uNearFar.x,f=uNearFar.y;return (2.*n*f)/(f+n-(z*2.-1.)*(f-n));}
float linearToSrgb(float x){return x<=.0031308?12.92*x:1.055*pow(max(x,0.),.4166667)-.055;}
vec3 toDisplay(vec3 c){return uOutputSRGB>.5?vec3(linearToSrgb(c.r),linearToSrgb(c.g),linearToSrgb(c.b)):c;}
vec3 displayPremul(vec3 c,float a){return uOutputSRGB>.5?toDisplay(c/max(a,.0001))*a:c;}
vec3 displayEmission(vec3 c){return uOutputSRGB>.5?toDisplay(clamp(c,vec3(0.),vec3(1.))):c;}
void main(){
 vec2 uv=vLocal;float kind=vAux.x,seed=vAux.y,heat=vAux.w,age=vVisual.w,opacity=vVisual.z,radius=vVisual.x;
 float r2=dot(uv,uv);if(r2>1.04||opacity<.001)discard;
 float depthDist=1e5;if(uUseDepth>.5){float z=texture(uOpaqueDepth,gl_FragCoord.xy/uResolution).r;depthDist=displayDepth(z);}
 if(kind<1.5 || (kind>3.5&&kind<4.5)){
  // Integrate a turbulent density field through a local puff, not a static sprite.
  // Clip the ray against the real opaque source depth if provided by the host.
  float halfChord=sqrt(max(0.,1.-r2)),front=vDepth-radius*halfChord;
  float span=clamp((depthDist-front)/max(.001,2.*radius*halfChord),0.,1.);
  float travel=2.*halfChord*span;if(travel<.0001)discard;
  float T=1.,a=0.;vec3 C=vec3(0.);
  float ns=uQuality>.5?7.:4.;
  vec3 drift=vec3(seed*.037,-age*1.55+uTime*.032,seed*.061);
  for(int i=0;i<7;i++){if(float(i)>=ns)break;
   float q=(float(i)+.5)/ns;vec3 p=vec3(uv,mix(-halfChord,-halfChord+travel,q));
   float rr=length(p);float shell=max(0.,1.-rr);float detail=fb3(p*4.6+drift);
   float warp=.39*(detail-.52),rho=max(0.,shell+warp)*smoothstep(.18,.78,detail+.18*shell);
   float shade=.38+.62*fb3(p*1.8+drift+vec3(.8,1.2,-.6));
   float extinction=kind>.5&&kind<1.5?2.65:kind>3.5?.68:1.62;
   float da=1.-exp(-rho*extinction*travel/ns*opacity);
   vec3 c=vTint*(.26+.47*shade);
   if(kind>.5&&kind<1.5){float h=clamp(heat*.70+detail*.46,0.,1.);vec3 fire=mix(vec3(.32,.024,.006),vTint*1.30,smoothstep(.07,.73,h));fire=mix(fire,vec3(1.62,1.18,.65),pow(smoothstep(.76,.99,h),2.));c=fire*(.62+shade*.55);}
   if(kind>3.5)c*=.72+.38*shade;
   C+=T*da*c;a+=T*da;T*=1.-da;
  }
  float edge=1.-smoothstep(.78,1.03,sqrt(r2));a*=edge;C*=edge;
  if(kind>.5&&kind<1.5){float baseA=a;C*=mix(.72,1.18,heat);a*=.78;
   if(a<.002&&length(C)<.002)discard;
   outColor=vec4(uOutputSRGB>.5?displayPremul(C,baseA):C,clamp(a,0.,.98));return;}
  if(a<.002&&length(C)<.002)discard;outColor=vec4(displayPremul(C,a),clamp(a,0.,.98));return;
 }
 float soft=uUseDepth>.5?smoothstep(0.,max(.02,radius*.85),depthDist-vDepth):1.;
 if(kind>1.5&&kind<2.5){float taper=pow(max(0.,1.-abs(uv.y)),.65);float core=exp(-uv.x*uv.x*28.)*taper;float fringe=exp(-uv.x*uv.x*7.)*taper*.27;float p=(core+fringe)*opacity*soft;outColor=vec4(toDisplay(vTint)*p*(.75+1.48*heat),p*.07);}
 else if(kind>2.5&&kind<3.5){float rr=sqrt(r2);float angular=.82+.18*sin(atan(uv.y,uv.x)*5.+seed);float p=pow(max(0.,1.-rr),1.8)*angular*opacity*soft;outColor=vec4(toDisplay(vTint)*p*(.72+.96*heat),p*.07);}
 else{float rr=sqrt(r2);float cloud=fb3(vec3(uv*2.+seed*.05,uTime*.055));float h=exp(-rr*rr*5.8)*(1.-smoothstep(.66,1.02,rr))*(.72+.28*cloud)*opacity*soft;outColor=vec4(toDisplay(vTint)*h*(.4+1.10*heat),h*.045);}
}
`;
/** Typed frame pack used both by the production Three adapter and CPU/native QA. */
export function packFrame(sample,capacity){
 if(sample.particles.length>capacity)throw Error('particle budget');
 const count=sample.particles.length,center=new Float32Array(count*3),velocity=new Float32Array(count*3),visual=new Float32Array(count*4),aux=new Float32Array(count*4),tint=new Float32Array(count*3);
 sample.particles.forEach((p,i)=>{center.set(p.position,i*3);velocity.set(p.velocity,i*3);visual.set([p.radius,p.aspect,p.opacity,p.age],i*4);aux.set([p.kind,p.seed,p.angle,p.heat],i*4);tint.set(p.tint,i*3);});
 return {count,center,velocity,visual,aux,tint};
}
/** Compatible with existing Car Effects world-space host injection. Always remove matching legacy effect calls. */
export function createIndustrialVFX(T,scene,{timeline=new IndustrialVFXTimeline(),quality=1,outputSRGB=false,renderOrder=30,lightMultiplier=1.0}={}){
 if(!T?.RawShaderMaterial||!T?.InstancedBufferGeometry||!scene?.add)throw Error('Three/WebGL2 host required');
 const root=new T.Group();root.name='META original procedural industrial visual effects';scene.add(root);
 const geo=new T.InstancedBufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));geo.setIndex([0,1,2,0,2,3]);
 const specs={aCenter:3,aVelocity:3,aVisual:4,aAux:4,aTint:3},attrs={};
 for(const [n,k] of Object.entries(specs)){attrs[n]=new T.InstancedBufferAttribute(new Float32Array(timeline.maxParticles*k),k);attrs[n].setUsage(T.DynamicDrawUsage);geo.setAttribute(n,attrs[n]);}geo.instanceCount=0;
 const uniforms={uTime:{value:0},uUseDepth:{value:0},uQuality:{value:quality},uOutputSRGB:{value:outputSRGB?1:0},uResolution:{value:new T.Vector2(1,1)},uNearFar:{value:new T.Vector2(.1,100)},uOpaqueDepth:{value:null}};
 const mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VERTEX_SHADER,fragmentShader:FRAGMENT_SHADER,uniforms,transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,premultipliedAlpha:true,toneMapped:false});
 const mesh=new T.Mesh(geo,mat);mesh.name='Procedural visual VFX instanced volume puffs';mesh.frustumCulled=false;mesh.renderOrder=renderOrder;root.add(mesh);
 const lights=[];for(let i=0;i<timeline.maxLights;i++){const l=new T.PointLight(0xffaa55,0,1,2);l.castShadow=false;root.add(l);lights.push(l);}
 const eye=new T.Vector3(),forward=new T.Vector3(),vp=new T.Vector2();let disposed=false,enabled=true;
 return {timeline,root,mesh,lights,add:e=>timeline.add(e),setEnabled(v){enabled=!!v;mesh.visible=enabled;if(!enabled)for(const l of lights)l.intensity=0;},update(dt,{camera,renderer,opaqueDepth=null,visible}={}){
  if(disposed||!enabled)return {particles:0,lights:0};if(!camera?.isPerspectiveCamera)throw Error('perspective camera and real host rendering required');
  timeline.update(dt);camera.updateMatrixWorld();camera.getWorldPosition(eye);camera.getWorldDirection(forward);
  const sample=timeline.sample({eye:eye.toArray(),forward:forward.toArray(),visible});const frame=packFrame(sample,timeline.maxParticles);
  for(const [attr,key] of [['aCenter','center'],['aVelocity','velocity'],['aVisual','visual'],['aAux','aux'],['aTint','tint']]){attrs[attr].array.set(frame[key]);attrs[attr].needsUpdate=true;}
  geo.instanceCount=frame.count;mat.depthTest=!opaqueDepth;uniforms.uTime.value=sample.time;uniforms.uNearFar.value.set(camera.near,camera.far);uniforms.uUseDepth.value=opaqueDepth?1:0;uniforms.uOpaqueDepth.value=opaqueDepth;
  if(renderer){renderer.getDrawingBufferSize(vp);uniforms.uResolution.value.copy(vp);}else if(opaqueDepth)throw Error('opaque depth needs actual render resolution');
  for(let i=0;i<lights.length;i++){const l=lights[i],s=sample.lights[i];if(!s){l.intensity=0;continue;}l.position.fromArray(s.position);l.color.setRGB(...s.color);l.intensity=s.intensity*lightMultiplier;l.distance=s.range;}
  return {particles:frame.count,lights:sample.lights.length,activeEvents:sample.activeEvents,depthFade:!!opaqueDepth};
 },dispose(){if(disposed)return;disposed=true;for(const l of lights)l.intensity=0;root.removeFromParent();geo.dispose();mat.dispose();timeline.clear();}};
}
