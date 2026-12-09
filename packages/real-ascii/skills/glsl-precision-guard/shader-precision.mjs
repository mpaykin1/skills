export function normalizeShaderPrecision(src){
  const re=/^(\s*#version[^\n]*\n)/;
  if(!re.test(src))throw Error('GLSL ES version directive required');
  return src.replace(re,'$1precision highp float;\nprecision highp int;\n');
}
export function compileHybridProgram(gl,vs,fs){
  const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,normalizeShaderPrecision(src));gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e)}return s};
  let v,f,p;try{v=compile(gl.VERTEX_SHADER,vs);f=compile(gl.FRAGMENT_SHADER,fs);p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}catch(e){if(p)gl.deleteProgram(p);throw e}finally{if(v)gl.deleteShader(v);if(f)gl.deleteShader(f)}
}
