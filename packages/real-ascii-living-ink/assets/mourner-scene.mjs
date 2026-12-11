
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
const asset=JSON.parse(document.getElementById('mourner-data').textContent),hero=new T.Group();scene.add(hero);
function mat(kind){return new T.ShaderMaterial({uniforms:{time:clock,kind:{value:kind}},side:T.DoubleSide,vertexShader:common+' uniform float time,kind;varying vec3 vP,vN,vBase;void main(){vBase=position;vec3 p=deform(position,kind,time);vP=p;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:common+String.raw`
varying vec3 vP,vN,vBase;uniform float time,kind;
void main(){vec3 N=normalize(vN);float rim=pow(1.-abs(dot(N,normalize(cameraPosition-vP))),2.0);float top=max(0.,dot(N,normalize(vec3(-.4,.9,.3))));
float a=atan(vBase.z,vBase.x),fold=fb(vec2(a*11.+vBase.y*3.,vBase.y*15.)),grain=metaNoise(vBase.xy*220.);
float c=.013+top*.035+rim*.060+pow(fold,2.)*.10+grain*.015;
if(kind>.5&&kind<1.5)c*=.66;
gl_FragColor=vec4(vec3(c),1.);
}`});}
for(const p of asset.parts){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(p.positions)),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(bytes(p.normals)),3));g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(p.indices)),1));g.computeBoundingSphere();const m=new T.Mesh(g,mat(p.kind));m.name=p.name;hero.add(m);}
const sky=new T.Mesh(new T.SphereGeometry(100,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:clock},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
varying vec3 w;uniform float time;void main(){vec3 dir=normalize(w-cameraPosition);vec2 p=dir.xy*4.;float n=fb(p+vec2(time*.014,0.));float cloud=fb(p*2.7+vec2(3.,-time*.01));float horizon=exp(-abs(dir.y)*8.);float gray=.93+.045*n-.085*pow(cloud,1.7)-.035*max(dir.y,0.);gray=mix(gray,.88,horizon*.36);gl_FragColor=vec4(vec3(gray),1.);}`}));sky.renderOrder=-10;scene.add(sky);
const groundGeo=new T.PlaneGeometry(150,150,180,180);groundGeo.rotateX(-Math.PI/2);const gp=groundGeo.attributes.position;
for(let i=0;i<gp.count;i++){let x=gp.getX(i),z=gp.getZ(i),r=Math.hypot(x,z);gp.setY(i,(M.noise2(x*.3,z*.3,17)-.5)*.35*Math.min(1,r/5));}
groundGeo.computeVertexNormals();
const ground=new T.Mesh(groundGeo,new T.ShaderMaterial({uniforms:{time:clock},vertexShader:'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:common+String.raw`
varying vec3 w,n;uniform float time;void main(){vec2 p=w.xz;float r=length(p-cameraPosition.xz);float fog=1.-exp(-r*.045-r*r*.0008);
float broad=fb(p*.55),sand=fb(vec2(p.x*.9+p.y*.35,p.y*4.7)),grit=metaNoise(p*34.);float cracks=pow(max(0.,1.-abs(metaNoise(p*2.4)-.5)*19.),4.);
float v=.76+(broad-.5)*.26+(sand-.5)*.22+(grit-.5)*.09-cracks*.055;
float foot=exp(-dot(p*vec2(1.4,3.),p*vec2(1.4,3.)));float longShadow=exp(-pow((p.x+.45*p.y)*1.8,2.)-pow(p.y*.65,2.));v-=foot*.31+longShadow*.075;vec2 tp=p-vec2(12.,-1.8);v-=.33*exp(-dot(tp*vec2(2.,3.4),tp*vec2(2.,3.4)));
v=mix(v,.88,fog);gl_FragColor=vec4(vec3(v),1.);
}`}));scene.add(ground);
const fiberGLSL=common+String.raw`
vec3 strand(vec3 root,vec4 spec,float t,float tm){
 float phase=spec.x,len=spec.y,lift=spec.z,side=spec.w;
 float y=t*t;
 vec3 d=flow(root+vec3(-t*len,t*.4,0.),tm);
 vec3 p=deform(root,root.y>1.83?1.:0.,tm);
 float curve=sin(t*3.14159265);
 p.x+=side*len*t*(.78+.14*sin(phase+t*3.+tm*.39));
 p.y+=lift*curve+(.32*sin(phase+t*6.1+tm*.61)+.085*sin(t*15.+phase*3.-tm*1.3))*t+ .16*d.y*t;
 p.z+=.62*curve*sin(phase+t*2.9+tm*.29)+.19*sin(t*7.+phase*2.+tm*.9)*t+d.z*t;
 return p;
}
`;
const roots=[],specs=[];
const bundles=Array.from({length:19},(_,i)=>({head:i<7,y:i<7?1.88+rnd()*.36:.63+rnd()*1.08,angle:rnd()*6.283,phase:rnd()*6.283,len:1.0+rnd()*2.7,lift:(rnd()-.38)*1.1,side:i<15?-1:1}));
for(const g of bundles){const attr=hero.children[g.head?1:0].geometry.attributes.position;g.pool=[];for(let j=0;j<attr.count;j++){let x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j),angle=Math.atan2(z,x-.025),delta=Math.atan2(Math.sin(angle-g.angle),Math.cos(angle-g.angle));if(Math.abs(y-g.y)<(g.head?.09:.17)&&Math.abs(delta)<.7&&(!g.head||y>1.84))g.pool.push([x,y,z]);}if(!g.pool.length)throw Error('No fiber roots');}
for(let i=0;i<1650;i++){const g=bundles[i%bundles.length],root=g.pool[Math.floor(rnd()*g.pool.length)];roots.push(root);specs.push([g.phase+(rnd()-.5)*.8,g.len*(.66+.65*rnd()),g.lift+(rnd()-.5)*.5,g.side]);}
const N=roots.length,seg=22,points=N*seg*2,rp=new Float32Array(points*3),sp=new Float32Array(points*4),tt=new Float32Array(points),weight=new Float32Array(points);let v=0;
for(let i=0;i<N;i++){const op=.012+.15*Math.pow(rnd(),2.3);for(let j=0;j<seg;j++)for(let k=0;k<2;k++){rp.set(roots[i],v*3);sp.set(specs[i],v*4);tt[v]=(j+k)/seg;weight[v]=op;v++;}}
const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(rp,3));fg.setAttribute('spec',new T.BufferAttribute(sp,4));fg.setAttribute('along',new T.BufferAttribute(tt,1));fg.setAttribute('weight',new T.BufferAttribute(weight,1));
const fibers=new T.LineSegments(fg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:fiberGLSL+' attribute vec4 spec;attribute float along,weight;uniform float time;varying float alpha;void main(){vec3 p=strand(position,spec,along,time);alpha=weight*pow(1.-along,.55)*smoothstep(0.,.04,along);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float alpha;void main(){gl_FragColor=vec4(vec3(.018),alpha);}'}));fibers.frustumCulled=false;scene.add(fibers);
const rr=[],ss=[],uvs=[],widths=[],indices=[];for(let i=0;i<135;i++){let j=Math.floor(rnd()*N),root=roots[j],spec=specs[j],offset=rr.length/3;let width=.025+Math.pow(rnd(),1.5)*.24;for(let k=0;k<=30;k++)for(let m=0;m<2;m++){rr.push(...root);ss.push(...spec);uvs.push(k/30,m);widths.push(width);}for(let k=0;k<30;k++){let a=offset+k*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(rr,3));rg.setAttribute('spec',new T.Float32BufferAttribute(ss,4));rg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));rg.setAttribute('width',new T.Float32BufferAttribute(widths,1));rg.setIndex(indices);
const ribbons=new T.Mesh(rg,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:clock},vertexShader:fiberGLSL+'attribute vec4 spec;attribute float width;uniform float time;varying vec2 v;varying float phase;void main(){v=uv;phase=spec.x;vec3 p=strand(position,spec,uv.x,time);p.y+=(uv.y-.5)*width*sin(uv.x*3.14159)*(.75+.25*sin(spec.x+uv.x*8.+time));p.z+=(uv.y-.5)*width*cos(spec.x+uv.x*5.+time*.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 v;varying float phase;void main(){float edge=pow(max(0.,1.-abs(v.y*2.-1.)),.65);float a=edge*sin(v.x*3.14159)*pow(1.-v.x,.45)*(.24+.12*sin(phase+v.x*19.+v.y*6.));gl_FragColor=vec4(vec3(.025),a);}'}));ribbons.frustumCulled=false;scene.add(ribbons);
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
let sim=0,rev=-1,drag=null,offset=0,desired=0,frame=0;const q=new M.Quality({mobile:matchMedia('(pointer:coarse)').matches,minFPS:30,maxDPR:1.5});q.base=3;q.cell=3;
function resize(){renderer.setPixelRatio(q.dpr());renderer.setSize(innerWidth,innerHeight,false);target.setSize(Math.max(1,Math.floor(innerWidth*q.dpr())),Math.max(1,Math.floor(innerHeight*q.dpr())));uniforms.size.value.set(target.width,target.height);uniforms.cell.value.set(q.cell*q.dpr(),q.cell*1.45*q.dpr());cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();rev=q.revision;}
window.addEventListener('resize',resize);resize();
cvs.addEventListener('pointerdown',e=>{drag=e.clientX;cvs.setPointerCapture(e.pointerId)});cvs.addEventListener('pointermove',e=>{if(drag!==null){desired=T.MathUtils.clamp(desired+(e.clientX-drag)*.003,-.6,.6);drag=e.clientX;}});for(const e of ['pointerup','pointercancel','lostpointercapture'])cvs.addEventListener(e,()=>drag=null);
cvs.addEventListener('dblclick',()=>{uniforms.inkAmount.value=1-uniforms.inkAmount.value});
const loop=new M.FrameLoop({quality:q,simulate(dt){sim+=dt;offset+=(desired-offset)*Math.min(1,dt*4);},render(){if(rev!==q.revision)resize();clock.value=sim;const phase=sim%26;const smooth=(x)=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};const blend=phase<7?0:phase<11?smooth((phase-7)/4):phase<21?1:1-smooth((phase-21)/5);const a=.13+.16*Math.sin(sim*.15)+offset;const portrait=innerWidth<innerHeight;const r=T.MathUtils.lerp(portrait?4.82:4.65,portrait?11.0:9.5,blend);const tx=T.MathUtils.lerp(-.24,treeX-.44,blend),tz=treeZ*blend,ty=T.MathUtils.lerp(1.24,2.13,blend);cam.position.set(tx+Math.sin(a)*r,T.MathUtils.lerp(1.18+.11*Math.sin(sim*.15),1.78,blend),tz+Math.cos(a)*r);cam.lookAt(tx,ty,tz);renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,ortho);frame++;}});loop.start();
window.livingInkArt={renderer,scene,hero,fibers,ribbons,asset,loop,quality:q,get frames(){return frame},get time(){return sim},fiberCount:N,tree,treeMist,branchCount:branchPaths.length,treeVertexCount:tv.length/3,treeTriangleCount:ti.length/3};
