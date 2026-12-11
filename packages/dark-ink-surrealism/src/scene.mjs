
const moduleFrom=async id=>{let u=URL.createObjectURL(new Blob([document.getElementById(id).textContent],{type:'text/javascript'}));try{return await import(u)}finally{URL.revokeObjectURL(u)}};
const T=await moduleFrom('three-source'),M=await moduleFrom('meta-source');
const cvs=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas:cvs,antialias:false,powerPreference:'high-performance'});renderer.setClearColor(0xcacac6);renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.05,140),clock={value:0};
const noiseGLSL= M.materialGLSL.split('vec4 metaFour')[0].replaceAll('highp ','');
const common= noiseGLSL+String.raw`
float fb(vec2 p){float f=0.,a=.5;for(int i=0;i<4;i++){f+=a*metaNoise(p);p=mat2(1.7,1.1,-1.1,1.7)*p+vec2(3.2,8.1);a*=.5;}return f;}
vec3 flow(vec3 p,float t){
 float a=sin(p.y*2.5+p.z*1.8+t*.82),b=sin(p.x*1.7-p.y*3.8+t*1.14);
 return vec3(-.65+.18*a+.12*b,.18*sin(p.x*1.2+p.y*1.7+t*.63),.15*cos(p.y*2.7-p.x*.9+t*.75));
}
vec3 deform(vec3 p,float kind,float t){
 float low=pow(clamp((1.42-p.y)/1.42,0.,1.),1.6);
 float mid=sin(clamp((p.y-.15)/1.65,0.,1.)*3.14159);
 vec3 w=flow(p,t);
 p.x+=low*(.15*w.x+.075*sin(p.y*5.+p.z*6.+t*1.7));
 p.z+=low*(.13*sin(p.x*6.+p.y*5.+t*1.4)+w.z*.22);
 p.y+=low*.018*sin(p.x*7.+p.z*4.+t*1.5);
 p.x+=.018*mid*sin(t*.8+p.y*.7);
 if(kind>1.5){float f=1.-smoothstep(.78,1.65,p.y);p.x+=f*.036*sin(t*1.1+kind);p.z+=f*.047*sin(t*.94+kind*2.);}
 if(kind>.5&&kind<1.5){p.x+=.018*sin(t*.82)*smoothstep(1.7,2.36,p.y);p.z+=.022*sin(t*.65)*smoothstep(1.7,2.36,p.y);}
 return p;
}
`;
let seed=112109;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function bytes(b64){let b=atob(b64),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;}
const asset=generateMourner(T,JSON.parse(document.getElementById('mourner-topology').textContent)),hero=new T.Group();scene.add(hero);
// B01: original procedural model, hierarchical rigid bones and GPU linear blend skinning.
// Stationary performance, no invented walking clip: the source robe has no separate legs.
const mournerRig=(()=>{
 const bones=[
 ['pelvis',-1,[0,.86,0]],['spine',0,[.015,1.08,0]],['chest',1,[.025,1.43,0]],['head',2,[.02,1.78,.01]],
 ['upperL',2,[-.225,1.62,0]],['foreL',4,[-.36,1.33,.025]],['handL',5,[-.42,.86,.015]],
 ['upperR',2,[.225,1.62,0]],['foreR',7,[.36,1.33,.025]],['handR',8,[.42,.86,.015]]];
 const matrices=bones.map(()=>new T.Matrix4()), uniforms={};
 bones.forEach((b,i)=>uniforms['inkBone'+i]={value:matrices[i]});
 // Eight-second original keyframed gesture, degrees: pitch/yaw/roll per joint.
 // Pose 0 and 8 match, smoothstep interpolation gives zero seam velocity.
 const keys=[
 [0, [[0,0,0],[0,0,0],[0,0,0],[5,-5,-3],[0,0,-3],[-4,0,-6],[0,0,0],[0,0,4],[-3,0,5],[0,0,0]]],
 [2, [[0,0,0],[1,-2,-1],[-2,-4,-2],[-8,10,3],[0,0,-7],[-9,0,-9],[3,0,-3],[-3,0,7],[-12,0,10],[2,0,2]]],
 [4, [[0,0,0],[1,2,1],[-1,6,2],[-11,-15,-4],[-5,0,-12],[-15,0,-18],[6,0,-5],[2,0,5],[-5,0,7],[0,0,3]]],
 [6, [[0,0,0],[0,-1,0],[2,-2,0],[7,7,2],[1,0,-4],[-5,0,-6],[0,0,0],[-5,0,12],[-13,0,17],[5,0,4]]],
 [8, [[0,0,0],[0,0,0],[0,0,0],[5,-5,-3],[0,0,-3],[-4,0,-6],[0,0,0],[0,0,4],[-3,0,5],[0,0,0]]]];
 const local=new T.Matrix4(), rotX=new T.Matrix4(),rotY=new T.Matrix4(),rotZ=new T.Matrix4(), inv=new T.Matrix4(), trans=new T.Matrix4();
 function update(time){
  let t=((time%8)+8)%8,j=Math.min(3,Math.floor(t/2)),u=(t-keys[j][0])/2;u=u*u*(3-2*u);
  for(let i=0;i<bones.length;i++){
   let b=bones[i],p=b[2],a=keys[j][1][i],c=keys[j+1][1][i],r=a.map((v,k)=>(v+(c[k]-v)*u)*Math.PI/180);
   rotX.makeRotationX(r[0]);rotY.makeRotationY(r[1]);rotZ.makeRotationZ(r[2]);
   trans.makeTranslation(...p);inv.makeTranslation(-p[0],-p[1],-p[2]);local.copy(trans).multiply(rotZ).multiply(rotY).multiply(rotX).multiply(inv);
   matrices[i].copy(b[1]<0?local:matrices[b[1]]);if(b[1]>=0)matrices[i].multiply(local);
  }
 }
 const glsl=String.raw`
 uniform mat4 inkBone0,inkBone1,inkBone2,inkBone3,inkBone4,inkBone5,inkBone6,inkBone7,inkBone8,inkBone9;
 mat4 inkSkin(vec3 bind,float kind){
  if(kind>1.5){
   mat4 upper=kind<2.5?inkBone4:inkBone7,fore=kind<2.5?inkBone5:inkBone8,hand=kind<2.5?inkBone6:inkBone9;
   float el=1.-smoothstep(1.23,1.43,bind.y),wr=1.-smoothstep(.83,.94,bind.y),sh=smoothstep(1.48,1.68,bind.y);
   mat4 arm=upper*(1.-el)+fore*el;arm=arm*(1.-wr)+hand*wr;return arm*(1.-sh)+inkBone2*sh;
  }
  if(kind>.5)return inkBone3;
  float a=smoothstep(.54,1.13,bind.y),b=smoothstep(1.08,1.55,bind.y),c=smoothstep(1.66,1.82,bind.y);
  mat4 low=mat4(1.)*(1.-a)+inkBone1*a;mat4 top=low*(1.-b)+inkBone2*b;return top*(1.-c)+inkBone3*c;
 }
 vec3 inkPose(vec3 bind,vec3 p,float kind){return (inkSkin(bind,kind)*vec4(p,1.)).xyz;}
 `;
 update(0);return {bones,matrices,uniforms,glsl,update,keys};
})();

