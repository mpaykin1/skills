let gl=document.querySelector('canvas').getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL2 unavailable');
const D=window.DATA,dec=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function setup3(levels,start){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texStorage3D(gl.TEXTURE_3D,levels.length,gl.RGBA8,start,start,start);
 for(let i=0;i<levels.length;i++){let n=start>>i;gl.texSubImage3D(gl.TEXTURE_3D,i,0,0,0,n,n,n,gl.RGBA,gl.UNSIGNED_BYTE,dec(levels[i]));}
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(let e of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,e,gl.CLAMP_TO_EDGE);return t;
}
function setup2(values){let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,16,8);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,16,8,gl.RGBA,gl.FLOAT,new Float32Array(values.flat()));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);return t;}
let base=setup3(D.isotropic,64),dir=D.directional.map(x=>setup3(x,32)),pos=setup2(D.positions),dire=setup2(D.directions);
function shader(type,src){let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}'));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,window.FRAG));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,16,8);let fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('fbo');
gl.bindVertexArray(gl.createVertexArray());
function bind(t,u,target,name){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(target,t);gl.uniform1i(gl.getUniformLocation(p,name),u)}
function draw(v){
 const canvas=gl.canvas;canvas.width=innerWidth;canvas.height=innerHeight;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,16,8);gl.useProgram(p);
 bind(base,0,gl.TEXTURE_3D,'uBase');dir.forEach((t,i)=>bind(t,i+1,gl.TEXTURE_3D,'tx'+i));
 bind(pos,7,gl.TEXTURE_2D,'uPos');bind(dire,8,gl.TEXTURE_2D,'uDir');gl.uniform1i(gl.getUniformLocation(p,'useAniso'),v?1:0);gl.drawArrays(gl.TRIANGLES,0,3);
 let a=new Uint8Array(16*8*4);gl.readPixels(0,0,16,8,gl.RGBA,gl.UNSIGNED_BYTE,a);let e=gl.getError();if(e)throw Error('GL '+e);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,16,8,0,0,canvas.width,canvas.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 window.__frames=(window.__frames||0)+1;return [...a];
}
window.draw=draw;window.__probeReady=true;draw(true);
