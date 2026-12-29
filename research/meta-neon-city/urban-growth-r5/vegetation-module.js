// Original META host adapter for the authentic yomotsu/vegetation source generator.
// Source Copyright (c) 2026 Akihiro Oyamada, MIT; upstream/LICENSE.
let vegetationEnabled=true,vegetationWind=true,vegetationReflection=true;
function makeUrbanVegetation(instances,neon){
 const sourceSpecs=[[15,0x79914e],[51,0x4c723b],[177,0x9c8656],[222,0x536f48]];
 const models=sourceSpecs.map(([seed,bladeColor])=>VegSrc.generateGrassData({seed,bladeColor,height:.45}));
 const rng=VegSrc.createRandom(902.19);const crops=[],districtStats=[];
 const ds=instances.filter(x=>x.d.asset==='city'||x.d.asset==='factory');
 function v(P,I,i){return [P[I[i]*3],P[I[i]*3+1],P[I[i]*3+2]]}
 function down(x,y,z){return pick([x,y+1.25,z],[0,-1,0],instances)}
 function support(p,ins){let h=down(p[0],p[1],p[2]);return h&&h.instance===ins.d.name&&Math.abs(h.position[1]-p[1])<.095?h.position[1]:null;}
 // Source triangle barycentric roots, actual first-hit support and short-distance endpoint probes.
 for(let ins of ds){
   let base=0,tested=0,valid=0,skippedSign=0,skippedSupport=0,maxRootError=0,nearHero=0;let any=[];
   const I=ins.asset.I,P=ins.world,worldMid=ins.lo.map((v,i)=>(v+ins.hi[i])*.5);
   for(let j=0;j<3400&&base<30;j++){let i=Math.floor(rng.next()*I.length/3)*3;let a=v(P,I,i),b=v(P,I,i+1),c=v(P,I,i+2),e=sub(b,a),f=sub(c,a),n=cross(e,f),nl=Math.hypot(...n);if(nl<1e-5||Math.abs(n[1])/nl<.80)continue;
    let u=rng.next(),w=rng.next();if(u+w>1){u=1-u;w=1-w}let q=a.map((x,k)=>x+e[k]*u+f[k]*w);
    if(q[1]<.27||q[1]>Math.min(ins.hi[1]-.12,25))continue;
    if(any.some(p=>Math.hypot(...sub(p,q))<.95))continue;
    if(neon.stats.some(s=>Math.hypot(...sub(s.position,q))<1.5+Math.min(1,s.scale*.35))){skippedSign++;continue}
    tested++;let y=support(q,ins);if(y===null){skippedSupport++;continue}
    let typ=rng.int(0,3),height=rng.range(.33,.85),width=height*1.125,ang=rng.range(-Math.PI,Math.PI),cx=Math.cos(ang),sx=Math.sin(ang),half=width*.5;
    let roots=[],ok=true,rootErr=Math.abs(y-q[1]);for(let a0 of [ang,ang+Math.PI*.5]){let axis=[Math.cos(a0),Math.sin(a0)];let row=[];for(let sign of [-1,1]){let at=[q[0]+axis[0]*half*sign,y,q[2]+axis[1]*half*sign],yp=support(at,ins);if(yp===null||Math.abs(yp-y)>.12){ok=false;break}row.push([at[0],yp+.006,at[2]]);rootErr=Math.max(rootErr,Math.abs(yp-y));}if(!ok)break;roots.push(row)}
    if(!ok){skippedSupport++;continue}
    // Clearance from hanging source ceiling, both source roots have actual contact. 
    const roof=pick([q[0],y+.06,q[2]],[0,1,0],instances);if(roof&&roof.distance<height+.08){skippedSupport++;continue}
    any.push(q);maxRootError=Math.max(maxRootError,rootErr);crops.push({source:ins.d.name,root:[q[0],y+.006,q[2]],type:typ,height,width,angle:ang,roots,phase:rng.range(0,Math.PI*2),color:rng.range(.82,1.06)});base++;valid++;
   }
   districtStats.push({source:ins.d.name,roots:base,tested,skippedSign,skippedSupport,maxRootError});
 }
 const gpu=[];
 function texture(data){let x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,data.width,data.height,0,gl.RGBA,gl.UNSIGNED_BYTE,data.data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);return x}
 const vs='precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec2 UV;layout(location=2)in vec3 anim;uniform mat4 vp;uniform float time;out vec2 uv;out vec3 P;out float tint;out float lean;void main(){float w=anim.x*anim.x;lean=sin(time*2.3+anim.y+p.x*.12);P=p+vec3(.115*lean*w,0.,.08*cos(time*1.71+anim.y+p.z*.1)*w);uv=UV;tint=anim.z;gl_Position=vp*vec4(P,1.);}';
 const fs='precision highp float;in vec2 uv;in vec3 P;in float tint,lean;uniform sampler2D blade,normalMap;uniform vec3 eye;uniform float refPass;uniform vec4 lp[4],lc[4];out vec4 frag;void main(){if(refPass>.5&&P.y<-.015)discard;vec4 color=texture(blade,uv);if(color.a<.45)discard;vec3 n=texture(normalMap,uv).rgb*2.-1.;vec3 c=pow(color.rgb,vec3(2.2))*(.44+.23*n.z)*tint;for(int j=0;j<4;j++){float d=length(lp[j].xyz-P),w=1.-smoothstep(.2,lp[j].w,d);c+=pow(color.rgb,vec3(2.2))*lc[j].rgb*w/(1.+d*d*.12)*.6;}c=pow(max(c,vec3(0.)),vec3(1./2.2));float fog=min(.60,max(0.,length(eye-P)-15.)*.003);frag=vec4(mix(c,vec3(.025,.035,.045),fog),1.);}';
 const prog=program(vs,fs),U=Object.fromEntries(['vp','time','eye','refPass','blade','normalMap','lp[0]','lc[0]'].map(n=>[n,uniform(prog,n)]));
 for(let type=0;type<models.length;type++){
   let m=models[type],g=m.lods[0],arr=crops.filter(x=>x.type===type),positions=[],uv=[],anim=[],entries=[],ii=[];
   for(let crop of arr){
    let first=positions.length/3;
    for(let j=0;j<2;j++){
      let [l,r]=crop.roots[j],base=positions.length/3;
      for(let i=0;i<g.positions.length/3;i++){let u=g.uvs[i*2],w=g.windWeight[i],a=l.map((x,k)=>x+(r[k]-x)*u);a[1]+=g.positions[i*3+1]/.45*crop.height;positions.push(...a);uv.push(g.uvs[i*2],g.uvs[i*2+1]);anim.push(w,crop.phase,crop.color);}
      for(let k of g.indices)ii.push(base+k);
    }
    entries.push({first,root:crop.root});
   }
   let vao=gl.createVertexArray();gl.bindVertexArray(vao);
   for(let [i,k,data] of [[0,3,positions],[1,2,uv],[2,3,anim]]){createBuf(gl.ARRAY_BUFFER,new Float32Array(data));gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,gl.FLOAT,false,0,0)}
   let index=createBuf(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ii),gl.DYNAMIC_DRAW);gl.activeTexture(gl.TEXTURE6);let blade=texture(m.textures.blade);gl.activeTexture(gl.TEXTURE7);let normal=texture(m.textures['blade-normal']);
   gpu.push({entries,vao,index,blade,normal,g});
 }
 gl.bindVertexArray(null);
 function draw(c,t,ref){
  if(!vegetationEnabled||(ref&&!vegetationReflection))return {near:0,far:0,draws:0};
  gl.useProgram(prog);gl.uniformMatrix4fv(U.vp,false,c.vp);gl.uniform1f(U.time,vegetationWind?t:0);gl.uniform3fv(U.eye,c.e);gl.uniform1f(U.refPass,ref?1:0);
  let lights=neon.lights.slice().sort((a,b)=>Math.hypot(...sub(a.pos,c.e))-Math.hypot(...sub(b.pos,c.e))).slice(0,4),lp=new Float32Array(16),lc=new Float32Array(16);lights.forEach((l,i)=>{lp.set([...l.pos,l.r],i*4);lc.set([...l.color,1],i*4)});gl.uniform4fv(U['lp[0]'],lp);gl.uniform4fv(U['lc[0]'],lc);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
  let near=0,far=0,draws=0,tris=0;for(let o of gpu){let idx=[];for(let {first,root} of o.entries){let dist=Math.hypot(...sub(root,c.e));if(dist>115)continue;let count=dist<32?2:1;if(count===2)near++;else far++;for(let z=0;z<count;z++)for(let k of o.g.indices)idx.push(first+z*4+k)}
    if(!idx.length)continue;gl.bindVertexArray(o.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.DYNAMIC_DRAW);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,o.blade);gl.uniform1i(U.blade,6);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,o.normal);gl.uniform1i(U.normalMap,7);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_INT,0);draws++;tris+=idx.length/3}
  return{near,far,draws,tris};
 }
 return {stats:districtStats,roots:crops.length,crops,sourceSpecs,draw};
}
