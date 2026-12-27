// True apertures and nested pressure-resistant window geometry; visual model, not engineering design.
const rng=seed=>()=>{seed|=0;seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export function ringGeometry(T,profile,seg=144,seed=10){
 const p=[],uv=[],ix=[],r=rng(seed),phase=r()*Math.PI*2,n=profile.length;
 for(let j=0;j<=seg;j++){let a=j/seg*Math.PI*2,wr=.003*Math.sin(a*29+phase)+.005*Math.sin(a*11+phase*.4);for(let i=0;i<n;i++){let [rad,z]=profile[i];p.push((rad+wr)*Math.cos(a),(rad+wr)*Math.sin(a),z+.0017*Math.sin(a*23+i*.3));uv.push(j/seg*3.7,i/n);}}
 for(let j=0;j<seg;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;ix.push(a,c,b,b,c,d);}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function mesh(T,g,mat,p,name){const o=new T.Mesh(g,mat);o.name=name;o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
export function apertureWall(T,group,width,height,r,mat){
 const s=new T.Shape();s.moveTo(-width/2,-height/2);s.lineTo(width/2,-height/2);s.lineTo(width/2,height/2);s.lineTo(-width/2,height/2);s.closePath();let hole=new T.Path();hole.absarc(0,0,r+.025,0,Math.PI*2,true);s.holes.push(hole);
 const g=new T.ExtrudeGeometry(s,{depth:.28,steps:1,bevelEnabled:false,curveSegments:96});const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.69,uv.getY(i)*.69);const o=mesh(T,g,mat,group,'actual structural circular aperture');return o;
}
function glassGeometry(T,r,segments=128,rings=12){
 const p=[0,0,.012],uv=[.5,.5],ix=[];
 for(let i=1;i<=rings;i++)for(let j=0;j<segments;j++){let a=j/segments*Math.PI*2,t=i/rings,rr=r*t;p.push(rr*Math.cos(a),rr*Math.sin(a),.012+.045*(1-t*t));uv.push(.5+.5*t*Math.cos(a),.5+.5*t*Math.sin(a))}
 for(let j=0;j<segments;j++)ix.push(0,1+j,1+(j+1)%segments);
 for(let i=1;i<rings;i++)for(let j=0;j<segments;j++){let a=1+(i-1)*segments+j,b=1+(i-1)*segments+(j+1)%segments;ix.push(a,a+segments,b,b,a+segments,b+segments)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function makeGlass(T,color=0x2b91a8){
 const uniforms={tint:{value:new T.Color(color)}};
 const m=new T.ShaderMaterial({name:'curved pressure glass, transmitted actual ocean',transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,vertexShader:`varying vec2 vUV;varying vec3 vWorld;varying vec3 nWorld;void main(){vUV=uv;vec4 q=modelMatrix*vec4(position,1.);vWorld=q.xyz;nWorld=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,fragmentShader:`uniform vec3 tint;varying vec2 vUV;varying vec3 vWorld;varying vec3 nWorld;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){vec2 q=(vUV-.5)*2.;float rr=length(q);float f=pow(1.-abs(dot(normalize(cameraPosition-vWorld),normalize(nWorld))),3.);float salt=smoothstep(.77,1.0,rr)*(0.32+0.68*h(floor(vUV*290.)));float scratch=pow(max(0.,sin(q.x*140.+q.y*32.+sin(q.y*8.)*1.3)),65.)*.07;float smudge=sin(q.x*20.+sin(q.y*9.))*sin(q.y*16.);float glint=exp(-pow((q.y-.55-q.x*.23)*3.7,2.))*.024;float a=.032+f*.095+salt*.19+scratch+.017*smudge;vec3 c=tint*.24+vec3(.16,.48,.58)*salt+vec3(.15,.22,.23)*glint;gl_FragColor=vec4(c,clamp(a,.015,.43));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
 return m;
}
export function viewport(T,parent,materials,opt={}){
 const {x=2.65,y=2.55,z=0,width=5.8,height=5.15,radius:r=2.15,seed=111}=opt,group=new T.Group();group.name='giant circular pressure viewport '+seed;group.position.set(x,y,z);group.rotation.y=-Math.PI/2;parent.add(group);
 let wall=apertureWall(T,group,width,height,r,materials.paint);wall.name='solid bulkhead with actual aperture '+seed;
 const shell=mesh(T,ringGeometry(T,[[r-.055,.07],[r+.27,.07],[r+.33,.24],[r+.28,.37],[r-.055,.37]],144,seed),materials.pipe,group,'stepped cast steel outer flange');
 const inner=mesh(T,ringGeometry(T,[[r-.105,.08],[r-.045,.065],[r-.045,.39],[r-.105,.39]],144,seed+1),materials.grille,group,'separate worn metal retaining bezel');
 const seal=mesh(T,ringGeometry(T,[[r-.125,.067],[r-.092,.067],[r-.092,.27],[r-.125,.27]],144,seed+2),materials.gasket,group,'recessed dark compression gasket');
 const brass=mesh(T,ringGeometry(T,[[r+.05,.383],[r+.075,.385],[r+.075,.404],[r+.05,.403]],144,seed+3),materials.brass,group,'oxidized alloy seal bead');
 let pane=mesh(T,glassGeometry(T,r-.102),materials.glass,group,'real curved pressure glass');pane.position.z=.075;pane.castShadow=false;pane.receiveShadow=false;pane.renderOrder=2;
 // True hardware: surrounding washer and hex bolt rings with deterministic wear colors.
 const boltGeo=new T.CylinderGeometry(.049,.057,.063,6,1);boltGeo.rotateX(Math.PI/2);
 const washerGeo=new T.CylinderGeometry(.078,.078,.017,14,1);washerGeo.rotateX(Math.PI/2);
 const count=48,bolts=new T.InstancedMesh(boltGeo,materials.pipe,count),washers=new T.InstancedMesh(washerGeo,materials.grille,count),dummy=new T.Object3D(),rand=rng(seed+8);
 for(let i=0;i<count;i++){let a=(i+.23)*Math.PI*2/count,rr=r+.186+(rand()-.5)*.012;dummy.position.set(rr*Math.cos(a),rr*Math.sin(a),.409);dummy.rotation.set(0,0,rand()*Math.PI);dummy.scale.setScalar(.89+rand()*.23);dummy.updateMatrix();bolts.setMatrixAt(i,dummy.matrix);bolts.setColorAt(i,new T.Color().setHSL(.055+rand()*.06,.22+rand()*.27,.32+rand()*.19));dummy.position.z=.373;dummy.scale.setScalar(1);dummy.updateMatrix();washers.setMatrixAt(i,dummy.matrix);}
 bolts.castShadow=washers.castShadow=true;bolts.receiveShadow=washers.receiveShadow=true;bolts.name='48 authentic hex bolt heads';washers.name='48 separate washers';group.add(bolts,washers);
 // Marine accretion concentrated near lower outer seal and on damp joints.
 const bGeo=new T.IcosahedronGeometry(1,1),n=92,acc=new T.InstancedMesh(bGeo,materials.mineral,n);
 for(let i=0;i<n;i++){let a=Math.PI+rand()*Math.PI,rr=r-.081+(rand()-.5)*.075;let q=.018+rand()*.035;dummy.position.set(rr*Math.cos(a),rr*Math.sin(a),.375+rand()*.052);dummy.scale.set(q*(.8+rand()*.5),q,q*(.55+rand()*.6));dummy.rotation.set(rand()*3,rand()*3,rand()*3);dummy.updateMatrix();acc.setMatrixAt(i,dummy.matrix);acc.setColorAt(i,new T.Color().setHSL(.15+rand()*.1,.16+.13*rand(),.55+.27*rand()));}
 acc.name='marine mineral encrustation rooted at lower seal';group.add(acc);acc.castShadow=true;acc.receiveShadow=true;
 group.userData.viewport={r,wall,glass:pane,parts:[shell,inner,seal,brass],bolts:count,washers:count,accretions:n};return group;
}
