
// A06: The Black Sun — original 3D obsidian body and world-space construction marks.
const sphereX=48,sphereZ=-4.2,sphereGroup=new T.Group();sphereGroup.position.set(sphereX,0,sphereZ);scene.add(sphereGroup);
const sphereCore=new T.Group();sphereGroup.add(sphereCore);
const sphereMat=new T.ShaderMaterial({uniforms:{time:clock},vertexShader:common+`
uniform float time;varying vec3 p,n;
void main(){p=position;n=normal;float d=.008*sin(p.x*19.+p.z*13.+time*.54)*sin(p.y*21.-time*.72);vec3 v=position+normal*d;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}
`,fragmentShader:common+`
varying vec3 p,n;uniform float time;
void main(){vec3 N=normalize(n);float tone=fb(p.xy*7.+vec2(fb(p.xz*5.),fb(p.yz*9.)));float grain=metaNoise(p.xz*145.+p.y*62.);float light=pow(max(0.,dot(N,normalize(vec3(-.7,.6,.4)))),1.7);float veins=pow(max(0.,1.-abs(tone-.51)*12.),3.);float c=.012+light*.043+tone*tone*.067+grain*.018+veins*.018;gl_FragColor=vec4(vec3(c),1.);}
`});
const blackSphere=new T.Mesh(new T.SphereGeometry(.49,72,48),sphereMat);blackSphere.name='Black Sun — obsidian';sphereCore.add(blackSphere);
// Marks are spatial line segments in a plane through the sphere, rotating with the viewing azimuth.
const signs=new T.Group();sphereGroup.add(signs);const lines=[],lineAlpha=[];
function mark(x,y,u,v,opacity=.3){lines.push(x,y,0,u,v,0);lineAlpha.push(opacity,opacity);}
function arc(cx,cy,r,a,b,opacity){const n=Math.ceil(Math.abs(b-a)*r*45);for(let j=0;j<n;j++){let k=a+(b-a)*j/n,h=a+(b-a)*(j+1)/n;mark(cx+r*Math.cos(k),cy+r*Math.sin(k),cx+r*Math.cos(h),cy+r*Math.sin(h),opacity);}}
arc(0,0,1.28,.07,3.07,.22);arc(0,0,1.28,3.30,5.94,.12);
mark(-2.12,0,-.54,0,.36);mark(.54,0,2.12,0,.36);mark(0,.55,0,2.42,.38);mark(0,-.55,0,-1.35,.18);
for(let i=0;i<8;i++){let y=.74+i*.18,w=i%3===0?.13:.055;mark(-w,y,w,y,.30);}
arc(0,1.70,.10,0,Math.PI*2,.40);arc(0,1.70,.057,.3,5.5,.27);
mark(-.12,1.14,0,1.25,.32);mark(0,1.25,.12,1.14,.32);mark(-.09,1.04,.09,1.04,.26);
for(let i=0;i<5;i++){let a=.35+i*.53,r=1.28;mark(Math.cos(a)*(r-.025),Math.sin(a)*(r-.025),Math.cos(a)*(r+.055),Math.sin(a)*(r+.055),.32);}
const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(lines,3));sg.setAttribute('opacity',new T.Float32BufferAttribute(lineAlpha,1));
const marks=new T.LineSegments(sg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:'attribute float opacity;varying float a;void main(){a=opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(.045),a);}' }));signs.add(marks);
// Raymarched broken column of ink, with independently evolving ground and floating densities.
const sphereVolume=new T.Mesh(new T.BoxGeometry(4.8,4.4,3.8),new T.ShaderMaterial({side:T.FrontSide,transparent:true,depthWrite:false,uniforms:{time:clock,center:{value:new T.Vector3(sphereX,2.15,sphereZ)},ballY:{value:2.65}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:common+`
varying vec3 w;uniform float time,ballY;uniform vec3 center;
float sn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 h=i.xy+vec2(17.,43.)*i.z;
float a=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);h+=vec2(17.,43.);float b=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);return mix(a,b,f.z);}
float den(vec3 p){float h=p.y+2.15,t=time*.44;vec3 d=p-vec3(0.,ballY-2.15,0.);float radial=length(d);
float low=exp(-dot(p.xz+vec2(.08*sin(h*6.+t),0.),p.xz+vec2(.08*sin(h*6.+t),0.))/(.08+.12*h))*exp(-pow((h-.48)/.55,2.));
float filament=exp(-pow((p.x+.27*sin(h*5.+t)+.12*h)/(.13+.10*h),2.)-pow((p.z-.12*cos(h*5.+t))/.26,2.))*smoothstep(.12,.48,h)*(1.-smoothstep(2.05,2.48,h))*.48;
float halo=exp(-pow((radial-.62)/.32,2.))*.36*(.5+.5*sin(d.x*5.+d.y*3.-t));
float broken=exp(-dot(d-vec3(-.95,.12,0.),d-vec3(-.95,.12,0.))*2.2)*.37;
float noise=sn(p*4.+vec3(t*.20,-t*.6,0.))*.58+sn(p*10.+vec3(-t*.2,-t,0.))*.29+sn(p*23.+vec3(0.,-t*1.6,t*.1))*.13;
return max(0.,(low*1.7+filament+halo+broken)*(noise-.29)*3.4-.035);}
void main(){vec3 ro=cameraPosition-center,rd=normalize(w-cameraPosition),extent=vec3(2.4,2.2,1.9);
vec3 safe=mix(vec3(-1.),vec3(1.),step(vec3(0.),rd))*max(abs(rd),vec3(.00001));vec3 a=(-extent-ro)/safe,b=(extent-ro)/safe,mn=min(a,b),mx=max(a,b);
float lo=max(0.,max(mn.x,max(mn.y,mn.z))),hi=min(mx.x,min(mx.y,mx.z));if(hi<=lo)discard;
float ds=(hi-lo)/28.,op=0.,j=.125+metaHash(floor(gl_FragCoord.xy))*.75;
for(int i=0;i<28;i++){vec3 p=ro+rd*(lo+(float(i)+j)*ds);float h=p.y+2.15;if(h<0.)continue;vec3 ball=vec3(0.,ballY-2.15,0.);if(length(p-ball)<.49)break;float x=1.-exp(-den(p)*ds*3.);op+=(1.-op)*x;if(op>.97)break;}
gl_FragColor=vec4(vec3(.018),op);}
`}));sphereVolume.position.set(0,2.15,0);sphereGroup.add(sphereVolume);
// Independent particles emerge from the earth, swirl, disperse and fade smoothly.
const sunCount=6000,sunP=new Float32Array(sunCount*3),sunS=new Float32Array(sunCount*4);
for(let i=0;i<sunCount;i++){sunP.set([tr(),tr(),tr()],i*3);sunS.set([tr()*6.283,tr(),tr(),tr()],i*4);}
const sunG=new T.BufferGeometry();sunG.setAttribute('position',new T.BufferAttribute(sunP,3));sunG.setAttribute('spec',new T.BufferAttribute(sunS,4));
const sunDust=new T.Points(sunG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,ballY:sphereVolume.material.uniforms.ballY},vertexShader:common+`
uniform float time,ballY;attribute vec4 spec;varying float alpha;
void main(){float u=fract(position.x+time*(.065+spec.y*.07)),a=spec.x+u*9.-time*.45;
float radius=(.12+u*.87)*(.42+spec.z*.9);vec3 p=vec3(cos(a)*radius-.45*u*u,u*ballY*.96,sin(a)*radius*.65);
if(position.z>.74){float k=fract(position.y+time*.07);p=vec3(cos(a)*(.56+k*.9)-k*.5,ballY+(spec.y-.5)*(.7+k*.7),sin(a)*(.56+k*.9));u=k;}
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((1.+spec.w*1.3)*7./max(1.,-mv.z),1.,3.);alpha=sin(u*3.14159)*(.08+.47*spec.w);}
`,fragmentShader:'varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.015),alpha*(1.-smoothstep(.1,.5,d)));}'}));sunDust.frustumCulled=false;sphereGroup.add(sunDust);
let sphereAngle=0,sphereY=2.65;function updateSun(t,a){sphereY=2.65+.075*Math.sin(t*.65);sphereCore.position.y=sphereY;sphereCore.rotation.y=t*.09;signs.position.y=sphereY;signs.rotation.y=a;sphereVolume.material.uniforms.ballY.value=sphereY;sphereAngle=a;}