function mat(kind){return new T.ShaderMaterial({uniforms:{time:clock,kind:{value:kind},...mournerRig.uniforms},side:T.DoubleSide,vertexShader:common+mournerRig.glsl+' uniform float time,kind;varying vec3 vP,vN,vBase;void main(){vBase=position;vec3 p=inkPose(position,deform(position,kind,time),kind);vP=p;vN=normalize(mat3(inkSkin(position,kind))*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:common+String.raw`
varying vec3 vP,vN,vBase;uniform float time,kind;
void main(){vec3 N=normalize(vN);float rim=pow(1.-abs(dot(N,normalize(cameraPosition-vP))),2.0);float top=max(0.,dot(N,normalize(vec3(-.4,.9,.3))));
float a=atan(vBase.z,vBase.x),fold=fb(vec2(a*11.+vBase.y*3.,vBase.y*15.)),grain=metaNoise(vBase.xy*220.);
float c=.013+top*.035+rim*.060+pow(fold,2.)*.10+grain*.015;
if(kind>.5&&kind<1.5)c*=.66;
gl_FragColor=vec4(vec3(c),1.);
}`});}
for(const p of asset.parts){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p.positions,3));g.setAttribute('normal',new T.BufferAttribute(p.normals,3));g.setIndex(new T.BufferAttribute(p.indices,1));g.computeBoundingSphere();const m=new T.Mesh(g,mat(p.kind));m.name=p.name;hero.add(m);}
const sky=new T.Mesh(new T.SphereGeometry(100,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:clock},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
varying vec3 w;uniform float time;void main(){vec3 dir=normalize(w-cameraPosition);vec2 p=dir.xy*4.;float n=fb(p+vec2(time*.014,0.));float cloud=fb(p*2.7+vec2(3.,-time*.01));float horizon=exp(-abs(dir.y)*8.);float gray=.93+.045*n-.085*pow(cloud,1.7)-.035*max(dir.y,0.);gray=mix(gray,.88,horizon*.36);float night=smoothstep(17.,26.,cameraPosition.x)*(1.-smoothstep(36.,44.,cameraPosition.x));float darkSky=mix(.89,.035,smoothstep(.015,.49,dir.y));gray=mix(gray,darkSky+(n-.5)*.09,night);float cocoonSky=smoothstep(57.,64.,cameraPosition.x);gray=mix(gray,mix(.71+.16*n-.10*cloud,.735,horizon*.95),cocoonSky);gl_FragColor=vec4(vec3(gray),1.);}`}));sky.renderOrder=-10;scene.add(sky);
const groundGeo=new T.PlaneGeometry(320,320,240,240);groundGeo.rotateX(-Math.PI/2);const gp=groundGeo.attributes.position;
for(let i=0;i<gp.count;i++){let x=gp.getX(i),z=gp.getZ(i),r=Math.hypot(x,z);gp.setY(i,(M.noise2(x*.3,z*.3,17)-.5)*.35*Math.min(1,r/5));}
for(let i=0;i<gp.count;i++){let x=gp.getX(i),z=gp.getZ(i);let a=Math.max(Math.abs(x-28),Math.abs(z+3.2));let k=1-T.MathUtils.smoothstep(a,13,14);gp.setY(i,T.MathUtils.lerp(gp.getY(i),-.24,k));}gp.needsUpdate=true;groundGeo.computeVertexNormals();
const ground=new T.Mesh(groundGeo,new T.ShaderMaterial({uniforms:{time:clock},vertexShader:'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
varying vec3 w,n;uniform float time;void main(){vec2 p=w.xz;float r=length(p-cameraPosition.xz);float fog=1.-exp(-r*.045-r*r*.0008);
float broad=fb(p*.55),sand=fb(vec2(p.x*.9+p.y*.35,p.y*4.7)),grit=metaNoise(p*34.);float cracks=pow(max(0.,1.-abs(metaNoise(p*2.4)-.5)*19.),4.);
float v=.76+(broad-.5)*.26+(sand-.5)*.22+(grit-.5)*.09-cracks*.055;
float foot=exp(-dot(p*vec2(1.4,3.),p*vec2(1.4,3.)));float longShadow=exp(-pow((p.x+.45*p.y)*1.8,2.)-pow(p.y*.65,2.));v-=foot*.31+longShadow*.075;vec2 cp=p-vec2(66.,-5.2);v-=.37*exp(-dot(cp,cp)*.003)+.18*exp(-dot(cp,cp)*.6);vec2 sunp=p-vec2(48.,-4.2);float nearSun=exp(-dot(sunp,sunp)*.004);v-=nearSun*(.24+.10*grit)+.17*exp(-dot(sunp,sunp)*1.7);vec2 tp=p-vec2(12.,-1.8);v-=.33*exp(-dot(tp*vec2(2.,3.4),tp*vec2(2.,3.4)));
float farTone=mix(.88,.735,smoothstep(57.,64.,cameraPosition.x));v=mix(v,farTone,fog);gl_FragColor=vec4(vec3(v),1.);
}`}));scene.add(ground);
const fiberGLSL=common+mournerRig.glsl+String.raw`
vec3 strand(vec3 root,vec4 spec,float t,float tm,float rootKind){
 float phase=spec.x,len=spec.y,lift=spec.z,side=spec.w;
 float y=t*t;
 vec3 d=flow(root+vec3(-t*len,t*.4,0.),tm);
 vec3 p=inkPose(root,deform(root,rootKind,tm),rootKind);
 float curve=sin(t*3.14159265);
 p.x+=side*len*t*(.78+.14*sin(phase+t*3.+tm*.39));
 p.y+=lift*curve+(.32*sin(phase+t*6.1+tm*.61)+.085*sin(t*15.+phase*3.-tm*1.3))*t+ .16*d.y*t;
 p.z+=.62*curve*sin(phase+t*2.9+tm*.29)+.19*sin(t*7.+phase*2.+tm*.9)*t+d.z*t;
 return p;
}
`;
const roots=[],specs=[],rootKinds=[];
const bundles=Array.from({length:19},(_,i)=>({head:i<7,y:i<7?1.88+rnd()*.36:.63+rnd()*1.08,angle:rnd()*6.283,phase:rnd()*6.283,len:1.0+rnd()*2.7,lift:(rnd()-.38)*1.1,side:i<15?-1:1}));
for(const g of bundles){const attr=hero.children[g.head?1:0].geometry.attributes.position;g.pool=[];for(let j=0;j<attr.count;j++){let x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j),angle=Math.atan2(z,x-.025),delta=Math.atan2(Math.sin(angle-g.angle),Math.cos(angle-g.angle));if(Math.abs(y-g.y)<(g.head?.09:.17)&&Math.abs(delta)<.7&&(!g.head||y>1.84))g.pool.push([x,y,z]);}if(!g.pool.length)throw Error('No fiber roots');}
for(let i=0;i<1650;i++){const g=bundles[i%bundles.length],root=g.pool[Math.floor(rnd()*g.pool.length)];roots.push(root);rootKinds.push(g.head?1:0);specs.push([g.phase+(rnd()-.5)*.8,g.len*(.66+.65*rnd()),g.lift+(rnd()-.5)*.5,g.side]);}
const N=roots.length,seg=22,points=N*seg*2,rp=new Float32Array(points*3),sp=new Float32Array(points*4),tt=new Float32Array(points),weight=new Float32Array(points),rootK=new Float32Array(points);let v=0;
for(let i=0;i<N;i++){const op=.012+.15*Math.pow(rnd(),2.3);for(let j=0;j<seg;j++)for(let k=0;k<2;k++){rp.set(roots[i],v*3);sp.set(specs[i],v*4);tt[v]=(j+k)/seg;weight[v]=op;rootK[v]=rootKinds[i];v++;}}
const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(rp,3));fg.setAttribute('spec',new T.BufferAttribute(sp,4));fg.setAttribute('along',new T.BufferAttribute(tt,1));fg.setAttribute('weight',new T.BufferAttribute(weight,1));fg.setAttribute('rootKind',new T.BufferAttribute(rootK,1));
const fibers=new T.LineSegments(fg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,...mournerRig.uniforms},vertexShader:fiberGLSL+' attribute vec4 spec;attribute float along,weight,rootKind;uniform float time;varying float alpha;void main(){vec3 p=strand(position,spec,along,time,rootKind);alpha=weight*pow(1.-along,.55)*smoothstep(0.,.04,along);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(vec3(.018),alpha);}'}));fibers.frustumCulled=false;scene.add(fibers);
const rr=[],ss=[],uvs=[],widths=[],rKinds=[],indices=[];for(let i=0;i<135;i++){let j=Math.floor(rnd()*N),root=roots[j],spec=specs[j],offset=rr.length/3;let width=.025+Math.pow(rnd(),1.5)*.24;for(let k=0;k<=30;k++)for(let m=0;m<2;m++){rr.push(...root);ss.push(...spec);uvs.push(k/30,m);widths.push(width);rKinds.push(rootKinds[j]);}for(let k=0;k<30;k++){let a=offset+k*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(rr,3));rg.setAttribute('spec',new T.Float32BufferAttribute(ss,4));rg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));rg.setAttribute('width',new T.Float32BufferAttribute(widths,1));rg.setAttribute('rootKind',new T.Float32BufferAttribute(rKinds,1));rg.setIndex(indices);
// B02 candidate: fixed-step position-based dynamics on the original ribbon lattice.
// Animated collision proxies are derived from the actual robe and sleeve meshes.
const cloth=(()=>{
 const S=11,F=31,C=135,V=S*2*C,dt=1/60,iter=5,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
 const pos=new Float32Array(V*3),prev=new Float32Array(V*3),goal=new Float32Array(V*3),mass=new Float32Array(V),edges=[],proxies=[],renderPos=new Float32Array(F*2*C*3),renderGoal=new Float32Array(renderPos.length),grid=Array.from({length:20*16*16},()=>[]);
 const root=rg.attributes.position.array,sp=rg.attributes.spec.array,kind=rg.attributes.rootKind.array,w=rg.attributes.width.array;
 function pose(x,y,z,k,t,out,o){
  const low=Math.pow(clamp((1.42-y)/1.42,0,1),1.6),mid=Math.sin(clamp((y-.15)/1.65,0,1)*Math.PI);
  let a=Math.sin(y*2.5+z*1.8+t*.82),b=Math.sin(x*1.7-y*3.8+t*1.14),wx=-.65+.18*a+.12*b,wz=.15*Math.cos(y*2.7-x*.9+t*.75),X=x+low*(.15*wx+.075*Math.sin(y*5+z*6+t*1.7));
  let Z=z+low*(.13*Math.sin(X*6+y*5+t*1.4)+wz*.22),Y=y+low*.018*Math.sin(X*7+Z*4+t*1.5);X+=.018*mid*Math.sin(t*.8+Y*.7);
  if(k>1.5){let f=1-smooth(.78,1.65,Y);X+=f*.036*Math.sin(t*1.1+k);Z+=f*.047*Math.sin(t*.94+k*2);}
  if(k>.5&&k<1.5){X+=.018*Math.sin(t*.82)*smooth(1.7,2.36,Y);Z+=.022*Math.sin(t*.65)*smooth(1.7,2.36,Y);}
  let weights;if(k>1.5){let l=k<2.5?4:7,e=1-smooth(1.23,1.43,y),r=1-smooth(.83,.94,y),s=smooth(1.48,1.68,y);weights=[[l,(1-e)*(1-r)*(1-s)],[l+1,e*(1-r)*(1-s)],[l+2,r*(1-s)],[2,s]];}
  else if(k>.5)weights=[[3,1]];
  else{let a=smooth(.54,1.13,y),b=smooth(1.08,1.55,y),c=smooth(1.66,1.82,y);weights=[[-1,(1-a)*(1-b)*(1-c)],[1,a*(1-b)*(1-c)],[2,b*(1-c)],[3,c]];}
  let xx=0,yy=0,zz=0;for(let [i,h] of weights){if(h<1e-8)continue;if(i<0){xx+=X*h;yy+=Y*h;zz+=Z*h;continue;}let m=mournerRig.matrices[i].elements;xx+=(m[0]*X+m[4]*Y+m[8]*Z+m[12])*h;yy+=(m[1]*X+m[5]*Y+m[9]*Z+m[13])*h;zz+=(m[2]*X+m[6]*Y+m[10]*Z+m[14])*h;}
  out[o]=xx;out[o+1]=yy;out[o+2]=zz;
 }
 const anchors=new Float32Array(C*3);
 function targets(t,full=false){const count=full?F:S,dst=full?renderGoal:goal;
  for(let c=0;c<C;c++){let i=c*F*2,o=i*3,si=i*4,x=root[o],y=root[o+1],z=root[o+2],ph=sp[si],len=sp[si+1],lift=sp[si+2],side=sp[si+3],width=w[i];pose(x,y,z,kind[i],t,anchors,c*3);
   for(let j=0;j<count;j++){let u=j/(count-1),r=Math.sin(u*Math.PI),wx=x-u*len,wy=y+u*.4,windY=.18*Math.sin(wx*1.2+wy*1.7+t*.63),windZ=.15*Math.cos(wy*2.7-wx*.9+t*.75);
    let X=anchors[c*3]+side*len*u*(.78+.14*Math.sin(ph+u*3+t*.39)),Y=anchors[c*3+1]+lift*r+(.32*Math.sin(ph+u*6.1+t*.61)+.085*Math.sin(u*15+ph*3-t*1.3))*u+.16*windY*u,Z=anchors[c*3+2]+.62*r*Math.sin(ph+u*2.9+t*.29)+.19*Math.sin(u*7+ph*2+t*.9)*u+windZ*u;
    for(let m=0;m<2;m++){let n=(c*count+j)*2+m,k=n*3,off=(m-.5)*width;dst[k]=X;dst[k+1]=Y+off*r*(.75+.25*Math.sin(ph+u*8+t));dst[k+2]=Z+off*Math.cos(ph+u*5+t*.6);if(!full)mass[n]=j===0?0:1;}
   }
  }
 }
 // Ring samples from the original meshes, posed using the same skin and wind equation.
 const ringSets=[];
 for(const [part,rows,sides,stride] of [[0,101,112,5],[1,57,88,4],[2,31,88,4],[3,61,40,5],[4,27,24,4],[9,61,40,5],[10,27,24,4]]){
  const a=asset.parts[part];if(a.positions.length/3!==rows*sides)throw Error('Cloth collider topology '+part);
  let rings=[];for(let j=0;j<rows;j+=stride)rings.push(j);if(rings.at(-1)!==rows-1)rings.push(rows-1);
  ringSets.push({a,rows,sides,rings,centers:new Float32Array(rings.length*6)});
 }
 const tmp=new Float32Array(3);
 function updateProxies(t){
  proxies.length=0;for(const b of grid)b.length=0;
  for(const set of ringSets){const {a,sides,rings,centers}=set;
   for(let j=0;j<rings.length;j++){let row=rings[j],cx=0,cy=0,cz=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity,n=0;
    const step=Math.max(1,Math.floor(sides/16));for(let k=0;k<sides;k+=step){let o=(row*sides+k)*3;pose(a.positions[o],a.positions[o+1],a.positions[o+2],a.kind,t,tmp,0);let [x,y,z]=tmp;cx+=x;cy+=y;cz+=z;n++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
    cx/=n;cy/=n;cz/=n;let o=j*6;centers.set([cx,cy,cz,Math.max(maxX-cx,cx-minX)+.018,Math.max(maxY-cy,cy-minY)+.015,Math.max(maxZ-cz,cz-minZ)+.018],o);
   }
   // Ellipsoid capsules between neighboring posed cross sections (conservative padding).
   for(let j=0;j<rings.length-1;j++){let o=j*6,k=o+6,ax=centers[o],ay=centers[o+1],az=centers[o+2],bx=centers[k],by=centers[k+1],bz=centers[k+2];
    let rx=Math.max(centers[o+3],centers[k+3],.025),rz=Math.max(centers[o+5],centers[k+5],.025),ry=Math.max(centers[o+4],centers[k+4],.035);
    // Sleeve/hand rings have different axes: use conservative circular transverse radii.
    if(a.kind>1.5){let r=Math.max(rx,ry,rz);rx=ry=rz=r;}
    let c=[ax,ay,az,bx,by,bz,rx,ry,rz],id=proxies.length;proxies.push(c);
    for(let x=Math.max(0,Math.floor((Math.min(ax,bx)-rx+2.5)*4));x<=Math.min(19,Math.floor((Math.max(ax,bx)+rx+2.5)*4));x++)
    for(let y=Math.max(0,Math.floor((Math.min(ay,by)-ry+.5)*4));y<=Math.min(15,Math.floor((Math.max(ay,by)+ry+.5)*4));y++)
    for(let z=Math.max(0,Math.floor((Math.min(az,bz)-rz+2)*4));z<=Math.min(15,Math.floor((Math.max(az,bz)+rz+2)*4));z++)grid[(x*16+y)*16+z].push(id);
   }
  }
 }
 function project(arr,i,write=true){
  let x=arr[i],y=arr[i+1],z=arr[i+2],maxPen=0;
  let ix=Math.floor((x+2.5)*4),iy=Math.floor((y+.5)*4),iz=Math.floor((z+2)*4);
  if(ix<0||ix>=20||iy<0||iy>=16||iz<0||iz>=16){if(write)arr[i+1]=Math.max(.025,y);return 0;}
  const list=grid[(ix*16+iy)*16+iz];for(const id of list){let c=proxies[id],ax=c[0],ay=c[1],az=c[2],bx=c[3],by=c[4],bz=c[5],rx=c[6],ry=c[7],rz=c[8];if(y<Math.min(ay,by)-ry||y>Math.max(ay,by)+ry||x<Math.min(ax,bx)-rx||x>Math.max(ax,bx)+rx||z<Math.min(az,bz)-rz||z>Math.max(az,bz)+rz)continue;
   let dx=(bx-ax)/rx,dy=(by-ay)/ry,dz=(bz-az)/rz,px=(x-ax)/rx,py=(y-ay)/ry,pz=(z-az)/rz,u=clamp((px*dx+py*dy+pz*dz)/Math.max(1e-9,dx*dx+dy*dy+dz*dz),0,1);let X=px-dx*u,Y=py-dy*u,Z=pz-dz*u,l=Math.hypot(X,Y,Z);
   if(l<1){maxPen=Math.max(maxPen,1-l);if(write){if(l<1e-7){X=1;Y=Z=0;l=1;}x=ax+(dx*u+X/l*1.003)*rx;y=ay+(dy*u+Y/l*1.003)*ry;z=az+(dz*u+Z/l*1.003)*rz;}}
  }
  if(write){arr[i]=x;arr[i+1]=Math.max(.025,y);arr[i+2]=z;}return maxPen;
 }
 function add(a,b,stiff){let i=a*3,j=b*3;edges.push([i,j,Math.max(.0001,Math.hypot(pos[i]-pos[j],pos[i+1]-pos[j+1],pos[i+2]-pos[j+2])),mass[a],mass[b],stiff]);}
 let time=NaN,steps=0,contacts=0,lastMs=0,dropped=0;
 function reset(t){mournerRig.update(t);targets(t);updateProxies(t);pos.set(goal);for(let i=0;i<V;i++)if(mass[i])for(let k=0;k<6;k++){if(project(pos,i*3)<=0)break;}prev.set(pos);time=t;}
 reset(0);
 for(let c=0;c<C;c++)for(let j=0;j<S;j++){let a=(c*S+j)*2;add(a,a+1,.95);if(j+1<S){add(a,a+2,.94);add(a+1,a+3,.94);add(a,a+3,.64);add(a+1,a+2,.64);}if(j+2<S){add(a,a+4,.20);add(a+1,a+5,.20);}}
 function step(t){mournerRig.update(t);targets(t);updateProxies(t);contacts=0;
  for(let n=0;n<V;n++){let i=n*3;if(!mass[n]){pos.set(goal.subarray(i,i+3),i);prev.set(goal.subarray(i,i+3),i);continue;}
   let x=pos[i],y=pos[i+1],z=pos[i+2],u=(Math.floor(n/2)%S)/(S-1);
   pos[i]=x+(x-prev[i])*.96+((goal[i]-x)*22-.12*(1+Math.sin(t*2+y*4)))*dt*dt;
   pos[i+1]=y+(y-prev[i+1])*.96+((goal[i+1]-y)*22-.38*u)*dt*dt;
   pos[i+2]=z+(z-prev[i+2])*.96+((goal[i+2]-z)*22+.30*Math.sin(t*1.2+x*4))*dt*dt;
   prev[i]=x;prev[i+1]=y;prev[i+2]=z;
  }
  for(let pass=0;pass<iter;pass++){
   for(const [i,j,len,ma,mb,s] of edges){let x=pos[j]-pos[i],y=pos[j+1]-pos[i+1],z=pos[j+2]-pos[i+2],l=Math.hypot(x,y,z),k=(l-len)*s/(Math.max(l,1e-7)*Math.max(ma+mb,1));pos[i]+=x*k*ma;pos[i+1]+=y*k*ma;pos[i+2]+=z*k*ma;pos[j]-=x*k*mb;pos[j+1]-=y*k*mb;pos[j+2]-=z*k*mb;}
   for(let n=0;n<V;n++)if(mass[n]){let i=n*3;if(project(pos,i)>0)contacts++;}
  }steps++;
 }
 function update(t){let start=performance.now();if(!Number.isFinite(time)||t<time||t-time>.25)reset(t);
  let budget=2;while(time+dt<=t+1e-8&&budget--){time+=dt;step(time);}if(t-time>dt*2){dropped++;time=t;prev.set(pos);mournerRig.update(t);targets(t);updateProxies(t);}
  // Render pose is coherent with the current rig even between simulation ticks.
  if(Math.abs(t-time)>1e-7){mournerRig.update(t);targets(t);updateProxies(t);}
  for(let n=0;n<V;n++){let i=n*3;if(!mass[n])pos.set(goal.subarray(i,i+3),i);else for(let k=0;k<5;k++){if(project(pos,i)<=0)break;}}
  targets(t,true);
  for(let c=0;c<C;c++)for(let j=0;j<F;j++)for(let m=0;m<2;m++){
   let u=j*(S-1)/(F-1),lo=Math.min(S-2,Math.floor(u)),a=u-lo,i=((c*S+lo)*2+m)*3,k=i+6,o=((c*F+j)*2+m)*3;
   for(let n=0;n<3;n++)renderPos[o+n]=renderGoal[o+n]+(pos[i+n]-goal[i+n])*(1-a)+(pos[k+n]-goal[k+n])*a;
   if(j>0)for(let n=0;n<10;n++){if(project(renderPos,o)<=0)break;}
  }
  rg.attributes.clothPosition.needsUpdate=true;lastMs=performance.now()-start;
 }
 function diagnostics(){let penetration=0,stretch=0,finite=true,pins=0;for(let n=0;n<V;n++){let i=n*3;finite=finite&&Number.isFinite(pos[i]+pos[i+1]+pos[i+2]);if(mass[n])penetration=Math.max(penetration,project(pos,i,false));else pins=Math.max(pins,Math.hypot(pos[i]-goal[i],pos[i+1]-goal[i+1],pos[i+2]-goal[i+2]));}
 for(const [i,j,len] of edges)if(len>.015)stretch=Math.max(stretch,Math.abs(Math.hypot(pos[i]-pos[j],pos[i+1]-pos[j+1],pos[i+2]-pos[j+2])/len-1));
 let renderPenetration=0;for(let n=0;n<renderPos.length/3;n++)if(Math.floor(n/2)%F>0)renderPenetration=Math.max(renderPenetration,project(renderPos,n*3,false));return {steps,contacts,penetration,renderPenetration,stretch,pins,finite,dropped,proxies:proxies.length,vertices:V,renderVertices:renderPos.length/3,constraints:edges.length,lastMs};}
 rg.setAttribute('clothPosition',new T.BufferAttribute(renderPos,3));
 return {update,reset,diagnostics,positions:pos,renderPositions:renderPos};
})();

const ribbons=new T.Mesh(rg,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:clock,...mournerRig.uniforms},vertexShader:'attribute vec4 spec;attribute vec3 clothPosition;varying vec2 v;varying float phase;void main(){v=uv;phase=spec.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(clothPosition,1.);}' ,fragmentShader:'varying vec2 v;varying float phase;void main(){float edge=pow(max(0.,1.-abs(v.y*2.-1.)),.65);float a=edge*sin(v.x*3.14159)*pow(1.-v.x,.45)*(.24+.12*sin(phase+v.x*19.+v.y*6.));gl_FragColor=vec4(vec3(.025),a);}'}));ribbons.frustumCulled=false;scene.add(ribbons);
// Distant bent markers made of tapered continuous branch geometry.
for(let i=0;i<19;i++){let x=(rnd()-.5)*36,z=-7-rnd()*35,h=.8+rnd()*2.3;let pts=[new T.Vector3(x,0,z),new T.Vector3(x+.1,h*.35,z),new T.Vector3(x-.15,h*.7,z+.09),new T.Vector3(x-.4,h,z+.16)],curve=new T.CatmullRomCurve3(pts);let g=new T.TubeGeometry(curve,12,.021,5,false);let shade=.47+.24*(-z/42);scene.add(new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(shade,shade,shade),transparent:true,opacity:.38})));}
const pCount=850,pArr=new Float32Array(pCount*3),phase=new Float32Array(pCount);for(let i=0;i<pCount;i++){pArr[i*3]=(rnd()-.5)*11;pArr[i*3+1]=rnd()*4;pArr[i*3+2]=(rnd()-.5)*8;phase[i]=rnd()*6.283;}
const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(pArr,3));dustGeo.setAttribute('phase',new T.BufferAttribute(phase,1));const dust=new T.Points(dustGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:common+'uniform float time;attribute float phase;varying float a;void main(){vec3 p=position;vec3 w=flow(p,time);p.x+=sin(time*.18+phase)*1.5+w.x*.2;p.y+=sin(time*.4+phase)*.25;p.z+=w.z;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(5./-v.z,1.,2.2);a=.12+.14*sin(phase+time*.35)*sin(phase+time*.35);}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.09),a*(1.-smoothstep(.12,.5,r)));}'}));scene.add(dust);

// A04: authored crooked tree, with continuous parent/child branch geometry.
const treeX=12,treeZ=-1.8,treeGroup=new T.Group();treeGroup.position.set(treeX,0,treeZ);scene.add(treeGroup);
let treeSeed=98217;function tr(){treeSeed=(Math.imul(treeSeed,1664525)+1013904223)>>>0;return treeSeed/4294967296;}
const tv=[],tn=[],ti=[],stiff=[],branchPaths=[],emitters=[];
function tubeTree(pts,r0,r1,depth,root=false){
 const curve=new T.CatmullRomCurve3(pts),segments=depth===0?25:depth===1?15:depth===2?10:6,sides=depth===0?18:depth===1?11:depth===2?8:5,frames=curve.computeFrenetFrames(segments,false),base=tv.length/3;
 for(let j=0;j<=segments;j++){
  let t=j/segments,c=curve.getPointAt(t),radius=r1+(r0-r1)*Math.pow(1-t,.8);
  for(let k=0;k<sides;k++){let a=k/sides*Math.PI*2,rough=1+.16*Math.sin(a*5+t*9)+.08*Math.cos(a*9-t*17),n=frames.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[j],Math.sin(a));let p=c.clone().addScaledVector(n,radius*rough);tv.push(p.x,p.y,p.z);tn.push(n.x,n.y,n.z);stiff.push(Math.max(0,Math.min(1,c.y/3.6)));}
 }
 for(let j=0;j<segments;j++)for(let k=0;k<sides;k++){let a=base+j*sides+k,b=base+j*sides+(k+1)%sides;ti.push(a,b,a+sides,b,b+sides,a+sides);}
 branchPaths.push({depth,length:curve.getLength()});
 return curve;
}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const trunk=tubeTree([V(.03,-.13,0),V(.06,.38,.015),V(-.14,.83,.08),V(-.53,1.36,.08),V(-.72,1.83,-.04),V(-.55,2.24,-.04),V(-.34,2.72,.07),V(-.43,3.23,.10),V(-.18,3.86,.02)],.19,.010,0);
function branch(start,dir,len,r,depth){
 const points=[start.clone()];let d=dir.clone().normalize();
 for(let j=1;j<=6;j++){d.add(V((tr()-.5)*.50,(tr()-.42)*.36,(tr()-.5)*.42)).normalize();points.push(points[j-1].clone().addScaledVector(d,len/6));}
 const curve=tubeTree(points,r,Math.max(.0017,r*.045),depth);
 if(depth<=2)emitters.push(curve.getPointAt(.65));
 if(depth<4){const n=depth===1?5:depth===2?3:2;for(let k=0;k<n;k++){let t=.28+(k+.4+tr()*.45)/n*.68,origin=curve.getPointAt(t),tan=curve.getTangentAt(t),a=tr()*6.283;let b=tan.clone().multiplyScalar(.53).add(V(Math.cos(a)*.78,.32+tr()*.50,Math.sin(a)*.78));branch(origin,b,len*(.41+tr()*.20),r*(.31+tr()*.15),depth+1);}}
}
const main=[ [.31,-1,.37,.13,1.55,.10],[.42,1,.25,-.18,1.43,.085],[.51,-1,.77,.24,1.28,.071],[.58,1,.70,.13,1.82,.080],[.69,-.6,.92,-.38,1.12,.052],[.76,.8,.75,.27,1.31,.050],[.86,-.42,.92,.12,.81,.027],[.93,.6,.88,-.24,.69,.019] ];
for(const [t,x,y,z,len,r] of main)branch(trunk.getPointAt(t),V(x,y,z),len,r,1);
for(let i=0;i<8;i++){let a=i/8*6.283+(tr()-.5)*.4,r=.42+tr()*.55;tubeTree([V(0,.12,0),V(Math.cos(a)*r*.43,.065,Math.sin(a)*r*.43),V(Math.cos(a)*r,-.035,Math.sin(a)*r)],.10,.006,2,true);}
const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(tv,3));tg.setAttribute('normal',new T.Float32BufferAttribute(tn,3));tg.setAttribute('flex',new T.Float32BufferAttribute(stiff,1));tg.setIndex(ti);tg.computeBoundingSphere();
const treeMotion=common+String.raw`
vec3 bendTree(vec3 p,float t){
 float h=max(0.,p.y),w=pow(clamp(h/4.,0.,1.2),1.7);vec3 wind=flow(p+vec3(12.,0.,-1.8),t);
 p.x+=w*(wind.x*.13+.11*sin(p.y*2.7+p.x*2.0+t*.85)+.045*sin(p.z*6.+p.x*5.+t*1.71));
 p.z+=w*(wind.z*.24+.075*sin(p.y*3.1-p.x*2.3+t*1.2));
 p.y+=w*.027*sin(p.x*4.7+p.z*3.1+t*.76);return p;
}`;
const tree=new T.Mesh(tg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:clock},vertexShader:treeMotion+'uniform float time;varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(bendTree(position,time),1.);}',fragmentShader:common+String.raw`
varying vec3 vP,vN;void main(){float a=atan(vP.z,vP.x),b=fb(vec2(a*10.+vP.y*.5,vP.y*8.)),grain=metaNoise(vP.xz*90.+vP.y*4.);float light=max(0.,dot(normalize(vN),normalize(vec3(-.6,.8,.5))));float c=.019+.047*light+.086*pow(b,3.)+.017*grain;gl_FragColor=vec4(vec3(c),1.);}
`}));tree.name='Crooked black tree';treeGroup.add(tree);
// Wisps advect coherently from real branch junctions. This is a local VFX precursor, not a fluid solver.
const tp=[],ts=[],ta=[],tc=[];const P=4400;
for(let i=0;i<P;i++){const e=emitters[Math.floor(tr()*emitters.length)],life=tr(),spread=.08+tr()*.38;tp.push(e.x,e.y,e.z);ts.push(life,tr()*6.283,spread,.28+tr()*.85);ta.push(.03+Math.pow(tr(),2)*.24);tc.push(tr());}
const tpg=new T.BufferGeometry();tpg.setAttribute('position',new T.Float32BufferAttribute(tp,3));tpg.setAttribute('spec',new T.Float32BufferAttribute(ts,4));tpg.setAttribute('opacity',new T.Float32BufferAttribute(ta,1));tpg.setAttribute('spark',new T.Float32BufferAttribute(tc,1));
const treeMist=new T.Points(tpg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:treeMotion+String.raw`
attribute vec4 spec;attribute float opacity,spark;uniform float time;varying float alpha,vSpark;
void main(){float a=fract(spec.x+time*(.11+spec.w*.07)),p=spec.y;vec3 r=bendTree(position,time);vec3 w=flow(r+vec3(12.,0.,-1.8),time);float spread=spec.z*(.25+a);
vec3 q=r+vec3(-a*(.8+spec.w*.9)+sin(p+a*8.+time*.4)*spread,a*(.35+spec.w*.7)+cos(p+a*7.)*spread,sin(p+a*10.+time*.6)*spread)+w*a*.25;
vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;vSpark=step(.987,spark);gl_PointSize=clamp(mix((12.+30.*a)*spec.w,3.,vSpark)/max(.5,-mv.z)*5.,1.,30.);alpha=opacity*.73*sin(a*3.14159)*mix(1.,3.1,vSpark);}
`,fragmentShader:'varying float alpha,vSpark;void main(){float r=length(gl_PointCoord-.5);float a=pow(max(0.,1.-r*2.),2.);gl_FragColor=vec4(vec3(mix(.025,.94,vSpark)),alpha*a);}'}));treeMist.frustumCulled=false;treeGroup.add(treeMist);

{
const {
	Color,
	Matrix4,
	Mesh,
	PerspectiveCamera,
	Plane,
	ShaderMaterial,
	UniformsUtils,
	Vector3,
	Vector4,
	WebGLRenderTarget,
	HalfFloatType
}=T;

class Reflector extends Mesh {

	constructor( geometry, options = {} ) {

		super( geometry );

		this.isReflector = true;

		this.type = 'Reflector';
		this.camera = new PerspectiveCamera();

		const scope = this;

		const color = ( options.color !== undefined ) ? new Color( options.color ) : new Color( 0x7F7F7F );
		const textureWidth = options.textureWidth || 512;
		const textureHeight = options.textureHeight || 512;
		const clipBias = options.clipBias || 0;
		const shader = options.shader || Reflector.ReflectorShader;
		const multisample = ( options.multisample !== undefined ) ? options.multisample : 4;

		//

		const reflectorPlane = new Plane();
		const normal = new Vector3();
		const reflectorWorldPosition = new Vector3();
		const cameraWorldPosition = new Vector3();
		const rotationMatrix = new Matrix4();
		const lookAtPosition = new Vector3( 0, 0, - 1 );
		const clipPlane = new Vector4();

		const view = new Vector3();
		const target = new Vector3();
		const q = new Vector4();

		const textureMatrix = new Matrix4();
		const virtualCamera = this.camera;

		const renderTarget = new WebGLRenderTarget( textureWidth, textureHeight, { samples: multisample, type: HalfFloatType } );

		const material = new ShaderMaterial( {
			name: ( shader.name !== undefined ) ? shader.name : 'unspecified',
			uniforms: UniformsUtils.clone( shader.uniforms ),
			fragmentShader: shader.fragmentShader,
			vertexShader: shader.vertexShader
		} );

		material.uniforms[ 'tDiffuse' ].value = renderTarget.texture;
		material.uniforms[ 'color' ].value = color;
		material.uniforms[ 'textureMatrix' ].value = textureMatrix;

		this.material = material;

		this.onBeforeRender = function ( renderer, scene, camera ) {

			reflectorWorldPosition.setFromMatrixPosition( scope.matrixWorld );
			cameraWorldPosition.setFromMatrixPosition( camera.matrixWorld );

			rotationMatrix.extractRotation( scope.matrixWorld );

			normal.set( 0, 0, 1 );
			normal.applyMatrix4( rotationMatrix );

			view.subVectors( reflectorWorldPosition, cameraWorldPosition );

			// Avoid rendering when reflector is facing away

			if ( view.dot( normal ) > 0 ) return;

			view.reflect( normal ).negate();
			view.add( reflectorWorldPosition );

			rotationMatrix.extractRotation( camera.matrixWorld );

			lookAtPosition.set( 0, 0, - 1 );
			lookAtPosition.applyMatrix4( rotationMatrix );
			lookAtPosition.add( cameraWorldPosition );

			target.subVectors( reflectorWorldPosition, lookAtPosition );
			target.reflect( normal ).negate();
			target.add( reflectorWorldPosition );

			virtualCamera.position.copy( view );
			virtualCamera.up.set( 0, 1, 0 );
			virtualCamera.up.applyMatrix4( rotationMatrix );
			virtualCamera.up.reflect( normal );
			virtualCamera.lookAt( target );

			virtualCamera.far = camera.far; // Used in WebGLBackground

			virtualCamera.updateMatrixWorld();
			virtualCamera.projectionMatrix.copy( camera.projectionMatrix );

			// Update the texture matrix
			textureMatrix.set(
				0.5, 0.0, 0.0, 0.5,
				0.0, 0.5, 0.0, 0.5,
				0.0, 0.0, 0.5, 0.5,
				0.0, 0.0, 0.0, 1.0
			);
			textureMatrix.multiply( virtualCamera.projectionMatrix );
			textureMatrix.multiply( virtualCamera.matrixWorldInverse );
			textureMatrix.multiply( scope.matrixWorld );

			// Now update projection matrix with new clip plane, implementing code from: http://www.terathon.com/code/oblique.html
			// Paper explaining this technique: http://www.terathon.com/lengyel/Lengyel-Oblique.pdf
			reflectorPlane.setFromNormalAndCoplanarPoint( normal, reflectorWorldPosition );
			reflectorPlane.applyMatrix4( virtualCamera.matrixWorldInverse );

			clipPlane.set( reflectorPlane.normal.x, reflectorPlane.normal.y, reflectorPlane.normal.z, reflectorPlane.constant );

			const projectionMatrix = virtualCamera.projectionMatrix;

			q.x = ( Math.sign( clipPlane.x ) + projectionMatrix.elements[ 8 ] ) / projectionMatrix.elements[ 0 ];
			q.y = ( Math.sign( clipPlane.y ) + projectionMatrix.elements[ 9 ] ) / projectionMatrix.elements[ 5 ];
			q.z = - 1.0;
			q.w = ( 1.0 + projectionMatrix.elements[ 10 ] ) / projectionMatrix.elements[ 14 ];

			// Calculate the scaled plane vector
			clipPlane.multiplyScalar( 2.0 / clipPlane.dot( q ) );

			// Replacing the third row of the projection matrix
			projectionMatrix.elements[ 2 ] = clipPlane.x;
			projectionMatrix.elements[ 6 ] = clipPlane.y;
			projectionMatrix.elements[ 10 ] = clipPlane.z + 1.0 - clipBias;
			projectionMatrix.elements[ 14 ] = clipPlane.w;

			// Render
			scope.visible = false;

			const currentRenderTarget = renderer.getRenderTarget();

			const currentXrEnabled = renderer.xr.enabled;
			const currentShadowAutoUpdate = renderer.shadowMap.autoUpdate;

			renderer.xr.enabled = false; // Avoid camera modification
			renderer.shadowMap.autoUpdate = false; // Avoid re-computing shadows

			renderer.setRenderTarget( renderTarget );

			renderer.state.buffers.depth.setMask( true ); // make sure the depth buffer is writable so it can be properly cleared, see #18897

			if ( renderer.autoClear === false ) renderer.clear();
			renderer.render( scene, virtualCamera );

			renderer.xr.enabled = currentXrEnabled;
			renderer.shadowMap.autoUpdate = currentShadowAutoUpdate;

			renderer.setRenderTarget( currentRenderTarget );

			// Restore viewport

			const viewport = camera.viewport;

			if ( viewport !== undefined ) {

				renderer.state.viewport( viewport );

			}

			scope.visible = true;

		};

		this.getRenderTarget = function () {

			return renderTarget;

		};

		this.dispose = function () {

			renderTarget.dispose();
			scope.material.dispose();

		};

	}

}

Reflector.ReflectorShader = {

	name: 'ReflectorShader',

	uniforms: {

		'color': {
			value: null
		},

		'tDiffuse': {
			value: null
		},

		'textureMatrix': {
			value: null
		}

	},

	vertexShader: /* glsl */`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,

	fragmentShader: /* glsl */`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`
};



 globalThis.__inkReflector=Reflector;
}
const Reflector=globalThis.__inkReflector;delete globalThis.__inkReflector;


// A05 — The Black Pyramid. The monument is deliberately a geometric form in the reference.
const pyramidX=28,pyramidZ=-3.2,pyGroup=new T.Group();pyGroup.position.set(pyramidX,0,pyramidZ);scene.add(pyGroup);
const pyramidHeight=1.27,pyramidRadius=1.40;
const pyGeo=new T.ConeGeometry(pyramidRadius,pyramidHeight,4,24,false);pyGeo.rotateY(Math.PI/4);pyGeo.translate(0,pyramidHeight*.5,0);
const pyramid=new T.Mesh(pyGeo,new T.ShaderMaterial({vertexShader:'varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
varying vec3 p,n;void main(){float grit=fb(p.xz*18.+p.y*7.);float wear=metaNoise(p.xz*125.+p.y*91.);float side=max(0.,dot(normalize(n),normalize(vec3(-.8,.5,.3))));
float seams=pow(max(0.,1.-abs(fract(p.y*11.+.02*grit)-.5)*25.),4.);
float c=.017+side*.045+grit*.022+wear*.016-seams*.009;
float apex=exp(-dot(p-vec3(0.,1.27,0.),p-vec3(0.,1.27,0.))*350.);
gl_FragColor=vec4(vec3(c+apex*.35),1.);}`}));pyramid.name='Obsidian pyramid';pyGroup.add(pyramid);
// A spatial density integral around a twisting, branching plume above the apex.
// Analytic evolving noise field: not a Navier–Stokes solver.
const volumeUniforms={time:clock,center:{value:new T.Vector3(pyramidX,3.62,pyramidZ)},extent:{value:new T.Vector3(2.6,2.35,2.2)}};
const plume=new T.Mesh(new T.BoxGeometry(5.2,4.7,4.4),new T.ShaderMaterial({side:T.FrontSide,transparent:true,depthWrite:false,uniforms:volumeUniforms,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:common+String.raw`
varying vec3 w;uniform float time;uniform vec3 center,extent;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 h=i.xy+vec2(17.,43.)*i.z;float a=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);h+=vec2(17.,43.);float b=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);return mix(a,b,f.z);}
float density(vec3 p){float h=clamp((p.y+2.35)/4.7,0.,1.);float t=time*.36;
 float spiral=h*10.-t;vec2 axis=vec2(sin(spiral)*(.08+.7*h),cos(spiral*.88)*(.08+.38*h));axis.x-=h*h*.9;
 vec2 q=p.xz-axis;float r=.10+.68*pow(h,1.5);
 float noise=n3(p*3.8+vec3(t*.22,-t,0.))*.6+n3(p*8.3+vec3(-t*.15,-t*2.2,0.))*.28+n3(p*17.2+vec3(0.,-t*3.,t*.3))*.12;
 float core=exp(-dot(q,q)/(r*r));float side=exp(-dot(q-vec2(-.65*h,.24*h),q-vec2(-.65*h,.24*h))/(r*r*.85))*.46;
 float shape=(core+side)*smoothstep(0.,.05,h)*(1.-smoothstep(.72,1.,h));
 return max(0.,shape*(noise-.28)*3.2-.045);}
void main(){vec3 ro=cameraPosition-center,rd=normalize(w-cameraPosition);
 vec3 safe=mix(vec3(-1.),vec3(1.),step(vec3(0.),rd))*max(abs(rd),vec3(.00001));
 vec3 a=(-extent-ro)/safe,b=(extent-ro)/safe;vec3 mn=min(a,b),mx=max(a,b);float lo=max(0.,max(mn.x,max(mn.y,mn.z))),hi=min(mx.x,min(mx.y,mx.z));if(hi<=lo)discard;
 float ds=(hi-lo)/28.;float opacity=0.;float j=metaHash(floor(gl_FragCoord.xy))*.75+.125;
 for(int k=0;k<28;k++){vec3 p=ro+rd*(lo+(float(k)+j)*ds);float a=1.-exp(-density(p)*ds*2.6);opacity+=(1.-opacity)*a;if(opacity>.97)break;}
 gl_FragColor=vec4(vec3(.015),opacity*.94);
}`}));plume.position.copy(volumeUniforms.center.value);plume.name='Evolving volumetric ink precursor';pyGroup.attach(plume);
// Fine grains, sparks and drifting dust use the same plume axis, independent ages.
const pyP=5200,pyPos=new Float32Array(pyP*3),pySpec=new Float32Array(pyP*4);
for(let i=0;i<pyP;i++){let j=i*3,k=i*4;pyPos[j]=tr()-.5;pyPos[j+1]=tr();pyPos[j+2]=tr()-.5;pySpec[k]=tr()*6.283;pySpec[k+1]=.35+tr()*1.4;pySpec[k+2]=tr();pySpec[k+3]=tr();}
const pyPg=new T.BufferGeometry();pyPg.setAttribute('position',new T.BufferAttribute(pyPos,3));pyPg.setAttribute('spec',new T.BufferAttribute(pySpec,4));
const pyDust=new T.Points(pyPg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:common+String.raw`
attribute vec4 spec;uniform float time;varying float alpha,light;
void main(){float h=fract(position.y+time*(.055+spec.y*.022));float a=spec.x+h*9.-time*.36;float r=pow(h,.86)*spec.y;
vec3 p=vec3(sin(a)*r-h*h*.9,1.27+h*5.1,cos(a)*r*.64);
p.x+=position.x*h*2.1;p.z+=position.z*h*1.9;vec4 mv=modelViewMatrix*vec4(p,1.);
gl_Position=projectionMatrix*mv;light=step(.988,spec.z);gl_PointSize=clamp((1.+light*2.+spec.w*.9)*11./max(1.,-mv.z),1.,4.);alpha=sin(h*3.14159)*(.08+spec.w*.40)*mix(1.,2.2,light);}
`,fragmentShader:'varying float alpha,light;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(mix(.035,.98,light)),alpha*(1.-smoothstep(.12,.5,r)));}'}));pyDust.frustumCulled=false;pyGroup.add(pyDust);
// Thin celestial bodies above the ink, in world space, not UI.
const orbitGroup=new T.Group();pyGroup.add(orbitGroup);
for(let i=0;i<3;i++){const r=.14-i*.023,ob=new T.Mesh(new T.SphereGeometry(r,32,20),new T.ShaderMaterial({vertexShader:'varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n;void main(){float c=.045+.78*pow(max(0.,dot(normalize(n),normalize(vec3(-.8,.35,.4)))),.9);gl_FragColor=vec4(vec3(c),1.);}'}));ob.position.set(-.38+i*.13,6.1+i*.64,-.04);orbitGroup.add(ob);}
const poolShader={name:'Ink mirror',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0}},vertexShader:'uniform mat4 textureMatrix;varying vec4 vProj;varying vec3 wp;void main(){vProj=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
uniform sampler2D tDiffuse;uniform float time;varying vec4 vProj;varying vec3 wp;
void main(){vec2 p=vProj.xy/vProj.w;vec2 q=wp.xz-vec2(28.,-3.2);float wave=sin(q.y*15.+q.x*2.-time*.68)*.55+sin(q.y*32.-q.x*5.+time*.92)*.28;vec2 offset=vec2(wave*.0075,sin(q.x*8.+q.y*4.+time*.8)*.003);
float reflected=texture2D(tDiffuse,clamp(p+offset,0.,1.)).r;float ghost=texture2D(tDiffuse,clamp(p+offset*1.75+vec2(.002,0.),0.,1.)).r;reflected=mix(reflected,ghost,.28);
float grit=fb(q*vec2(.8,4.5));float fade=1.-smoothstep(.75,1.,length(q/vec2(13.,13.)));
float base=.84+(grit-.5)*.17;float surface=metaNoise(q*vec2(14.,38.));float c=mix(base,mix(base,reflected,.67+.16*grit),fade);c+=wave*.022+(surface-.5)*.055;gl_FragColor=vec4(vec3(c),1.);}
`};
const mirror=new Reflector(new T.PlaneGeometry(26,26),{textureWidth:640,textureHeight:640,clipBias:.002,multisample:0,shader:poolShader});mirror.rotation.x=-Math.PI/2;mirror.position.set(pyramidX,.008,pyramidZ);mirror.material.uniforms.time=clock;scene.add(mirror);mirror.visible=false;
let mirrorFrames=0;const originalReflect=mirror.onBeforeRender;mirror.onBeforeRender=function(...args){mirrorFrames++;return originalReflect.apply(this,args);};


