// Atlas SDF bridge: one renderer, one depth buffer and simulation clock.
const sdfAssets=[],sdfLive=[];
function bytes64(s){let raw=atob(s),out=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out;}
async function initSdfAssets(){
 try{
 const zipped=bytes64(SDF_PACK);
 const data=JSON.parse(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
 for(const a of data){let p=new Int16Array(bytes64(a.p).buffer),n=new Int8Array(bytes64(a.n).buffer),ix=new Uint16Array(bytes64(a.i).buffer);
 const y=globalHeight(a.x,a.z)-a.min[1]*a.scale+.08;
 let v=new Float32Array(a.vertices*9);
 for(let k=0;k<a.vertices;k++){let q=k*3,j=k*9;v[j]=p[q]/4096*a.scale+a.x;v[j+1]=p[q+1]/4096*a.scale+y;v[j+2]=p[q+2]/4096*a.scale+a.z;v[j+3]=n[q]/127;v[j+4]=n[q+1]/127;v[j+5]=n[q+2]/127;v[j+6]=a.mat;}
 let m=buffer(v,9,[[0,3,0],[1,3,3],[2,1,6],[3,2,7]]);gl.bindVertexArray(m.vao);let ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);sdfAssets.push({...a,vao:m.vao,count:ix.length});
 }
 }catch(e){console.error('SDF asset decode:',e.message);}
}
const sp=SP_COMPILED;
const spPlaces=[{x:4.8,z:4.7,s:2.8,phase:0},{x:8.6,z:-4.6,s:3.4,phase:1.2},{x:-6.5,z:5.9,s:3.0,phase:2.4}];
const spHeader='#version 300 es\nprecision highp float;precision highp int;\n#define USE_PBR\n#define HEMISPHERE_LIGHT\nuniform vec3 eye,fw,rt,up,anchor;uniform vec2 res;uniform float lens,objectScale;uniform sampler2D glyphs,uCausticAtlas;out vec4 frag;const int MAX_ITERATIONS=84;const float STEP_SIZE_CONSTANT=.65;vec3 rayDir=vec3(0,0,-1);\n#define cameraPosition vec3(0,0,3)\n#define worldPos vec4(rayDir,1.)\n';
const spFooter=`
float sd(vec3 p){return surfaceDistance((p-anchor)/objectScale)*objectScale;}
vec3 normalAt(vec3 p){vec2 e=vec2(.006,0);return normalize(vec3(sd(p+e.xyy)-sd(p-e.xyy),sd(p+e.yxy)-sd(p-e.yxy),sd(p+e.yyx)-sd(p-e.yyx)));}
float inkAt(vec2 q,float c){vec2 g=q/c;float id=3.+floor(fract(sin(dot(floor(g),vec2(127.1,311.7)))*43758.5453)*3.);return texture(glyphs,vec2((id+fract(g.x))/12.,fract(g.y))).r;}
void main(){vec2 uv=(2.*gl_FragCoord.xy-res)/res.y;rayDir=normalize(fw+(uv.x*rt+uv.y*up)/lens);vec3 oc=eye-anchor;float b=dot(oc,rayDir),r=objectScale*.91,h=b*b-dot(oc,oc)+r*r;if(h<0.)discard;float near=max(.12,-b-sqrt(h)),far=-b+sqrt(h);if(far<near)discard;float t=near;bool hit=false;for(int i=0;i<84;i++){float d=sd(eye+rayDir*t);if(d<.004+t*.00015){hit=true;break;}t+=max(.004,d*.65);if(t>far)break;}if(!hit)discard;
vec3 p=eye+rayDir*t,n=normalAt(p),q=(p-anchor)/objectScale;ShadedMaterial sm=shade(q,n);vec3 l=normalize(vec3(-.7,.55,.42));vec3 w=pow(abs(n),vec3(5));w/=max(.001,w.x+w.y+w.z);float cell=max(.055,t*.004);vec3 local=p-anchor;float ink=dot(w,vec3(inkAt(local.yz,cell),inkAt(local.xz,cell),inkAt(local.xy,cell)));float a=clamp(sd(p+n*.22)/.22,.25,1.);float pulse=texture(uCausticAtlas,local.xz*.24+vec2(time*.025,-time*.018)).r;vec3 col=sm.mat.albedo*(.57+.43*max(dot(n,l),0.))*(.87+.36*ink)*(.67+.33*a)+sm.mat.albedo*pulse*.10+vec3(.85,.72,.54)*pow(max(dot(reflect(-l,n),-rayDir),0.),24.)*sm.mat.metallic*.55;col=mix(col,vec3(.37,.49,.49),(1.-exp(-t*.0055))*.85);float z=dot(p-eye,fw);if(z<=.12)discard;gl_FragDepth=clamp(.5+.5*(1.0001-.2/z),0.,1.);frag=vec4(pow(max(col,0.),vec3(.91)),1.);}
`;
function initSdfLive(){for(let i=0;i<sp.presets.length;i++){let p=sp.presets[i],a=spPlaces[i],base=globalHeight(a.x,a.z),anchor=[a.x,base+a.s*.65,a.z];try{let o=prog(sv,spHeader+p.uniforms+sp.starter+p.geo+'\n'+p.color+spFooter);sdfLive.push({o,anchor,s:a.s,phase:a.phase,name:p.name})}catch(e){console.error('SDF shader '+p.name+': '+e.message);}}}
function sdfScissor(anchor,r,E,F,Rt,Up,lens){const W=canvas.width,H=canvas.height;let x0=W,y0=H,x1=0,y1=0;for(let x of [-r,r])for(let y of [-r,r])for(let z of [-r,r]){let d=[anchor[0]+x-E[0],anchor[1]+y-E[1],anchor[2]+z-E[2]],dep=d[0]*F[0]+d[1]*F[1]+d[2]*F[2];if(dep<.2)return [0,0,W,H];let a=W*.5+(d[0]*Rt[0]+d[1]*Rt[1]+d[2]*Rt[2])*lens*H/(2*dep),b=H*.5+(d[0]*Up[0]+d[1]*Up[1]+d[2]*Up[2])*lens*H/(2*dep);x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,a);y1=Math.max(y1,b);}x0=Math.max(0,Math.floor(x0)-2);y0=Math.max(0,Math.floor(y0)-2);x1=Math.min(W,Math.ceil(x1)+2);y1=Math.min(H,Math.ceil(y1)+2);return [x0,y0,Math.max(0,x1-x0),Math.max(0,y1-y0)];}
function drawSdf(E,F,Rt,Up,lens,visible){
 for(let a of sdfAssets)if(visible([a.x,a.z],6)){uniforms(world,Math.max(0,a.scene),E,F,Rt,Up,lens);gl.bindVertexArray(a.vao);gl.drawElements(gl.TRIANGLES,a.count,gl.UNSIGNED_SHORT,0);}
 for(let a of sdfLive){let d=Math.hypot(...sub(E,a.anchor));if(d>78||!visible([a.anchor[0],a.anchor[2]],a.s))continue;let rect=sdfScissor(a.anchor,a.s*.91,E,F,Rt,Up,lens);if(!rect[2]||!rect[3])continue;gl.enable(gl.SCISSOR_TEST);gl.scissor(...rect);uniforms(a.o,0,E,F,Rt,Up,lens);let o=a.o;gl.uniform3fv(loc(o,'anchor'),a.anchor);gl.uniform1f(loc(o,'objectScale'),a.s);gl.uniform1f(loc(o,'time'),time+a.phase);gl.uniform1f(loc(o,'stepSize'),.65);gl.uniform1f(loc(o,'opacity'),1);gl.uniform1f(loc(o,'_scale'),1);gl.uniform2f(loc(o,'resolution'),canvas.width,canvas.height);gl.uniform3f(loc(o,'mouse'),0,0,0);gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);}
}
initSdfLive();initSdfAssets();
