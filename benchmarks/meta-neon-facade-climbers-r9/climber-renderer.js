// META adapter of actual WeedsJS MIT geometry/leaf-detail maps prepared offline.
// Raw city renderer retained, no Three look-alike replacement. Source shapes and joints preserved.
let climberEnabled=true,climberWind=true,climberReflection=true,climberLight=true;
function makeFacadeClimbers(data,raw,allLights){
 const bytes=raw,gpu=[];if(!(bytes instanceof Uint8Array))throw Error("climber binary missing");
 const vs=`precision highp float;
 layout(location=0)in vec3 posMM;layout(location=1)in vec3 jointMM;layout(location=2)in vec3 normalQ;
 layout(location=3)in vec3 pigment;layout(location=4)in vec2 organThin;layout(location=5)in vec2 uvQ;
 uniform mat4 vp;uniform vec3 origin,right,forward;uniform float time,phase,wind;
 out vec3 P,N,C;out vec2 UV;out float organ,thin;
 vec3 rot(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
 void main(){vec3 p=posMM*.001,j=jointMM*.001,n=normalQ;organ=mod(organThin.x,16.);thin=organThin.y/255.;
 float leaf=(abs(organ-1.)<.1||abs(organ-5.)<.1)?1.:0.;float a=wind*step(organThin.x,15.)*leaf*.11*sin(time*2.15+phase+j.x*7.+j.y*3.8)*sin(time*.54+phase*.7+j.z*2.);
 p=j+rot(p-j,a);n=rot(n,a);P=origin+right*p.x+vec3(0,p.y,0)+forward*p.z;N=normalize(right*n.x+vec3(0,n.y,0)+forward*n.z);C=pigment;UV=uvQ/2048.;gl_Position=vp*vec4(P,1.);}`;
 const fs=`precision highp float;in vec3 P,N,C;in vec2 UV;in float organ,thin;uniform sampler2D detailMap;uniform vec3 eye;uniform vec4 lp[4],lc[4];uniform float refPass,lightMix;
 layout(location=0)out vec4 frag;layout(location=1)out vec4 emission;
 void main(){if(refPass>.5&&P.y<-.015)discard;vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),V=normalize(eye-P),base=C;vec4 p=texture(detailMap,clamp(UV,vec2(0),vec2(1)));
 float leaf=step(.5,thin);float vein=mix(p.r,p.g,.42);base*=mix(.86+.25*p.a,.78+.32*p.b+.18*vein,leaf);
 vec3 sky=vec3(.48,.58,.67);float light=.42+.32*max(0.,dot(n,normalize(vec3(-.52,.83,-.17))))+.16*max(0.,n.y);
 vec3 col=base*(sky*light+.14);for(int i=0;i<4;i++){vec3 d=lp[i].xyz-P;float len=length(d),f=(1.-smoothstep(.12,max(.13,lp[i].w),len))/(1.+.09*len*len);vec3 L=d/max(.001,len);float diff=max(dot(n,L),0.),trans=thin*max(0.,dot(-n,L))*.24;float spec=pow(max(0.,dot(n,normalize(L+V))),22.)*.065;col+=lightMix*lc[i].rgb*f*(base*(.38+diff*.86+trans)+spec);}
 float fog=min(.64,max(0.,length(P-eye)-12.)*.0033);col=pow(max(col,vec3(0.)),vec3(1./2.2));frag=vec4(mix(col,vec3(.035,.046,.055),fog),1.);emission=vec4(0);}`;
 const pr=program(vs,fs),U=Object.fromEntries(['vp','origin','right','forward','phase','time','wind','eye','refPass','detailMap','lp[0]','lc[0]','lightMix'].map(s=>[s,uniform(pr,s)]));
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,tex);let t=data.texture;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,t.width,t.height,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes.subarray(t.offset,t.offset+t.width*t.height*4));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);
 let gpuBytes=t.width*t.height*4;
 for(let a of data.plants){
  const levels={};for(let key of ['mid','far']){let l=a[key],vao=gl.createVertexArray();gl.bindVertexArray(vao);createBuf(gl.ARRAY_BUFFER,bytes.subarray(l.vertexOffset,l.indexOffset));
   for(let [i,size,type,normalized,offset] of [[0,3,gl.SHORT,false,0],[1,3,gl.SHORT,false,6],[2,3,gl.BYTE,true,12],[3,3,gl.UNSIGNED_BYTE,true,15],[4,2,gl.UNSIGNED_BYTE,false,18],[5,2,gl.SHORT,false,20]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,type,normalized,24,offset)}
   createBuf(gl.ELEMENT_ARRAY_BUFFER,bytes.subarray(l.indexOffset,l.indexOffset+l.triangles*6));levels[key]={vao,count:l.triangles*3};gpuBytes+=l.vertices*24+l.triangles*6;
  }
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let l of [a.mid,a.far])for(let k=0;k<8;k++){let p=[0,1,2].map(i=>(k&(1<<i)?l.bounds.max[i]:l.bounds.min[i])),w=a.origin.map((v,i)=>v+a.right[i]*p[0]+(i===1?p[1]:0)+a.normal[i]*p[2]);for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],w[i]-.045);hi[i]=Math.max(hi[i],w[i]+.045)}}
  const center=lo.map((v,i)=>(v+hi[i])*.5),lights=allLights.slice().sort((a,b)=>Math.hypot(...sub(a.pos,center))-Math.hypot(...sub(b.pos,center))).slice(0,4),lp=new Float32Array(16),lc=new Float32Array(16);lights.forEach((l,i)=>{lp.set([...l.pos,l.r],i*4);lc.set([...l.color,1],i*4)});
  gpu.push({a,levels,lo,hi,center,lp,lc});
 }
 gl.bindVertexArray(null)
 function draw(c,time,ref,frustum,enabledLights){
  if(!climberEnabled||(ref&&!climberReflection))return {draws:0,triangles:0,near:0,far:0};
  gl.useProgram(pr);gl.uniformMatrix4fv(U.vp,false,c.vp);gl.uniform3fv(U.eye,c.e);gl.uniform1f(U.time,time);gl.uniform1f(U.wind,climberWind?1:0);gl.uniform1f(U.refPass,ref?1:0);gl.uniform1f(U.lightMix,climberLight&&enabledLights?1:0);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U.detailMap,7);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
  let near=0,far=0,draws=0,triangles=0;
  for(let g of gpu){let dist=Math.hypot(...sub(g.center,c.e));if(dist>115||!frustum(g,c.vp))continue;let close=dist<35,key=close?'mid':'far';if(close)near++;else far++;let l=g.levels[key];gl.uniform3fv(U.origin,g.a.origin);gl.uniform3fv(U.right,g.a.right);gl.uniform3fv(U.forward,g.a.normal);gl.uniform1f(U.phase,(g.a.seed%1000)*.079);gl.uniform4fv(U['lp[0]'],g.lp);gl.uniform4fv(U['lc[0]'],g.lc);gl.bindVertexArray(l.vao);gl.drawElements(gl.TRIANGLES,l.count,gl.UNSIGNED_SHORT,0);draws++;triangles+=l.count/3;}
  return{near,far,draws,triangles};
 }
 return {draw,stats:data.plants.map(a=>({i:a.i,name:a.name,origin:a.origin,normal:a.normal,right:a.right,root:a.root,seed:a.seed,species:a.species,mid:a.mid.triangles,far:a.far.triangles})),gpuBytes};
}
