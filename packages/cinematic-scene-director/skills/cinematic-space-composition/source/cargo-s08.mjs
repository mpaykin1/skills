// S09 / asset S08. Geometry and shader sources extracted from original S09.
export function buildCargo08(high=true){
 const V=[];let seed=80808;const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
 function tri(a,b,c,m){let n=norm(cross(sub(b,a),sub(c,a)));for(let p of [a,b,c])V.push(...p,...n,m)}
 function quad(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
 function loft(rows,m){let A=rows.map(([x,y,z,h,w])=>[[-h,-w*.73],[-h*.72,-w],[h*.72,-w],[h,-w*.73],[h,w*.73],[h*.72,w],[-h*.72,w],[-h,w*.73]].map(([a,b])=>[x,y+a,z+b]));for(let k=1;k<A.length;k++)for(let j=0;j<8;j++)quad(A[k-1][j],A[k-1][(j+1)%8],A[k][(j+1)%8],A[k][j],m);for(let j=1;j<7;j++){tri(A[0][0],A[0][j+1],A[0][j],m);let a=A.at(-1);tri(a[0],a[j],a[j+1],m)}}
 function pod(x,y,z,l,h,w,m){let b=Math.min(.19,l*.21);loft([[x-l/2,y,z,h*.72,w*.72],[x-l/2+b,y,z,h,w],[x+l/2-b,y,z,h,w],[x+l/2,y,z,h*.72,w*.72]],m)}
 function beam(a,b,r,m,N=4){let d=norm(sub(b,a)),u=norm(cross(d,Math.abs(d[1])>.8?[1,0,0]:[0,1,0])),v=cross(d,u);let q=(p,i)=>p.map((x,j)=>x+r*(u[j]*Math.cos(i*Math.PI*2/N)+v[j]*Math.sin(i*Math.PI*2/N)));for(let i=0;i<N;i++)quad(q(a,i),q(a,i+1),q(b,i+1),q(b,i),m)}
 function tube(rows,y,z,m,N=high?20:10){let q=([x,r],i)=>[x,y+r*Math.cos(i*2*Math.PI/N),z+r*Math.sin(i*2*Math.PI/N)];for(let k=1;k<rows.length;k++)for(let i=0;i<N;i++)quad(q(rows[k-1],i),q(rows[k-1],i+1),q(rows[k],i+1),q(rows[k],i),m)}
 // Continuous structural keel, independently mounted cargo blocks, raised aft engineering section.
 loft([[-10.7,0,0,.37,.54],[-10.0,0,0,.65,.79],[-8.5,0,0,.72,.85],[-7.9,0,0,.48,.55],[5.6,0,0,.52,.64],[6.05,.18,0,.91,1.02],[9.2,.18,0,.91,1.02],[10.4,.1,0,.60,.78]],0);
 loft([[-10.4,.05,0,.46,.71],[-9.95,.16,0,.81,1.03],[-8.8,.17,0,.82,1.08],[-8.15,.05,0,.58,.86]],3);
 pod(-9.45,.62,0,1.22,.18,.72,1);pod(-10.05,.48,0,.20,.15,.64,4);
 // Segmented cargo holds with actual gaps, separate rust-orange armoured walls and recessed ribs.
 const bays=[[-7.25,1.43,.86,1.01],[-5.52,1.58,.91,1.08],[-3.65,1.60,.88,1.02],[-1.82,1.54,.81,.98],[.02,1.62,.88,1.06],[1.92,1.70,.92,1.10],[4.03,1.90,1.13,1.24],[6.55,2.31,1.34,1.30],[8.84,1.52,1.17,1.18]];
 for(let i=0;i<bays.length;i++){let [x,l,h,w]=bays[i];let y=i>=6?.23:.03;pod(x,y,0,l,h,w,0);
  for(let s of [-1,1]){let z=s*(w+.045);pod(x,y+.05,z,l*.90,h*.70,.105,i%4===1?5:3);pod(x,y+h*.81,z*.84,l*.93,.085,.12,1);pod(x,y-h*.81,z*.84,l*.93,.085,.12,2);
   for(let j of [-1,1]){let xx=x+j*l*.39;pod(xx,y,z+s*.085,.12,h*.88,.09,1);beam([xx,y-h*.87,z+s*.075],[xx,y+h*.87,z+s*.075],.038,2);}
   pod(x,y-.42*h,z+s*.117,l*.45,.10,.032,0);for(let j=0;j<(high?4:2);j++){let xx=x-l*.30+j*l*.19;pod(xx,y+.42*h,z+s*.12,.12,.045,.018,j===0&&i%3===0?4:2);}
   beam([x-l*.5,y-h*.95,s*w*.64],[x+l*.57,y-h*.95,s*w*.64],.065,1);if(i<bays.length-1){let nx=bays[i+1][0]-bays[i+1][1]*.5;beam([x+l*.45,-.48,s*.57],[nx+.08,-.65,s*.64],.06,2);beam([x+l*.45,.50,s*.57],[nx+.08,-.65,s*.64],.045,2);}
  }
  for(let s of [-1,1])pod(x,y+h+.04,s*w*.43,l*.86,.095,w*.37,i%3?3:2);
  if(i%3!==1){pod(x+l*.12,y+h+.19,0,l*.37,.20,.32,2);beam([x,y+h+.28,0],[x+.12,y+h+.70+R()*.5,0],.025,1,5);if(high)beam([x+.12,y+h+.70,0],[x+.33,y+h+.74,0],.015,2);}
  if(high)for(let j=0;j<5;j++){let xx=x+(R()-.5)*l*.71;pod(xx,y-h-.08,(R()-.5)*w,.11+R()*.22,.045,.09,2);}
 }
 // Heavy thruster cluster with recessed blue-white drive cores, rings and exposed service piping.
 for(let s of [-1,1]){let z=s*.77,y=-.05;tube([[9.35,.34],[9.6,.52],[10.36,.55],[10.67,.44]],y,z,1);tube([[10.4,.54],[10.65,.54],[10.75,.44]],y,z,2);tube([[10.75,.44],[10.39,.33],[10.22,.29]],y,z,0);tube([[10.23,0],[10.23,.28]],y,z,4);for(let j=0;j<(high?8:4);j++){let a=j*Math.PI*2/(high?8:4);pod(10.0,y+.54*Math.cos(a),z+.54*Math.sin(a),.38,.06,.06,2);}beam([6.0,-.94,s*.84],[9.5,-.60,s*1.05],.08,2,6);}
 // offset command towers, cranes, aerials and dark underside docking lattice
 loft([[-6.8,.97,-.22,.12,.37],[-6.50,1.20,-.22,.27,.39],[-5.93,1.20,-.22,.27,.39],[-5.66,.97,-.22,.13,.31]],2);
 pod(-6.18,1.30,.18,.51,.065,.025,4);beam([-6.33,1.38,-.23],[-6.33,2.12,-.23],.028,1,6);
 pod(6.62,1.75,-.18,1.25,.25,.42,0);pod(6.4,1.94,.26,.74,.065,.028,4);for(let j=0;j<3;j++)beam([6.2+j*.32,1.99,-.15],[6.2+j*.32,2.35+j*.13,-.15],.023,2,5);
 for(let s of [-1,1]){beam([-8.5,-1.06,s*.55],[8.95,-1.06,s*.55],.065,0);for(let j=0;j<10;j++){let x=-8.25+j*1.65;beam([x,-.55,s*.55],[x+.72,-1.10,s*.55],.05,2);beam([x,-1.10,s*.55],[x+.72,-.55,s*.55],.05,1);}}
 return new Float32Array(V);
}

export const cargoVS="#version 300 es\nprecision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float mat;uniform vec2 res;uniform float time,yaw,pitch,dist;uniform vec4 placement;uniform vec3 attitude;uniform float composed;out vec3 pos,N,world;flat out int material;\nvec3 ry3(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}vec3 rz3(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}vec3 rx3(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}vec3 rot(vec3 v){return rz3(ry3(rx3(v, .51+pitch*.48), .36+yaw*.75+sin(time*.04)*.055),.51);}\nvoid main(){pos=p;material=int(mat+.5);world=rot(p);N=rot(n);if(composed>.5){world=rz3(ry3(rx3(p,attitude.x),attitude.y),attitude.z)*placement.w+placement.xyz;N=rz3(ry3(rx3(n,attitude.x),attitude.y),attitude.z);}float z=dist-world.z;float f=2.15;vec2 s=world.xy*f*min(res.x,res.y)/res;gl_Position=vec4(s,z-.4,z);}";
export const cargoFS="#version 300 es\nprecision highp float;in vec3 pos,N,world;flat in int material;uniform float time,dist,quality;uniform vec3 tint;out vec4 frag;\nfloat h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}\nvoid main(){vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 sun=normalize(vec3(-.48,.80,.40)),v=normalize(vec3(0,0,dist)-world);float lit=max(0.,dot(n,sun)),spec=pow(max(0.,dot(n,normalize(sun+v))),35.);float gr=grain(pos*13.),wear=grain(pos*3.1);vec3 base=material==0?vec3(.055,.067,.083):material==1?vec3(.17,.20,.24):vec3(.105,.13,.16);if(material==3)base=vec3(.36,.125,.071);if(material==5)base=vec3(.24,.076,.043);if(material==4){frag=vec4(vec3(.23,.62,.95)*(.85+.15*sin(time*.5+pos.x*2.)),1);return;}\n vec3 q=pos*vec3(4.,8.,8.);vec3 fw=max(fwidth(q),vec3(.001));vec3 seam=1.-smoothstep(vec3(.015),vec3(.035)+fw,abs(fract(q)-.5));float panel= max(seam.x,max(seam.y,seam.z))*(1.-smoothstep(.09,.45,max(fw.x,max(fw.y,fw.z))));base*=.78+.39*gr;base*=1.-.14*panel;base=mix(base,vec3(.052,.061,.069),smoothstep(.64,.87,wear)*.55);vec3 c=base*(.18+1.65*lit)+vec3(.09,.16,.23)*max(0.,-n.y)*.19+vec3(.63,.75,.88)*spec*.38;frag=vec4(pow(max(c*tint,0.),vec3(.84)),1);}";
export function setupCargo08(gl, vao, shader){
 let cargoProgram,cargoLevels,cargoU={};
 cargoProgram=gl.createProgram();gl.attachShader(cargoProgram,shader(gl.VERTEX_SHADER,cargoVS));gl.attachShader(cargoProgram,shader(gl.FRAGMENT_SHADER,cargoFS));gl.linkProgram(cargoProgram);if(!gl.getProgramParameter(cargoProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(cargoProgram));
 for(const k of ['res','time','yaw','pitch','dist','quality','placement','attitude','composed','tint'])cargoU[k]=gl.getUniformLocation(cargoProgram,k);
 cargoLevels=[true,false].map(h=>{let data=buildCargo08(h),va=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);for(const [i,n,o] of [[0,3,0],[1,3,12],[2,1,24]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o)}return {va,n:data.length/7}});gl.bindVertexArray(vao);
 return {cargoProgram,cargoU,cargoLevels};
}

export function drawCargoSolo(state){const {gl,c,t,zoom,pitch,yaw,scale,cargoProgram,cargoU,cargoLevels,prog,vao}=state;gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(cargoProgram);let u=cargoU;gl.uniform2f(u.res,c.width,c.height);gl.uniform1f(u.time,t);gl.uniform1f(u.dist,15.8*zoom*(c.height>c.width?1.52:1));gl.uniform1f(u.quality,scale);gl.uniform1f(u.composed,1);gl.uniform4f(u.placement,0,0,0,1);gl.uniform3f(u.attitude,.52+pitch*.55,.40+yaw*.75+Math.sin(t*.12)*.11,.44);gl.uniform3f(u.tint,1,1,1);gl.bindVertexArray(cargoLevels[0].va);gl.drawArrays(gl.TRIANGLES,0,cargoLevels[0].n);gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(vao)}
