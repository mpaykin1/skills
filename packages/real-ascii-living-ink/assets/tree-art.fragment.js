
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