// A06: The Black Sun — original 3D obsidian body and world-space construction marks.
const sphereX=48,sphereZ=-4.2,sphereGroup=new T.Group();sphereGroup.position.set(sphereX,0,sphereZ);scene.add(sphereGroup);
const sphereCore=new T.Group();sphereGroup.add(sphereCore);
const sphereMat=new T.ShaderMaterial({uniforms:{time:clock},vertexShader:common+`
uniform float time;varying vec3 p,n;
void main(){p=position;n=normal;float d=.008*sin(p.x*19.+p.z*13.+time*.54)*sin(p.y*21.-time*.72);vec3 v=position+normal*d;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}
`,fragmentShader:common+`
varying vec3 p,n;uniform float time;
void main(){vec3 N=normalize(n);float tone=fb(p.xy*7.+vec2(fb(p.xz*5.),fb(p.yz*9.)));float grain=metaNoise(p.xz*145.+p.y*62.);float light=pow(max(0.,dot(N,normalize(vec3(-.7,.6,.4)))),1.7);float veins=pow(max(0.,1.-abs(tone-.51)*12.),3.);float c=.012+light*.043+tone*tone*.067+grain*.018+veins*.018;gl_FragColor=vec4(vec3(c),1.);}
`});
const blackSphere=new T.Mesh(new T.SphereGeometry(.49,72,48),sphereMat);blackSphere.name='Black Sun — obsidian';sphereCore.add(blackSphere);
// Marks are spatial line segments in a plane through the sphere, rotating with the viewing azimuth.
const signs=new T.Group();sphereGroup.add(signs);const lines=[],lineAlpha=[];
function mark(x,y,u,v,opacity=.3){lines.push(x,y,0,u,v,0);lineAlpha.push(opacity,opacity);}
function arc(cx,cy,r,a,b,opacity){const n=Math.ceil(Math.abs(b-a)*r*45);for(let j=0;j<n;j++){let k=a+(b-a)*j/n,h=a+(b-a)*(j+1)/n;mark(cx+r*Math.cos(k),cy+r*Math.sin(k),cx+r*Math.cos(h),cy+r*Math.sin(h),opacity);}}
arc(0,0,1.28,.07,3.07,.22);arc(0,0,1.28,3.30,5.94,.12);
mark(-2.12,0,-.54,0,.36);mark(.54,0,2.12,0,.36);mark(0,.55,0,2.42,.38);mark(0,-.55,0,-1.35,.18);
for(let i=0;i<8;i++){let y=.74+i*.18,w=i%3===0?.13:.055;mark(-w,y,w,y,.30);}
arc(0,1.70,.10,0,Math.PI*2,.40);arc(0,1.70,.057,.3,5.5,.27);
mark(-.12,1.14,0,1.25,.32);mark(0,1.25,.12,1.14,.32);mark(-.09,1.04,.09,1.04,.26);
for(let i=0;i<5;i++){let a=.35+i*.53,r=1.28;mark(Math.cos(a)*(r-.025),Math.sin(a)*(r-.025),Math.cos(a)*(r+.055),Math.sin(a)*(r+.055),.32);}
const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(lines,3));sg.setAttribute('opacity',new T.Float32BufferAttribute(lineAlpha,1));
const marks=new T.LineSegments(sg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:'attribute float opacity;varying float a;void main(){a=opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(.045),a);}' }));signs.add(marks);
// Raymarched broken column of ink, with independently evolving ground and floating densities.
const sphereVolume=new T.Mesh(new T.BoxGeometry(4.8,4.4,3.8),new T.ShaderMaterial({side:T.FrontSide,transparent:true,depthWrite:false,uniforms:{time:clock,center:{value:new T.Vector3(sphereX,2.15,sphereZ)},ballY:{value:2.65}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:common+`
varying vec3 w;uniform float time,ballY;uniform vec3 center;
float sn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 h=i.xy+vec2(17.,43.)*i.z;
float a=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);h+=vec2(17.,43.);float b=mix(mix(metaHash(h),metaHash(h+vec2(1,0)),f.x),mix(metaHash(h+vec2(0,1)),metaHash(h+vec2(1,1)),f.x),f.y);return mix(a,b,f.z);}
float den(vec3 p){float h=p.y+2.15,t=time*.44;vec3 d=p-vec3(0.,ballY-2.15,0.);float radial=length(d);
float low=exp(-dot(p.xz+vec2(.08*sin(h*6.+t),0.),p.xz+vec2(.08*sin(h*6.+t),0.))/(.08+.12*h))*exp(-pow((h-.48)/.55,2.));
float filament=exp(-pow((p.x+.27*sin(h*5.+t)+.12*h)/(.13+.10*h),2.)-pow((p.z-.12*cos(h*5.+t))/.26,2.))*smoothstep(.12,.48,h)*(1.-smoothstep(2.05,2.48,h))*.48;
float halo=exp(-pow((radial-.62)/.32,2.))*.36*(.5+.5*sin(d.x*5.+d.y*3.-t));
float broken=exp(-dot(d-vec3(-.95,.12,0.),d-vec3(-.95,.12,0.))*2.2)*.37;
float noise=sn(p*4.+vec3(t*.20,-t*.6,0.))*.58+sn(p*10.+vec3(-t*.2,-t,0.))*.29+sn(p*23.+vec3(0.,-t*1.6,t*.1))*.13;
return max(0.,(low*1.7+filament+halo+broken)*(noise-.29)*3.4-.035);}
void main(){vec3 ro=cameraPosition-center,rd=normalize(w-cameraPosition),extent=vec3(2.4,2.2,1.9);
vec3 safe=mix(vec3(-1.),vec3(1.),step(vec3(0.),rd))*max(abs(rd),vec3(.00001));vec3 a=(-extent-ro)/safe,b=(extent-ro)/safe,mn=min(a,b),mx=max(a,b);
float lo=max(0.,max(mn.x,max(mn.y,mn.z))),hi=min(mx.x,min(mx.y,mx.z));if(hi<=lo)discard;
float ds=(hi-lo)/28.,op=0.,j=.125+metaHash(floor(gl_FragCoord.xy))*.75;
for(int i=0;i<28;i++){vec3 p=ro+rd*(lo+(float(i)+j)*ds);float h=p.y+2.15;if(h<0.)continue;vec3 ball=vec3(0.,ballY-2.15,0.);if(length(p-ball)<.49)break;float x=1.-exp(-den(p)*ds*3.);op+=(1.-op)*x;if(op>.97)break;}
gl_FragColor=vec4(vec3(.018),op);}
`}));sphereVolume.position.set(0,2.15,0);sphereGroup.add(sphereVolume);
// Independent particles emerge from the earth, swirl, disperse and fade smoothly.
const sunCount=6000,sunP=new Float32Array(sunCount*3),sunS=new Float32Array(sunCount*4);
for(let i=0;i<sunCount;i++){sunP.set([tr(),tr(),tr()],i*3);sunS.set([tr()*6.283,tr(),tr(),tr()],i*4);}
const sunG=new T.BufferGeometry();sunG.setAttribute('position',new T.BufferAttribute(sunP,3));sunG.setAttribute('spec',new T.BufferAttribute(sunS,4));
const sunDust=new T.Points(sunG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,ballY:sphereVolume.material.uniforms.ballY},vertexShader:common+`
uniform float time,ballY;attribute vec4 spec;varying float alpha;
void main(){float u=fract(position.x+time*(.065+spec.y*.07)),a=spec.x+u*9.-time*.45;
float radius=(.12+u*.87)*(.42+spec.z*.9);vec3 p=vec3(cos(a)*radius-.45*u*u,u*ballY*.96,sin(a)*radius*.65);
if(position.z>.74){float k=fract(position.y+time*.07);p=vec3(cos(a)*(.56+k*.9)-k*.5,ballY+(spec.y-.5)*(.7+k*.7),sin(a)*(.56+k*.9));u=k;}
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((1.+spec.w*1.3)*7./max(1.,-mv.z),1.,3.);alpha=sin(u*3.14159)*(.08+.47*spec.w);}
`,fragmentShader:'varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.015),alpha*(1.-smoothstep(.1,.5,d)));}'}));sunDust.frustumCulled=false;sphereGroup.add(sunDust);
let sphereAngle=0,sphereY=2.65;function updateSun(t,a){sphereY=2.65+.075*Math.sin(t*.65);sphereCore.position.y=sphereY;sphereCore.rotation.y=t*.09;signs.position.y=sphereY;signs.rotation.y=a;sphereVolume.material.uniforms.ballY.value=sphereY;sphereAngle=a;}

