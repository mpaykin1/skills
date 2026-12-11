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
