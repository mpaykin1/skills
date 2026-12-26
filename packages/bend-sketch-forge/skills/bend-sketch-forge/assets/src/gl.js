// ===== Кузница изгибов: обёртка WebGL2 (цели, программы, полноэкранный треугольник) =====
function makeGL(canvas){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl) return null;
  const extF=gl.getExtension('EXT_color_buffer_float'), extH=gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const G={gl,canvas,ok:!!(extF||extH)};
  const tri=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,tri); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const fsVao=gl.createVertexArray(); gl.bindVertexArray(fsVao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindVertexArray(null);
  G.FMT={
    rgba16:[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT], rg16:[gl.RG16F,gl.RG,gl.HALF_FLOAT], r16:[gl.R16F,gl.RED,gl.HALF_FLOAT],
    rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE]
  };
  G.tex=(w,h,f,lin=true,mip=false)=>{
    const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,f[0],w,h,0,f[1],f[2],null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:(lin?gl.LINEAR:gl.NEAREST));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,lin?gl.LINEAR:gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  G.rt=(w,h,f,lin=true,mip=false,depth=false)=>{
    const t=G.tex(w,h,f,lin,mip), fb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    let db=null; if(depth){db=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,db);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,db);}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {t,fb,db,w,h,mip,free(){gl.deleteTexture(t);gl.deleteFramebuffer(fb);if(db)gl.deleteRenderbuffer(db);}};
  };
  G.prog=(vs,fs,attrs)=>{
    const mk=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(s)+'\n'+src.slice(0,400));return s};
    const p=gl.createProgram(); gl.attachShader(p,mk(gl.VERTEX_SHADER,vs)); gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));
    (attrs||['p']).forEach((a,i)=>gl.bindAttribLocation(p,i,a));
    gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const U={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;
    for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);const nm=a.name.replace(/\[0\]$/,'');U[nm]=gl.getUniformLocation(p,a.name);}
    let unit=0;
    const o={p,U,use(){gl.useProgram(p);unit=0;return o},
      t(name,tex){if(U[name]==null)return o;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U[name],unit++);return o},
      f(name,...v){const l=U[name];if(l==null)return o;[,gl.uniform1f,gl.uniform2f,gl.uniform3f,gl.uniform4f][v.length].call(gl,l,...v);return o},
      fv(name,arr,n){const l=U[name];if(l==null)return o;[,gl.uniform1fv,gl.uniform2fv,gl.uniform3fv,gl.uniform4fv][n].call(gl,l,arr);return o},
      i(name,v){if(U[name]!=null)gl.uniform1i(U[name],v);return o},
      m(name,m){if(U[name]!=null)gl.uniformMatrix4fv(U[name],false,m);return o}};
    return o;
  };
  G.VS_FS='layout(location=0) in vec2 p;out vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0,1);}';
  G.target=(r)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,r?r.fb:null);if(r)gl.viewport(0,0,r.w,r.h);else gl.viewport(0,0,canvas.width,canvas.height);};
  G.fsVao=fsVao;G.full=()=>{gl.bindVertexArray(fsVao);gl.drawArrays(gl.TRIANGLES,0,3);G.draws++;};
  G.draws=0;
  return G;
}

// ===== маленькая математика 4×4 (по столбцам) =====
const M4={
  persp(f,a,n,fa){const t=1/Math.tan(f/2),r=1/(n-fa);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(n+fa)*r,-1,0,0,2*n*fa*r,0])},
  look(e,c,u){let z=V3.norm(V3.sub(e,c)),x=V3.norm(V3.cross(u,z)),y=V3.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1])},
  mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o},
  inv(m){const a=m,o=new Float32Array(16);
    const b00=a[0]*a[5]-a[1]*a[4],b01=a[0]*a[6]-a[2]*a[4],b02=a[0]*a[7]-a[3]*a[4],b03=a[1]*a[6]-a[2]*a[5],b04=a[1]*a[7]-a[3]*a[5],b05=a[2]*a[7]-a[3]*a[6],b06=a[8]*a[13]-a[9]*a[12],b07=a[8]*a[14]-a[10]*a[12],b08=a[8]*a[15]-a[11]*a[12],b09=a[9]*a[14]-a[10]*a[13],b10=a[9]*a[15]-a[11]*a[13],b11=a[10]*a[15]-a[11]*a[14];
    let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;if(!d)return o;d=1/d;
    o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d;o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d;o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d;o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
    o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d;o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d;o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d;o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
    o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d;o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d;o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d;o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
    o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d;o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d;o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d;o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;return o}
};
const V3={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
