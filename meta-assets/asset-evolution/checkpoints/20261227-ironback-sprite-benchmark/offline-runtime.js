const gl=document.querySelector('canvas').getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});
const state=window.testState={ready:false,errors:[],frames:0,clip:null,frame:null,images:0};
try{
if(!gl)throw Error('WebGL2 missing');const vs=`#version 300 es
precision highp float;uniform vec3 eye,right,up,forward,mid;uniform float aspect,width,bottom,dy,layerCount,res;out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1:0),float((gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1:0));float i=float(gl_InstanceID);vec3 w=vec3(mid.x+(p.x-.5)*width,bottom+(i+.5)*dy,mid.z+(p.y-.5)*width);vec3 d=w-eye;float z=dot(d,forward);gl_Position=vec4(dot(d,right)/.334595/aspect,dot(d,up)/.334595,z*1.0002667-.1445,z);uv=vec2((mod(i,6.)+p.x)/6.,(floor(i/6.)+p.y)/ceil(layerCount/6.));}`;
const fs=`#version 300 es
precision highp float;uniform sampler2D atl;in vec2 uv;out vec4 color;void main(){vec4 p=texture(atl,uv);if(p.a<.05)discard;color=p;}`;
const make=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
const pr=gl.createProgram();gl.attachShader(pr,make(gl.VERTEX_SHADER,vs));gl.attachShader(pr,make(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
const loc=n=>gl.getUniformLocation(pr,n),v=(n,a)=>gl.uniform3fv(loc(n),a),f=(n,a)=>gl.uniform1f(loc(n),a);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a);return a.map(x=>x/l)};
gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(48/255,56/255,64/255,1);gl.uniform1i(loc('atl'),0);
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
let theta=.85,phi=.36,zoom=3.2,prev=-1,start=performance.now(),drag=false,oldX=0,oldY=0;const canvas=gl.canvas;
canvas.onpointerdown=e=>{drag=true;oldX=e.clientX;oldY=e.clientY;canvas.setPointerCapture(e.pointerId)};canvas.onpointerup=canvas.onpointercancel=()=>drag=false;canvas.onpointermove=e=>{if(drag){theta+=(e.clientX-oldX)*.008;phi=Math.max(-.8,Math.min(1.2,phi+(e.clientY-oldY)*.005));oldX=e.clientX;oldY=e.clientY}};canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(1.2,Math.min(12,zoom*Math.exp(e.deltaY*.001)))};
const clips=DATA.clips,imgs=[];const load=async()=>{for(const e of DATA.entries){const im=new Image();im.src='data:image/webp;base64,'+e.webp;await im.decode();imgs.push(im);state.images++}state.ready=true;start=performance.now();requestAnimationFrame(tick)};
const tick=now=>{requestAnimationFrame(tick);let t=((now-start)/1000)%clips.reduce((a,c)=>a+c.duration,0);let clip=clips[0];for(const c of clips){if(t<c.duration){clip=c;break}t-=c.duration}let i=clip.start+Math.min(clip.count-1,Math.floor(t*12)),e=DATA.entries[i];if(i!==prev){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,imgs[i]);prev=i;}if(!drag)theta+=.001;
 const d=norm([Math.cos(theta),phi,Math.sin(theta)]);const eye=DATA.center.map((x,k)=>x+d[k]*DATA.rad*zoom),fw=d.map(x=>-x),rt=norm(cross(fw,[0,1,0])),u=cross(rt,fw);const w=Math.min(1024,Math.round(innerWidth*devicePixelRatio)),h=Math.min(1024,Math.round(innerHeight*devicePixelRatio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);v('eye',eye);v('right',rt);v('up',u);v('forward',fw);v('mid',e.mid);f('aspect',w/h);f('width',e.width);f('bottom',e.bottom);f('dy',e.dy);f('layerCount',e.count);gl.drawArraysInstanced(gl.TRIANGLES,0,6,e.count);state.frames++;state.clip=clip.name;state.frame=i;};
load().catch(e=>{state.errors.push(e.message);console.error(e)});
}catch(e){state.errors.push(e.message);console.error(e)}