const cocoon=(()=>{

// A07: fibrous cocoon. Two irregular dark nuclei, surrounded by independent open 3D curves.
const cocoonX=66,cocoonZ=-5.2,cocoonGroup=new T.Group();cocoonGroup.position.set(cocoonX,0,cocoonZ);scene.add(cocoonGroup);
const cocoonBody=new T.Group();cocoonGroup.add(cocoonBody);
const cocoonCenter=2.38;let cocoonSeed=88271;function cr(){cocoonSeed=(Math.imul(cocoonSeed,1664525)+1013904223)>>>0;return cocoonSeed/4294967296;}
const cocoonMotion=common+`
vec3 cocoonCurve(float u,vec4 a,vec4 b,float time){
 float t=(u-.5)*3.14159265*.98,phi=a.x+(u-.5)*a.y+sin(u*6.283+a.z)*.44;
 float r=max(.035,cos(t)),phase=a.z;
 float breath=1.+.055*sin(time*.81+phase)+.04*sin(time*1.27+u*9.+phase);
 float contour=1.+.10*sin(u*14.+phase)+.045*sin(u*31.+a.x);
 float x=cos(phi)*r*b.x*breath*contour+.13*sin(t*2.2)-.17*sin(t);
 float y=sin(t)*b.y+.15*sin(u*7.+phase)*r;
 float z=sin(phi)*r*b.z*breath*contour;
 vec3 p=vec3(x,y,z);
 vec3 wind=flow(p+vec3(66.,2.38,-5.2),time);
 p+=wind*.12*sin(u*3.14159)+vec3(.05*sin(u*19.+phase+time*.85),.038*cos(u*15.+time*.64+phase),.055*sin(u*21.+phase-time*.67))*r;
 return p;
}
`;
const cCount=3200,cSeg=64,baseP=new Float32Array(cSeg*6),cu=new Float32Array(cSeg*2),ca=new Float32Array(cCount*4),cb=new Float32Array(cCount*4);
for(let j=0;j<cSeg;j++){cu[j*2]=j/cSeg;cu[j*2+1]=(j+1)/cSeg;}
for(let i=0;i<cCount;i++){let bundle=i%23,phase=cr()*6.283,angle=bundle/23*6.283+(cr()-.5)*.72,twist=(bundle%2?1:-1)*(2.2+cr()*6.5);
 let spread=.70+Math.pow(cr(),.8)*.52;ca.set([angle,twist,phase,.025+Math.pow(cr(),2)*.18],i*4);
 cb.set([(.80+cr()*.28)*spread,(1.57+cr()*.58)*spread,(.59+cr()*.26)*spread,cr()],i*4);}
const cGeo=new T.InstancedBufferGeometry();cGeo.setAttribute('position',new T.BufferAttribute(baseP,3));cGeo.setAttribute('along',new T.BufferAttribute(cu,1));cGeo.setAttribute('aSpec',new T.InstancedBufferAttribute(ca,4));cGeo.setAttribute('bSpec',new T.InstancedBufferAttribute(cb,4));cGeo.instanceCount=cCount;
const cFibers=new T.LineSegments(cGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:cocoonMotion+`
attribute float along;attribute vec4 aSpec,bSpec;uniform float time;varying float opacity;
void main(){vec3 p=cocoonCurve(along,aSpec,bSpec,time);
 float edge=sin(along*3.14159);opacity=aSpec.w*pow(edge,.35)*(.68+.32*sin(along*15.+aSpec.z+time*.7));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
`,fragmentShader:'varying float opacity;void main(){gl_FragColor=vec4(vec3(.025),opacity);}'}));cFibers.frustumCulled=false;cocoonBody.add(cFibers);
// Dense matted strands in the upper and lower lobes: distinct local curved trajectories.
const tN=1100,tSeg=40,tPos=new Float32Array(tSeg*6),tu=new Float32Array(tSeg*2),ta2=new Float32Array(tN*4),tb2=new Float32Array(tN*4);
for(let j=0;j<tSeg;j++){tu[j*2]=j/tSeg;tu[j*2+1]=(j+1)/tSeg;}
for(let i=0;i<tN;i++){ta2.set([cr()*6.283,2.+cr()*5.,cr()*6.283,.035+cr()*.20],i*4);tb2.set([.48+cr()*.30,.38+cr()*.29,.43+cr()*.25,i%3===0?-1:1],i*4);}
const tGeo=new T.InstancedBufferGeometry();tGeo.setAttribute('position',new T.BufferAttribute(tPos,3));tGeo.setAttribute('along',new T.BufferAttribute(tu,1));tGeo.setAttribute('aSpec',new T.InstancedBufferAttribute(ta2,4));tGeo.setAttribute('bSpec',new T.InstancedBufferAttribute(tb2,4));tGeo.instanceCount=tN;
const tangled=new T.LineSegments(tGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:cocoonMotion+`
attribute float along;attribute vec4 aSpec,bSpec;uniform float time;varying float opacity;
void main(){vec3 p=cocoonCurve(along,aSpec,bSpec,time);p.y+=bSpec.w*(.88+.035*sin(time*.81));p.x+=bSpec.w*.08;opacity=aSpec.w*sin(along*3.14159);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
`,fragmentShader:'varying float opacity;void main(){gl_FragColor=vec4(vec3(.012),opacity);}'}));tangled.frustumCulled=false;cocoonBody.add(tangled);
// Irregular nuclei, not smooth spheres: shaped, eroded meshes, dark woven material.
const nuclei=[];
for(let j=0;j<2;j++){
 const g=new T.IcosahedronGeometry(1,14),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+(j===0?.065:.13)*Math.sin(x*9+y*13)*Math.cos(z*11-y*7)+(j===0?.025:.045)*Math.sin(x*25+z*18+y*9);p.setXYZ(i,x*f*(j===0?.51:.57),y*f*(j===0?.58:.61),z*f*.45);}
 // Preserve smooth radial vertex normals; the small erosion remains in the silhouette.
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{time:clock},vertexShader:common+`
varying vec3 p,n;uniform float time;void main(){p=position;n=normal;vec3 v=p+normal*.018*sin(p.y*17.+p.x*8.+time*.77)*sin(p.z*11.-time*.53);gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}
`,fragmentShader:common+`
varying vec3 p,n;void main(){float b=fb(p.xy*21.+vec2(p.z*5.,0.));float detail=metaNoise(p.xz*115.+p.y*43.);float l=max(0.,dot(normalize(n),normalize(vec3(-.5,.8,.3))));float v=.008+.025*l+.095*pow(b,3.)+.028*detail;gl_FragColor=vec4(vec3(v),1.);}
`}));m.position.set(j===0?.10:-.08,j===0?.92:-.85,0);cocoonBody.add(m);nuclei.push(m);
}
// Thin pale rings in the open central void, world-space rather than screen decoration.
const ringG=new T.Group();cocoonBody.add(ringG);
for(let k=0;k<4;k++){let pts=[],r=.18+k*.014;for(let j=0;j<=160;j++){let a=j/160*6.2831853;pts.push(new T.Vector3(r*Math.cos(a)*(1+.035*Math.sin(a*4+k)),r*Math.sin(a)*(1+.045*Math.cos(a*3+k)),.63));}const g=new T.BufferGeometry().setFromPoints(pts);ringG.add(new T.Line(g,new T.LineBasicMaterial({color:0xdbdbd5,transparent:true,opacity:.7-k*.11,depthWrite:false})));}
// Subtle analytic haze crossing the two nuclei; real 3D density sampled along camera rays.
const cHaze=new T.Mesh(new T.BoxGeometry(3.8,4.8,3.5),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{time:clock,center:{value:new T.Vector3(cocoonX,cocoonCenter,cocoonZ)}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:common+`
varying vec3 w;uniform float time;uniform vec3 center;
void main(){vec3 ro=cameraPosition-center,rd=normalize(w-cameraPosition),ext=vec3(1.9,2.4,1.75);vec3 safe=mix(vec3(-1.),vec3(1.),step(vec3(0.),rd))*max(abs(rd),vec3(.00001));vec3 a=(-ext-ro)/safe,b=(ext-ro)/safe,mn=min(a,b),mx=max(a,b);float lo=max(0.,max(mn.x,max(mn.y,mn.z))),hi=min(mx.x,min(mx.y,mx.z));if(hi<=lo)discard;float ds=(hi-lo)/22.,op=0.;vec3 col=vec3(0.);for(int i=0;i<22;i++){vec3 p=ro+rd*(lo+(float(i)+.5)*ds);float n=fb(p.xy*4.+vec2(p.z*1.3-time*.19,time*.13));float den=exp(-pow((p.y+.08+.07*sin(p.x*5.+time*.7))/.22,2.))*exp(-dot(p.xz,p.xz)*.72)*(.35+.9*n);float aa=1.-exp(-den*ds*.95);col+=(1.-op)*aa*vec3(.62+.24*n);op+=(1.-op)*aa;}gl_FragColor=vec4(col/max(op,.0001),op*.8);}
`}));cHaze.position.y=cocoonCenter;cocoonGroup.add(cHaze);
function updateCocoon(t,a){cocoonBody.position.y=cocoonCenter;cocoonBody.rotation.z=.06*Math.sin(t*.53);cocoonBody.rotation.y=.18*Math.sin(t*.32);ringG.rotation.y=a-cocoonBody.rotation.y;for(let j=0;j<nuclei.length;j++){nuclei[j].rotation.y=(j?-.09:.07)*t;nuclei[j].position.y=(j?-.85:.92)+.035*Math.sin(t*.81+j*2.2);}}

