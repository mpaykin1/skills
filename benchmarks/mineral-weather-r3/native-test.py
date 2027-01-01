from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,os
p=P(__file__).resolve().parent;q=(p/'mineral-weather.glsl').read_text()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('META_CHROMIUM') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 pg=b.new_page();r=pg.evaluate("""glsl=>{
 const c=document.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});
 const vs='#version 300 es\\nin vec2 v;void main(){gl_Position=vec4(v,0,1);}';
 const fs='#version 300 es\\nprecision highp float;uniform float u;out vec4 col;\\n'+glsl+'\\nvoid main(){vec2 st=gl_FragCoord.xy/vec2(128.,96.);col=metaMineralWeather(vec3(.56,.34,.18),.92,vec3(st.x*.7,st.y*.92,st.x*.3),st.y,st.x<.25?1.:0.,u);}';
 function sh(t,s){const a=g.createShader(t);g.shaderSource(a,s);g.compileShader(a);if(!g.getShaderParameter(a,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(a));return a}
 const prog=g.createProgram();g.attachShader(prog,sh(g.VERTEX_SHADER,vs));g.attachShader(prog,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));g.useProgram(prog);
 const loc=g.getAttribLocation(prog,'v'),buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
 function draw(u){g.uniform1f(g.getUniformLocation(prog,'u'),u);g.drawArrays(g.TRIANGLES,0,3);const p=new Uint8Array(128*96*4);g.readPixels(0,0,128,96,g.RGBA,g.UNSIGNED_BYTE,p);return p}
 const a=draw(0),z=draw(1),r=draw(0),q=draw(1);let protectedPixels=0,protectedChanged=0,significant=0,roughChanged=0,ret=0,repeat=0;for(let k=0;k<128*96;k++){const i=k*4;let d=0;for(let j=0;j<4;j++){d=Math.max(d,Math.abs(a[i+j]-z[i+j]));ret+=a[i+j]!==r[i+j];repeat+=z[i+j]!==q[i+j]}if(k%128<32){protectedPixels++;protectedChanged+=d>0}else {significant+=d>=3;roughChanged+=a[i+3]!==z[i+3]}}
 return {protectedPixels,protectedChanged,significant,roughChanged,ret,repeat,gl:g.getError()}
 }""",q);b.close()
assert r['protectedChanged']==r['ret']==r['repeat']==r['gl']==0 and r['significant']>0 and r['roughChanged']>0,r
(p/'native-receipt.json').write_text(json.dumps(r,indent=2));print(r)
