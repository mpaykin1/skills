// общий код ловушек целостности: кубы из сетки n×n, у больного куба нет одной грани, а ящик уходит под пол
function cube(n,skip){const P=[],I=[];const F=[[0,1,2,1],[0,1,2,-1],[1,2,0,1],[1,2,0,-1],[2,0,1,1],[2,0,1,-1]];F.forEach((f,fi)=>{if(fi===skip)return;const b=P.length/3;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const v=[0,0,0];v[f[0]]=i/n*2-1;v[f[1]]=j/n*2-1;v[f[2]]=f[3];P.push(...v)}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i,c=a+n+1;if(f[3]>0)I.push(a,a+1,c+1,a,c+1,c);else I.push(a,c+1,a+1,a,c,c+1)}});return{P:new Float32Array(P),I:new Uint16Array(I)}}
function run(sick){const c=document.querySelector('canvas'),gl=c.getContext('webgl2');
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\nin vec3 position;uniform vec2 uO;void main(){gl_Position=vec4(position*.25+vec3(uO,0.),1.);}'));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(.8,.5,.3,1.);}'));gl.linkProgram(p);
 const mk=m=>{const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,m.P,gl.STATIC_DRAW);
  const l=gl.getAttribLocation(p,'position');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,12,0);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.I,gl.STATIC_DRAW);gl.bindVertexArray(null);return{v,n:m.I.length}};
 const A=mk(cube(3,-1)),B=mk(cube(3,sick?2:-1));let y=0;window.trapPen=()=>({max:sick?Math.max(0,-y-.2):0,who:'ящик'});
 (function f(t){requestAnimationFrame(f);y=sick?-t/4000:0;gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(p);const u=gl.getUniformLocation(p,'uO');
  gl.bindVertexArray(A.v);gl.uniform2f(u,-.5,0);gl.drawElements(gl.TRIANGLES,A.n,gl.UNSIGNED_SHORT,0);gl.bindVertexArray(B.v);gl.uniform2f(u,.5,y);gl.drawElements(gl.TRIANGLES,B.n,gl.UNSIGNED_SHORT,0)})(0)}