return {group:cocoonGroup,update:updateCocoon,fibers:cFibers,tangled,nuclei,ringG,cCount,tN,cSeg,tSeg,x:cocoonX,z:cocoonZ};})();


// The Watcher — continuous three-dimensional eye surface with an iris embedded in its material.
const watcher=(()=>{
 const x=86,z=-6.2,group=new T.Group();group.position.set(x,0,z);scene.add(group);
 const eye=new T.Group();eye.position.y=2.72;group.add(eye);
 const blink={value:1},gaze={value:new T.Vector2(.13,0)};
 const position=[],uv=[],indices=[],nx=112,ny=48;
 function point(u,v){const h=Math.pow(Math.max(0,1-u*u),.68);return new T.Vector3(u*1.67,(v*(v>0?.78:.66)+.045*u)*h,.20+.48*h*(1-v*v));}
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let u=i/nx*2-1,v=j/ny*2-1;position.push(...point(u,v).toArray());uv.push(u,v);}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let a=j*(nx+1)+i;indices.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const vert='uniform float blink;varying vec3 p;varying vec2 v;void main(){p=position;v=uv;vec3 q=position;q.y*=blink;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}';
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:clock,blink,gaze},vertexShader:vert,fragmentShader:common+`
 uniform float time;uniform vec2 gaze;varying vec3 p;varying vec2 v;
 void main(){vec2 q=(p.xy-gaze);float r=length(q),a=atan(q.y,q.x);
 float edge=pow(abs(v.y),3.);float corner=pow(abs(v.x),5.);
 float grain=fb(p.xy*24.);float tone=.92-edge*.29-corner*.22+(grain-.5)*.12;
 float ir=1.-smoothstep(.61,.66,r);float pupil=1.-smoothstep(.36,.41,r);
 float ray=fb(vec2(a*25.,r*12.))+ .20*sin(a*115.+r*17.+sin(a*17.)*2.);
 float rim=exp(-pow((r-.61)/.065,2.));float inner=exp(-pow((r-.37)/.07,2.));
 float iris=.055+clamp(ray,0.,1.)*.27+inner*.07-rim*.13;
 tone=mix(tone,iris,ir);tone=mix(tone,.012+grain*.018,pupil);
 float glint=exp(-dot(q-vec2(-.21,.25),q-vec2(-.21,.25))*180.);float glint2=exp(-dot(q-vec2(-.11,.19),q-vec2(-.11,.19))*480.);
 tone=mix(tone,.96,clamp((glint*.91+glint2*.48)*ir,0.,1.));
 gl_FragColor=vec4(vec3(tone),1.);}
 `});
 const eyeball=new T.Mesh(g,mat);eyeball.name='Watcher anatomical aperture';eye.add(eyeball);
 // Separate tapered upper and lower eyelid folds, following the same blinking surface.
 for(const sign of [-1,1]){
  const vp=[],ix=[];const cols=112,rows=12;
  for(let i=0;i<=cols;i++){let u=i/cols*2-1,h=Math.pow(Math.max(0,1-u*u),.68);
   for(let j=0;j<=rows;j++){let w=j/rows,angle=w*Math.PI;
    vp.push(u*1.67,(sign*((sign>0?.78:.66)*h+(.065+.018*Math.sin(u*11.))*h*Math.sin(angle))+.045*u*h),.20+.055*h*Math.cos(angle)+.08*h*w);
   }}
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){let a=i*(rows+1)+j;ix.push(a,a+rows+1,a+1,a+1,a+rows+1,a+rows+2);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vp,3));geo.setIndex(ix);
  const lid=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{blink},vertexShader:'uniform float blink;varying vec3 p;void main(){p=position;vec3 q=p;q.y*=blink;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',fragmentShader:common+'varying vec3 p;void main(){float n=fb(p.xy*19.);float c=.06+.24*n+.055*sin(p.x*5.);gl_FragColor=vec4(vec3(c),1.);}'}));eye.add(lid);
 }
 // Rooted crooked branch network and fine tendrils along the eye's outer edge.
 let seed=19851;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const v=[],idx=[],norm=[],roots=[],V=(a,b,c)=>new T.Vector3(a,b,c);let branches=0;
 function branch(points,r0,r1,depth){branches++;const curve=new T.CatmullRomCurve3(points),n=depth===0?28:depth===1?14:8,sides=depth===0?12:depth===1?8:5,fr=curve.computeFrenetFrames(n,false),base=v.length/3;
 for(let i=0;i<=n;i++){const t=i/n,p=curve.getPointAt(t),r=r1+(r0-r1)*Math.pow(1-t,1.05);for(let k=0;k<sides;k++){let a=k/sides*6.2831853,N=fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));v.push(...p.clone().addScaledVector(N,r*(1+.13*Math.sin(a*5+t*9))).toArray());norm.push(...N.toArray());}}
 for(let i=0;i<n;i++)for(let k=0;k<sides;k++){let a=base+i*sides+k,b=base+i*sides+(k+1)%sides;idx.push(a,b,a+sides,b,b+sides,a+sides);}
 if(depth<3){let count=depth===0?10:depth===1?4:2;for(let i=0;i<count;i++){let u=.23+.71*(i+.3+rnd()*.5)/count,p=curve.getPointAt(u),side=rnd()<.65?1:-1,l=(depth===0?.55:depth===1?.25:.14)+rnd()*(depth===0?1.1:.45);let d=V(side*(.25+rnd()*.65),.35+rnd()*.9,(rnd()-.5)*.6).normalize();let q=p.clone().addScaledVector(d,l*.45),r=q.clone().addScaledVector(d,l*.55).add(V((rnd()-.5)*.32,(rnd()-.5)*.2,(rnd()-.5)*.24));branch([p,q,r],r0*(depth===0?.34:.42),.0015,depth+1);}}
 if(depth<2)roots.push(curve.getPointAt(.75));
 }
 branch([V(.23,-.48,.1),V(.09,.8,.10),V(.24,1.42,.12),V(.70,2.05,.08),V(1.35,2.72,-.10),V(1.24,3.45,-.05),V(.91,4.4,.03),V(.58,5.05,.11)],.067,.005,0);
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(v,3));bg.setAttribute('normal',new T.Float32BufferAttribute(norm,3));bg.setIndex(idx);
 const bend=common+'vec3 bendWatch(vec3 p,float t){float w=pow(clamp(p.y/5.,0.,1.),1.7);return p+flow(p+vec3(86.,0.,-6.2),t)*w*.11+vec3(.035*sin(p.y*5.+t),0.,.043*cos(p.x*4.+t*.7))*w;}';
 const bark=new T.Mesh(bg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:clock},vertexShader:bend+'uniform float time;varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(bendWatch(p,time),1.);}',fragmentShader:common+'varying vec3 p,n;void main(){float c=.018+.08*fb(p.xy*28.)+.045*max(0.,dot(normalize(n),normalize(vec3(-.4,.8,.3))));gl_FragColor=vec4(vec3(c),1.);}'}));group.add(bark);
 const count=1900,seg=24,base=[],a=[],spec=[];
 for(let i=0;i<count;i++){const root=roots[i%roots.length],phase=rnd()*6.283,len=.16+Math.pow(rnd(),1.9)*1.65,side=rnd()<.68?-1:1,opacity=.022+rnd()*.10;
 for(let j=0;j<seg;j++)for(let k=0;k<2;k++){base.push(...root.toArray());a.push((j+k)/seg);spec.push(phase,len,side,opacity);}}
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(base,3));fg.setAttribute('along',new T.Float32BufferAttribute(a,1));fg.setAttribute('spec',new T.Float32BufferAttribute(spec,4));
 const fibers=new T.LineSegments(fg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:bend+`
 attribute float along;attribute vec4 spec;uniform float time;varying float alpha;
 void main(){float u=along,ph=spec.x;vec3 p=bendWatch(position,time);p+=vec3(spec.z*spec.y*u+sin(u*7.+ph+time*.56)*u*.24,spec.y*u*.52+sin(u*8.+ph)*u*.19,cos(u*7.+ph-time*.43)*u*.36);alpha=spec.w*sin(u*3.14159)*(.8+.2*sin(time*.9+ph));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
 `,fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(vec3(.018),alpha);}'}));fibers.frustumCulled=false;group.add(fibers);
 // Descending ink grains, independently timed, emitted from the lower lid.
 const n=2700,p=[],s=[];for(let i=0;i<n;i++){p.push(rnd(),rnd(),rnd());s.push(rnd()*6.283,rnd(),rnd(),rnd());}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(p,3));pg.setAttribute('spec',new T.Float32BufferAttribute(s,4));
 const drops=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:common+`
 attribute vec4 spec;uniform float time;varying float alpha;
 void main(){float u=fract(position.x+time*(.085+spec.y*.07));float a=spec.x+u*8.;float radius=.08+u*.46;
 vec3 p=vec3(.22+.22*sin(u*6.+time*.4)+cos(a)*radius*(.3+spec.z),2.45-u*2.35,sin(a)*radius*.65+.12);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((1.+spec.w*6.)*6./max(1.,-mv.z),1.,7.);alpha=sin(u*3.14159)*(.08+spec.w*.34);}
 `,fragmentShader:'varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.02),alpha*(1.-smoothstep(.08,.5,d)));}'}));drops.frustumCulled=false;group.add(drops);
 function update(t,angle){let cycle=t%5.7,b=Math.exp(-Math.pow((cycle-3.8)/.105,2.));blink.value=1-.96*b;gaze.value.set(.13+.11*Math.sin(t*.58),.065*Math.sin(t*.39));group.rotation.y=angle*.72;}
 return {group,update,x,z,eyeball,blink,gaze,branches,fiberCount:count,drops};
})();

