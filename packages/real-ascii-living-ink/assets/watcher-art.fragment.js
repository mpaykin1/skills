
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
