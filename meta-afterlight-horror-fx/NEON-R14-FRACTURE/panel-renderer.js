// Exact indexed GPU assembly from compact full source-corner transport.
// Keep original ordered triangles, no quantization or lossy optimization.
function dedupPanelCorners(raw,indexBytes=2){
 if(!(raw instanceof Uint8Array)||raw.length%60)throw Error('cladding raw shape');
 const a=new Uint32Array(raw.buffer,raw.byteOffset,raw.byteLength/4),map=new Map(),v=new Uint32Array(a.length),idx=indexBytes===2?new Uint16Array(a.length/5):new Uint32Array(a.length/5);let k=0;
 for(let i=0,o=0;i<a.length;i+=5,o++){let key=a[i]+','+a[i+1]+','+a[i+2]+','+a[i+3]+','+a[i+4],j=map.get(key);if(j===undefined){j=k/5;if(indexBytes===2&&j>=65536)throw Error('cladding index range');map.set(key,j);v.set(a.subarray(i,i+5),k);k+=5}idx[o]=j}
 return{verts:new Uint8Array(v.buffer.slice(0,k*4)),indices:idx};
}
let panelEnabled=true,panelReflection=true,panelDebug=false,panelLight=true,panelRelief=true;
function makeFracturePanels(raw,items,spec,lights){
 if(raw.length!==spec.bytes||crc32(raw)!==spec.rawCRC)throw Error('cladding source integrity');
 const arr=dedupPanelCorners(raw,spec.indexBytes),V=arr.verts,I=arr.indices,bytes=new Uint8Array(I.buffer);
 if(V.length!==spec.vertexBytes||I.length!==spec.indexCount||crc32(V)!==spec.vertexCRC||crc32(bytes)!==spec.indexCRC)throw Error('cladding indexed integrity');
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);createBuf(gl.ARRAY_BUFFER,V);
 for(const [a,n,t,norm,o]of[[0,3,gl.FLOAT,false,0],[1,3,gl.BYTE,true,12],[2,1,gl.UNSIGNED_BYTE,false,15],[3,3,gl.UNSIGNED_BYTE,true,16]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,t,norm,20,o)}
 createBuf(gl.ELEMENT_ARRAY_BUFFER,bytes);gl.bindVertexArray(null);
 const vs=`precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float material;layout(location=3)in vec3 color;uniform mat4 vp;out vec3 P,N,C;flat out int role;void main(){P=p;N=n;C=color;role=int(material+.5);gl_Position=vp*vec4(P,1.);}`;
 const fs=`precision highp float;in vec3 P,N,C;flat in int role;uniform vec3 eye;uniform float refPass,debug,neonMix,reliefMix;uniform vec4 lp[12],lc[12];uniform sampler2D chipAtlas;layout(location=0)out vec4 frag;layout(location=1)out vec4 emission;
 vec3 chip(vec2 q){return texture(chipAtlas,vec2((2.+fract(q.x)*124.)/128.,(384.+2.+fract(q.y)*124.)/512.)).rgb;}
 float h(vec2 p){return fract(sin(dot(floor(p),vec2(127.1,311.7)))*43758.5453);}
 void main(){if(refPass>.5&&P.y<-.015)discard;emission=vec4(0);if(debug>.5){frag=vec4(251./255.,3./255.,247./255.,1.);return;}
 vec3 gn=normalize(N)*(gl_FrontFacing?1.:-1.),n=gn,V=normalize(eye-P);vec3 base=pow(C,vec3(2.2));float rough=role==2?.49:.82;
 vec3 w=pow(abs(gn),vec3(4.));w/=max(dot(w,vec3(1.)),1e-6);float det=reliefMix*(1.-smoothstep(18.,42.,length(eye-P)));
 vec3 sx=chip(P.zy*2.7),sy=chip(P.xz*2.7+.23),sz=chip(P.xy*2.7+.47);vec3 a=(sx-.5)*2.,b=(sy-.5)*2.,c=(sz-.5)*2.,g=w.x*vec3(0.,a.g,a.r)+w.y*vec3(b.r,0.,b.g)+w.z*vec3(c.r,c.g,0.);
 float grain=dot(w,vec3(sx.b,sy.b,sz.b));float runoff=h(vec2((P.x+P.z)*15.,P.y*.74));n=normalize(n+(g-gn*dot(g,gn))*det*(role==2?.16:.6));
 base=mix(base,base*.66+vec3(.025,.019,.014),grain*det*.42);base*=mix(.82,1.08,runoff*.4+.3);
 vec3 col=base*(vec3(.57,.65,.77)*(.62+.57*max(0.,dot(n,normalize(vec3(-.52,.83,-.17))))+.24*max(0.,n.y))+.09);
 for(int i=0;i<12;i++){vec3 d=lp[i].xyz-P;float L=length(d),f=(1.-smoothstep(.12,max(.13,lp[i].w),L))/(1.+.10*L*L);vec3 li=d/max(.001,L);float diff=max(dot(n,li),0.),spec=pow(max(0.,dot(n,normalize(li+V))),mix(66.,12.,rough))*(role==2?.13:.035);col+=neonMix*lc[i].rgb*f*(base*(.40+diff*1.03)+spec);}
 float fog=min(.64,max(0.,length(P-eye)-12.)*.0033);frag=vec4(mix(pow(max(col,vec3(0.)),vec3(1./2.2)),vec3(.035,.046,.055),fog),1.);}`;
 const pr=program(vs,fs),U=Object.fromEntries(['vp','eye','refPass','debug','neonMix','reliefMix','chipAtlas','lp[0]','lc[0]'].map(k=>[k,uniform(pr,k)]));
 const groups=[];for(let d=0;d<8;d++){let ps=items.filter(p=>p.district===d);if(!ps.length)continue;const lo=[0,1,2].map(i=>Math.min(...ps.map(p=>p.lo[i]))),hi=[0,1,2].map(i=>Math.max(...ps.map(p=>p.hi[i])));let score=l=>Math.max(...ps.map(p=>{let r=Math.hypot(...sub(l.pos,p.origin));return Math.max(0,1-r/(l.r+1))**2/(1+.10*r*r)})),near=lights.slice().sort((a,b)=>score(b)-score(a)).slice(0,12),lp=new Float32Array(48),lc=new Float32Array(48);near.forEach((l,i)=>{lp.set([...l.pos,l.r],i*4);lc.set([...l.color,1],i*4)});groups.push({id:d,ps,lo,hi,lp,lc})}
 function draw(c,t,ref,frustum,neonOn,atlas){if(!panelEnabled||(ref&&!panelReflection))return {draws:0,triangles:0,visible:0};let active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.useProgram(pr);gl.uniform1i(U.chipAtlas,9);gl.uniform1f(U.debug,panelDebug?1:0);gl.uniform1f(U.refPass,ref?1:0);gl.uniform1f(U.neonMix,neonOn&&panelLight?1:0);gl.uniform1f(U.reliefMix,panelRelief?1:0);gl.uniformMatrix4fv(U.vp,false,c.vp);gl.uniform3fv(U.eye,c.e);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.bindVertexArray(vao);let draws=0,triangles=0,visible=0;
 for(const g of groups){if(!frustum(g,c.vp))continue;gl.uniform4fv(U['lp[0]'],g.lp);gl.uniform4fv(U['lc[0]'],g.lc);let start=-1,count=0;function flush(){if(count){gl.drawElements(gl.TRIANGLES,count,spec.indexBytes===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,start*spec.indexBytes);draws++;triangles+=count/3;start=-1;count=0;}}
 for(const p of g.ps){if(!frustum(p,c.vp)){flush();continue}if(start<0){start=p.offset;count=p.vertices;}else if(start+count===p.offset){count+=p.vertices}else{flush();start=p.offset;count=p.vertices}visible++}flush();}
 gl.activeTexture(active);return{draws,triangles,visible};}
 const dv=new DataView(V.buffer,V.byteOffset,V.byteLength),at=i=>[dv.getFloat32(i*20,true),dv.getFloat32(i*20+4,true),dv.getFloat32(i*20+8,true)];
 function hit(o,d,limit){if(!panelEnabled)return null;let best=limit,h=null;for(const p of items){if(!rayBox(o,d,p.lo,p.hi,best))continue;for(let i=p.offset;i<p.offset+p.vertices;i+=3){let t=rayTri(o,d,at(I[i]),at(I[i+1]),at(I[i+2]));if(t<best){best=t;h={instance:'Source fracture district '+(p.district+1)+' #'+p.id,fracture:p.id,triangle:(i-p.offset)/3,position:o.map((x,j)=>x+d[j]*t),distance:t}}}}return h;}
 return{draw,pick:hit,items,gpuBytes:V.length+bytes.length,indexedVerts:V.length/20,sourceCorners:I.length,integrity:true};
}