const glyphs=' .,:;-=+*#%@|/\\';const ac=document.createElement('canvas');ac.width=glyphs.length*24;ac.height=36;const ag=ac.getContext('2d');ag.fillStyle='#000';ag.fillRect(0,0,ac.width,36);ag.fillStyle='#fff';ag.font='28px monospace';ag.textAlign='center';ag.textBaseline='middle';Array.from(glyphs).forEach((c,i)=>ag.fillText(c,i*24+12,18));const atlas=new T.CanvasTexture(ac);atlas.minFilter=atlas.magFilter=T.LinearFilter;atlas.generateMipmaps=false;
const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
const uniforms={image:{value:target.texture},glyphAtlas:{value:atlas},count:{value:glyphs.length},size:{value:new T.Vector2(1,1)},cell:{value:new T.Vector2(3,4.4)},inkAmount:{value:1}};
const pm=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:common+String.raw`
varying vec2 v;uniform sampler2D image,glyphAtlas;uniform vec2 size,cell;uniform float count,inkAmount;
float sampleTone(vec2 p){return texture2D(image,clamp(p,0.,1.)).r;}
void main(){vec2 px=v*size,one=1./size;float tone=sampleTone(v);
float soft=.25*(sampleTone(v+vec2(one.x,0.))+sampleTone(v-vec2(one.x,0.))+sampleTone(v+vec2(0.,one.y))+sampleTone(v-vec2(0.,one.y)));
tone=mix(tone,soft,.28);
vec2 i=floor(px/cell),q=(i+.5)*cell/size,f=fract(px/cell);float c=sampleTone(q),localEdge=abs(sampleTone(q+vec2(cell.x/size.x,0.))-sampleTone(q-vec2(cell.x/size.x,0.)))+abs(sampleTone(q+vec2(0.,cell.y/size.y))-sampleTone(q-vec2(0.,cell.y/size.y)));
float h=metaHash(i+vec2(18.,91.));float density=clamp((1.-c)*.88+localEdge*.12+(h-.5)*.16,0.,.999);
float j=floor(density*11.);float glyph=texture2D(glyphAtlas,vec2((j+f.x)/count,f.y)).r;
float amp=(.06+.10*localEdge)*smoothstep(.04,.21,c)*(1.-smoothstep(.71,.89,c));
tone-=glyph*amp*inkAmount*(.65+.35*h);tone+=glyph*.065*inkAmount*(1.-smoothstep(.12,.42,c))*smoothstep(.015,.075,c);tone+= (metaHash(floor(px)+vec2(17.,71.))-.5)*.029;
vec2 a=(v-.5)*vec2(1.0,1.15);tone*=1.-.17*dot(a,a)*2.;
gl_FragColor=vec4(vec3(clamp(tone,0.,1.)),1.);
}`});post.add(new T.Mesh(new T.PlaneGeometry(2,2),pm));
let sim=({figure:0,tree:12,pyramid:27,sphere:42,cocoon:57,eye:73}[new URLSearchParams(location.search).get("shot")]||0),rev=-1,drag=null,offset=0,desired=0,frame=0;const q=new M.Quality({mobile:matchMedia('(pointer:coarse)').matches,minFPS:30,maxDPR:1.5});q.base=3;q.cell=3;
let lastWidth=0,lastHeight=0;function resize(){lastWidth=innerWidth;lastHeight=innerHeight;renderer.setPixelRatio(q.dpr());renderer.setSize(innerWidth,innerHeight,false);target.setSize(Math.max(1,Math.floor(innerWidth*q.dpr())),Math.max(1,Math.floor(innerHeight*q.dpr())));uniforms.size.value.set(target.width,target.height);uniforms.cell.value.set(q.cell*q.dpr(),q.cell*1.45*q.dpr());cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();rev=q.revision;}
resize();
cvs.addEventListener('pointerdown',e=>{drag=e.clientX;cvs.setPointerCapture(e.pointerId)});cvs.addEventListener('pointermove',e=>{if(drag!==null){desired=T.MathUtils.clamp(desired+(e.clientX-drag)*.003,-.6,.6);drag=e.clientX;}});for(const e of ['pointerup','pointercancel','lostpointercapture'])cvs.addEventListener(e,()=>drag=null);
cvs.addEventListener('dblclick',()=>{uniforms.inkAmount.value=1-uniforms.inkAmount.value});
const loop=new M.FrameLoop({quality:q,simulate(dt){sim+=dt;offset+=(desired-offset)*Math.min(1,dt*4);},render(){if(rev!==q.revision||lastWidth!==innerWidth||lastHeight!==innerHeight)resize();clock.value=sim;mournerRig.update(sim);const phase=sim%88;const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};let shot=0,next=0,k=0;
if(phase<7){shot=next=0;}else if(phase<11){shot=0;next=1;k=smooth((phase-7)/4);}else if(phase<20){shot=next=1;}else if(phase<25){shot=1;next=2;k=smooth((phase-20)/5);}else if(phase<35){shot=next=2;}else if(phase<40){shot=2;next=3;k=smooth((phase-35)/5);}else if(phase<50){shot=next=3;}else if(phase<55){shot=3;next=4;k=smooth((phase-50)/5);}else if(phase<65){shot=next=4;}else if(phase<70){shot=4;next=5;k=smooth((phase-65)/5);}else if(phase<81){shot=next=5;}else{shot=5;next=0;k=smooth((phase-81)/7);}
const a=.13+.16*Math.sin(sim*.15)+offset,portrait=innerWidth<innerHeight;
const views=[[-.16,0,1.24,portrait?5.75:4.65,1.18+.11*Math.sin(sim*.15)],[treeX-.44,treeZ,2.13,portrait?11.0:9.5,1.78],[pyramidX-.12,pyramidZ,portrait?2.77:2.83,portrait?15.3:13.9,1.18],[sphereX-.08,sphereZ,2.27,portrait?10.5:9.0,1.45],[cocoon.x-.10,cocoon.z,2.35,portrait?8.6:8.0,2.1],[watcher.x+.12,watcher.z,2.75,portrait?12.6:11.5,2.70]];
const va=views[shot],vb=views[next],mix=i=>T.MathUtils.lerp(va[i],vb[i],k),tx=mix(0),tz=mix(1),ty=mix(2),r=mix(3);
cam.position.set(tx+Math.sin(a)*r,mix(4),tz+Math.cos(a)*r);cam.lookAt(tx,ty,tz);
if(shot===0||next===0)cloth.update(sim);mirror.visible=shot===2||next===2;pyGroup.visible=mirror.visible;sphereGroup.visible=shot===3||next===3;updateSun(sim,a);cocoon.group.visible=shot===4||next===4;cocoon.update(sim,a);watcher.group.visible=shot===5||next===5;watcher.update(sim,a);
renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,ortho);frame++;}});loop.start();
window.livingInkArt={renderer,scene,hero,fibers,ribbons,asset,loop,quality:q,get frames(){return frame},get time(){return sim},fiberCount:N,tree,treeMist,branchCount:branchPaths.length,treeVertexCount:tv.length/3,treeTriangleCount:ti.length/3,pyramid,plume,pyDust,mirror,get mirrorFrames(){return mirrorFrames},blackSphere,sphereVolume,sunDust,signs,get sphereY(){return sphereY},cocoon,watcher,mournerRig,cloth};
