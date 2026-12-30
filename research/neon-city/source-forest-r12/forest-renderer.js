// META raw WebGL2 adapter of actual MIT EZ Tree source geometry with native source LOD.
// No replacement of original scene, geometry or lighting. Source shapes, quantized UVs,
// normal directions, index sequence and branch/leaf separation are retained.
let forestEnabled=true,forestWind=true,forestReflection=true,forestDebug=false,forestLight=true;
function makeSourceForest(spec,raw,placements,lightsAll){
 if(!(raw instanceof Uint8Array)||raw.length!==spec.meshopt.encodedBytes)throw Error('forest binary missing');
 const vs=`precision highp float;layout(location=0)in vec3 posQ;layout(location=1)in vec3 normalQ;layout(location=2)in vec2 uvQ;layout(location=3)in float kindQ;layout(location=4)in vec4 rootHeight;layout(location=5)in vec4 rotatePhase;layout(location=6)in vec4 localLight;layout(location=7)in vec4 localColor;
 uniform mat4 vp;uniform float time,wind;out vec3 P,N,localP;out vec2 UV;flat out float kind;out float fade;out vec4 lightP,lightC;
 void main(){vec3 p=posQ/30000.,n=normalQ;float h=rootHeight.w,ty=rotatePhase.w;
  float q=clamp(p.y,0.,1.),a=rotatePhase.z+time*.91;
  p.x+=wind*.015*q*q*(sin(a+q*1.9)+.28*sin(time*2.5+rotatePhase.z+q*4.7));p.z+=wind*.010*q*q*cos(a*.76+q*2.1);
  float cs=rotatePhase.x,sn=rotatePhase.y;vec3 r=vec3(cs*p.x-sn*p.z,p.y,sn*p.x+cs*p.z);P=rootHeight.xyz+r*h;
  localP=p;N=normalize(vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z));UV=uvQ;kind=kindQ;fade=ty;lightP=localLight;lightC=localColor;gl_Position=vp*vec4(P,1.);
 }`;
 const fs=`precision highp float;in vec3 P,N,localP;in vec2 UV;flat in float kind;in float fade;in vec4 lightP,lightC;
 uniform vec3 eye;uniform vec4 lp[6],lc[6];uniform float refPass,debug,lightMix;
 layout(location=0)out vec4 frag;layout(location=1)out vec4 emission;
 float hash(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
 void main(){if(refPass>.5&&P.y<-.015)discard;vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),V=normalize(eye-P);
 vec3 base;float rough=.78,thin=0.;
 if(kind>.5){
  // Original leaf positions and cards, custom owner material: taper foliage into needle or oval silhouettes.
  vec2 u=UV*2.-1.;float leaf=1.-dot(u*vec2(1.02,.94),u*vec2(1.02,.94));if(kind<1.5){
   float blades=max(1.-abs(u.x)*1.4-abs(u.y)*.72,1.-abs(u.x+.43*sin(u.y*5.))*2.5-abs(u.y)*1.05);
   float nicks=.13*sin(u.y*34.+u.x*15.);if(blades+nicks<.11)discard;
   base=mix(vec3(.042,.068,.039),vec3(.115,.166,.064),UV.y*.64+.18);
  }else{float serr=.075*sin(23.*atan(u.y,u.x));if(leaf+serr<.12)discard;
   float vein=exp(-abs(u.x)*25.)*.24+exp(-abs(fract((u.y+abs(u.x)*.48)*5.)-.5)*13.)*.10;
   base=mix(vec3(.061,.091,.038),vec3(.161,.194,.076),clamp(UV.y*.68+vein,0.,1.));}
   thin=.24;rough=.72;
 }else{
  float f=UV.x*48.+sin(localP.y*53.)*1.3+sin(localP.x*131.+localP.z*113.)*.64;
  float grooves=.48+.27*sin(f*6.283)+.15*sin(f*12.566+localP.y*97.);
  float fleck=hash(floor(vec2(UV.x*117.,localP.y*141.)));base=mix(vec3(.041,.032,.026),vec3(.168,.123,.081),clamp(grooves+.13*fleck,0.,1.));
  if(fade<.5)base*=vec3(.90,.94,1.07);
 }
 if(debug>.5){frag=vec4(251./255.,3./255.,247./255.,1.);emission=vec4(0);return;}
 vec3 col=base*(vec3(.56,.65,.76)*(.54+.42*max(0.,dot(n,normalize(vec3(-.52,.83,-.17))))+.18*max(0.,n.y))+.085);
 for(int i=0;i<6;i++){vec3 d=lp[i].xyz-P;float len=length(d),f=(1.-smoothstep(.12,max(.13,lp[i].w),len))/(1.+.10*len*len);vec3 L=d/max(.001,len);float diff=max(dot(n,L),0.),trans=thin*max(0.,dot(-n,L));float spec=pow(max(0.,dot(n,normalize(L+V))),mix(40.,14.,rough))*.10;col+=lightMix*lc[i].rgb*f*(base*(.46+diff*1.05+trans)+spec);}
 // Source sign colour, low-energy local indirect spill from the adjacent facade.
 vec3 dl=lightP.xyz-P;float ll=length(dl),att=(1.-smoothstep(.35,max(.36,lightP.w+5.5),ll))/(1.+.034*ll*ll);vec3 LD=dl/max(.001,ll);col+=lightMix*lightC.rgb*att*(base*(.62+.45*max(0.,dot(n,LD)))+.018*pow(max(0.,dot(n,normalize(LD+V))),10.));
 float fog=min(.64,max(0.,length(P-eye)-12.)*.0033);col=pow(max(col,vec3(0.)),vec3(1./2.2));frag=vec4(mix(col,vec3(.035,.046,.055),fog),1.);emission=vec4(0);
 }`;
 const pr=program(vs,fs),U=Object.fromEntries(['vp','time','wind','eye','refPass','debug','lightMix','lp[0]','lc[0]'].map(k=>[k,uniform(pr,k)]));let groups=[],gpuBytes=0,integrity=0;
 for(const v of spec.variants){let levels=[];for(let j=0;j<v.levels.length;j++){let parts=[],ib=gl.createBuffer();for(const l of v.levels[j]){
  let vv=new Uint8Array(l.verts*12),ii=new Uint8Array(l.tris*6);
  MeshoptDecoder.decodeVertexBuffer(vv,l.verts,12,raw.subarray(l.encodedVertexOffset,l.encodedVertexOffset+l.encodedVertexBytes));
  MeshoptDecoder.decodeIndexSequence(ii,l.tris*3,2,raw.subarray(l.encodedIndexOffset,l.encodedIndexOffset+l.encodedIndexBytes));
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);createBuf(gl.ARRAY_BUFFER,vv);
  for(const [a,n,t,norm,o] of [[0,3,gl.SHORT,false,0],[1,3,gl.BYTE,true,6],[2,2,gl.UNSIGNED_BYTE,true,9],[3,1,gl.UNSIGNED_BYTE,false,11]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,t,norm,12,o);}
  createBuf(gl.ELEMENT_ARRAY_BUFFER,ii);gl.bindBuffer(gl.ARRAY_BUFFER,ib);for(const [a,o]of[[4,0],[5,16],[6,32],[7,48]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.FLOAT,false,64,o);gl.vertexAttribDivisor(a,1);}
  parts.push({vao,count:l.tris*3,source:l});gpuBytes+=vv.length+ii.length;integrity+=2;
 }levels.push({parts,ib})}groups.push({v,levels});}
 gl.bindVertexArray(null);
 const plants=placements.map(p=>({...p,light:lightsAll.slice().sort((a,b)=>{const c=[p.x,p.y+p.height*.52,p.z];const influence=l=>Math.max(0,1-Math.hypot(...sub(l.pos,c))/(l.r+5.5))**2/(1+.034*Math.hypot(...sub(l.pos,c))**2);return influence(b)-influence(a);})[0],lo:[p.x-p.radius,p.y-.12,p.z-p.radius],hi:[p.x+p.radius,p.y+p.height+.10,p.z+p.radius]}));
 function draw(c,t,ref,frustum,neonOn){
 if(!forestEnabled||(ref&&!forestReflection))return {draws:0,triangles:0,near:0,mid:0,far:0,visible:0};
 gl.useProgram(pr);gl.uniformMatrix4fv(U.vp,false,c.vp);gl.uniform1f(U.time,t);gl.uniform1f(U.wind,forestWind?1:0);gl.uniform3fv(U.eye,c.e);gl.uniform1f(U.refPass,ref?1:0);gl.uniform1f(U.debug,forestDebug?1:0);gl.uniform1f(U.lightMix,forestLight&&neonOn?1:0);
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);let near=0,mid=0,far=0,draws=0,triangles=0,active=0;
 for(const {v,levels} of groups){const selected=[[],[],[]];for(const p of plants){if(p.variant!==v.id||!frustum(p,c.vp))continue;const d=Math.hypot(p.x-c.e[0],p.y+p.height*.5-c.e[1],p.z-c.e[2]);if(d>115)continue;let j=d<17?0:d<35?1:2;selected[j].push(p);if(j===0)near++;else if(j===1)mid++;else far++;active++;}
 for(let j=0;j<3;j++){const list=selected[j];if(!list.length)continue;const level=levels[j],values=new Float32Array(list.length*16);let avg=[0,0,0];for(let i=0;i<list.length;i++){const p=list[i];values.set([p.x,p.y,p.z,p.height,Math.cos(p.yaw),Math.sin(p.yaw),p.phase,p.kind,...(p.light?[...p.light.pos,p.light.r,...p.light.color,1]:[0,0,0,0,0,0,0,0])],i*16);avg[0]+=p.x;avg[1]+=p.y+p.height*.5;avg[2]+=p.z;}avg=avg.map(x=>x/list.length);
 const lights=lightsAll.slice().sort((a,b)=>Math.hypot(...sub(a.pos,avg))-Math.hypot(...sub(b.pos,avg))).slice(0,6),lp=new Float32Array(24),lc=new Float32Array(24);lights.forEach((l,i)=>{lp.set([...l.pos,l.r],i*4);lc.set([...l.color,1],i*4)});gl.uniform4fv(U['lp[0]'],lp);gl.uniform4fv(U['lc[0]'],lc);
 gl.bindBuffer(gl.ARRAY_BUFFER,level.ib);gl.bufferData(gl.ARRAY_BUFFER,values,gl.DYNAMIC_DRAW);for(const part of level.parts){gl.bindVertexArray(part.vao);gl.drawElementsInstanced(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0,list.length);draws++;triangles+=part.count/3*list.length;}
 }}return {draws,triangles,near,mid,far,visible:active};}
 function intersectsLeaf(kind,u,v){let x=u*2-1,y=v*2-1;if(kind<.5)return true;if(kind<1.5){let blades=Math.max(1-Math.abs(x)*1.4-Math.abs(y)*.72,1-Math.abs(x+.43*Math.sin(y*5))*2.5-Math.abs(y)*1.05);return blades+.13*Math.sin(y*34+x*15)>=.11;}return 1-(x*1.02)**2-(y*.94)**2+.075*Math.sin(23*Math.atan2(y,x))>=.12;}
 function pickTree(o,d,t,vp,limit=400){if(!forestEnabled)return null;let hit=null,best=limit;
  for(const p of plants){if(!rayBox(o,d,p.lo,p.hi,best))continue;let dist=Math.hypot(p.x-o[0],p.y+p.height*.5-o[1],p.z-o[2]);if(dist>115)continue;let j=dist<17?0:dist<35?1:2,g=groups.find(q=>q.v.id===p.variant);let cs=Math.cos(p.yaw),sn=Math.sin(p.yaw);
   for(const part of g.levels[j].parts){let l=part.source,vv=new Uint8Array(l.verts*12),ii=new Uint8Array(l.tris*6);MeshoptDecoder.decodeVertexBuffer(vv,l.verts,12,raw.subarray(l.encodedVertexOffset,l.encodedVertexOffset+l.encodedVertexBytes));MeshoptDecoder.decodeIndexSequence(ii,l.tris*3,2,raw.subarray(l.encodedIndexOffset,l.encodedIndexOffset+l.encodedIndexBytes));let dv=new DataView(vv.buffer),idx=new Uint16Array(ii.buffer),vertices=new Float32Array(l.verts*3),wind=forestWind?1:0;
    for(let i=0;i<l.verts;i++){let off=i*12,x=dv.getInt16(off,true)/30000,y=dv.getInt16(off+2,true)/30000,z=dv.getInt16(off+4,true)/30000,q=Math.max(0,Math.min(1,y)),a=p.phase+t*.91;x+=wind*.015*q*q*(Math.sin(a+q*1.9)+.28*Math.sin(t*2.5+p.phase+q*4.7));z+=wind*.010*q*q*Math.cos(a*.76+q*2.1);vertices.set([p.x+(cs*x-sn*z)*p.height,p.y+y*p.height,p.z+(sn*x+cs*z)*p.height],i*3);}
    let V=i=>vertices.subarray(i*3,i*3+3);
    for(let i=0;i<idx.length;i+=3){let a=V(idx[i]),b=V(idx[i+1]),c=V(idx[i+2]),t0=rayTri(o,d,a,b,c);if(!(t0<best))continue;let k=vv[idx[i]*12+11];if(k){let e1=sub(b,a),e2=sub(c,a),h=o.map((x,q)=>x+d[q]*t0),x=sub(h,a),aa=dot(e1,e1),bb=dot(e1,e2),cc=dot(e2,e2),det=aa*cc-bb*bb;if(det<1e-15)continue;let u=(cc*dot(x,e1)-bb*dot(x,e2))/det,v=(aa*dot(x,e2)-bb*dot(x,e1))/det;let uv=q=>(vv[idx[i]*12+q]*(1-u-v)+vv[idx[i+1]*12+q]*u+vv[idx[i+2]*12+q]*v)/255;if(!intersectsLeaf(k,uv(9),uv(10)))continue;}
      best=t0;hit={instance:'EZ Tree district '+(p.district+1)+' #'+p.id,tree:p.id,triangle:i/3,position:o.map((x,q)=>x+d[q]*best),distance:best,lod:j};}
   }
  }
 return hit;}
 return {draw,pick:pickTree,plants,gpuBytes,integrity};
}
