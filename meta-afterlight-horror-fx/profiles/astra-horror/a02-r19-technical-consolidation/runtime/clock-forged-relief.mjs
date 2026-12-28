// Locally authored refinements to #371 cast clock. Install after #400 seating, before final collision / Atlas.
const tau=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,x)=>a+(b-a)*x;
const hv=(x,y,n)=>{let u=Math.imul(x+71,3422719)^Math.imul(y-139,668265263)^Math.imul(n,1610612741);u=Math.imul(u^(u>>>15),2246822519);return ((u^(u>>>13))>>>0)/4294967296};
function no(x,y,s){let a=Math.floor(x),b=Math.floor(y),t=x-a,v=y-b;t=t*t*(3-2*t);v=v*v*(3-2*v);return mix(mix(hv(a,b,s),hv(a+1,b,s),t),mix(hv(a,b+1,s),hv(a+1,b+1,s),t),v)}
function enamel(T,src,crackLines,aperture){
 let mat=src.clone(),S=384,al=new Uint8Array(S*S*4),rm=new Uint8Array(S*S*4);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){let x=((i+.5)/S-.5)/.615,y=((j+.5)/S-.5)/.615,r=Math.hypot(x,y),a=Math.atan2(y,x),b=no(x*3.8,y*3.8,41),n=no(7*x+2*b,y*7,25),m=no(x*37,y*37,29),g=hv(i,j,37);
 let rim=clamp((r-.55)/.20),grit=clamp((.42-b)*3.9)*(.3+.7*m),crazing=Math.exp(-Math.abs(n+.14*m-.57)*94)*clamp((m-.35)*3.6),tarn=clamp((no(x*11+b*2,y*11,6)-.51)*4.1)*clamp((r-.30)*1.5);
 // Unequal firing, oxidized wash from the broken bezel, irregular mineral tide lines;
 // sources live on the porcelain face rather than altering scene exposure/reflections.
 let sponge=no(4*x-.6*b,6*y+1.2*n,73), deposit=clamp((sponge+.28*n-.62)*4), tide=Math.exp(-Math.abs(sponge+.10*Math.sin(8*x+2*y)+.14*b-.57)*58);
 let colour=[159,148,141],wear=36*(b-.5)+17*(m-.5)+10*(g-.5)-19*rim-27*grit-17*crazing-12*deposit-11*tide;let q=(j*S+i)*4;
 for(let k=0;k<3;k++){al[q+k]=Math.round(clamp((colour[k]+wear+tarn*[3,-3,-10][k])/255)*255);rm[q+k]=Math.round(255*clamp(.62+(m-.5)*.16+.19*grit-.20*rim*(.5+.5*Math.sin(a+1.0))))}al[q+3]=rm[q+3]=255;}
 // Project real source fractures to the fired porcelain instead of laying black tube meshes across the type.
 for(let [ln,line]of [...crackLines,aperture].entries())for(let j=1;j<line.length;j++){let [x,y]=line[j-1],[u,v]=line[j],dx=u-x,dy=v-y,L=dx*dx+dy*dy;if(L<1e-14)continue;let conv=value=>(.5+.615*value)*S-.5,minx=Math.max(0,Math.floor(conv(Math.min(x,u))-2)),maxx=Math.min(S-1,Math.ceil(conv(Math.max(x,u))+2)),miny=Math.max(0,Math.floor(conv(Math.min(y,v))-2)),maxy=Math.min(S-1,Math.ceil(conv(Math.max(y,v))+2));for(let yy=miny;yy<=maxy;yy++)for(let xx=minx;xx<=maxx;xx++){let X=((xx+.5)/S-.5)/.615,Y=((yy+.5)/S-.5)/.615,t=clamp(((X-x)*dx+(Y-y)*dy)/L),d=Math.hypot(X-x-t*dx,Y-y-t*dy)*S*.615,k=(yy*S+xx)*4,str=ln===crackLines.length?.85:.68;let shadow=1-str*Math.exp(-d*d*2.1);for(let z=0;z<3;z++){al[k+z]=Math.round(al[k+z]*shadow);rm[k+z]=Math.min(252,rm[k+z]+Math.round((1-shadow)*29))}}}
 const tex=(v,cs)=>{let t=new T.DataTexture(v,S,S);t.colorSpace=cs;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;return t};
 mat.name='station-clock-cool-crazed-porcelain';mat.map=tex(al,T.SRGBColorSpace);mat.roughnessMap=tex(rm,T.NoColorSpace);mat.color.setHex(0xd2cfcc);mat.normalScale.setScalar(.08);return mat;
}
// Exact planar boundary difference for two simple polygons. Preserve the original fractured
// enamel outline, so a piece of type cannot float above the missing portion of the dial.
function wound(P){let area=P.reduce((v,p,i)=>{let q=P[(i+1)%P.length];return v+p[0]*q[1]-p[1]*q[0]},0)*.5;return {p:area<0?[...P].reverse():P,area}}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],inside=(p,P)=>{let n=false;for(let i=0,j=P.length-1;i<P.length;j=i++){let a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])n=!n}return n};
function insetHole(P,margin){P=wound(P).p;return P.map((p,i)=>{let a=sub(p,P[(i+P.length-1)%P.length]),b=sub(P[(i+1)%P.length],p),A=Math.hypot(...a),B=Math.hypot(...b),u=[a[1]/A,-a[0]/A],v=[b[1]/B,-b[0]/B],d=Math.max(.25,1+u[0]*v[0]+u[1]*v[1]);return [p[0]+margin*(u[0]+v[0])/d,p[1]+margin*(u[1]+v[1])/d]})}
export function subjectMinusHole(A,B){A=wound(A).p;B=wound(B).p;let edges=[];const key=p=>p.map(v=>Math.round(v*1e8)).join(',');
 function clip(S,P,rev){for(let i=0;i<S.length;i++){let a=S[i],d=sub(S[(i+1)%S.length],a),ts=[0,1];for(let j=0;j<P.length;j++){let c=P[j],e=sub(P[(j+1)%P.length],c),det=cross(d,e);if(Math.abs(det)<1.e-13)continue;let v=sub(c,a),t=cross(v,e)/det,u=cross(v,d)/det;if(t>1e-9&&t<1-1e-9&&u>=-1e-9&&u<=1+1e-9)ts.push(t)}ts.sort((x,y)=>x-y);const at=t=>[a[0]+d[0]*t,a[1]+d[1]*t];for(let k=1;k<ts.length;k++){let l=ts[k-1],h=ts[k];if(h-l<1e-8)continue;if(inside(at((l+h)/2),P)===rev){let s=at(l),t=at(h);edges.push(rev?[t,s]:[s,t]);}}}}
 clip(A,B,false);clip(B,A,true);const loops=[];while(edges.length){let [a,b]=edges.pop(),k=key(a),p=[a];while(key(b)!==k){p.push(b);let i=edges.findIndex(([q])=>key(q)===key(b));if(i===-1)throw Error('unclosed fractured type');[,b]=edges.splice(i,1)[0];}if(p.length>=3)loops.push(p)}return loops;}
export function installForgedClock(T,root,crownAngle=.32,lugDelta=.135){
 const all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});const named={'layered front bezel and dial':'fallen station clock / bezel, dial and hands','independent broken glass retained in front rim':'fallen station clock / broken glazing'};const find=n=>{let o=root.getObjectByName(n)||root.getObjectByName(named[n]||n);if(!o)throw Error('missing original clock part '+n);return o};if(root.userData.forged)throw Error('already installed');
 const m={};for(const o of all){let n=o.material.name.replace('station-clock-','');if(!m[n])m[n]=o.material}const rec={baseMeshes:all.length,rimBreaks:[],chapterFillets:0,castReliefs:0,serifGlyphs:0,handPiercings:0,retainedGlass:0,sourceRemoved:[],newSolid:[],originalPlateZ:0.167};
 const clear=o=>{for(let c of [...o.children]){o.remove(c);c.traverse(x=>{if(x.isMesh)rec.sourceRemoved.push(x.name)})}};
 const shape=list=>{let s=new T.Shape();s.moveTo(...list[0]);for(let p of list.slice(1))s.lineTo(...p);s.closePath();return s};
 function plate(n,p,cont,d,mat,z,holes=[],bev=0){let s=shape(cont);for(let h of holes)s.holes.push(shape(h));let g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:1,steps:1});g.translate(0,0,-d*.5);let o=new T.Mesh(g,mat);o.name=n;o.castShadow=!mat.transparent;o.receiveShadow=true;o.position.z=z;p.add(o);rec.newSolid.push(n);return o}
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),poly=(r,n,rx,ry,cx,cy)=>Array.from({length:n},(_,i)=>[cx+rx*r*Math.cos(i*tau/n),cy+ry*r*Math.sin(i*tau/n)]);
 // Reuse intact donor positions/UVs/indices. Break real casting sectors and cap each
 // severed section outward normal towards its missing neighbor.
 function chip(mesh,K,voids){const src=mesh.geometry,pp=src.attributes.position,ix=src.index.array,xyz=[],uv=[],ind=[];for(let i=0;i<pp.count;i++){xyz.push(pp.getX(i),pp.getY(i),pp.getZ(i));uv.push(src.attributes.uv.getX(i),src.attributes.uv.getY(i))}
 let N=pp.count/K-1;if(N!==128)throw Error('unexpected donor rim profile '+N);const skip=j=>voids.some(([l,h])=>j>=l&&j<h);for(let j=0;j<N;j++)if(!skip(j))ind.push(...ix.slice(j*(K-1)*6,(j+1)*(K-1)*6));let caps=0;
 for(let [l,h] of voids)for(let [j,sg] of [[l,1],[h,-1]]){let base=xyz.length/3,ps=[];let a=j/N*tau,tan=V(-Math.sin(a)*sg,Math.cos(a)*sg,0);for(let k=0;k<K-1;k++){let q=V().fromBufferAttribute(pp,j*K+k);ps.push(new T.Vector2(Math.hypot(q.x,q.y),q.z));xyz.push(q.x,q.y,q.z);uv.push(ps[k].x,ps[k].y)}for(let tri of T.ShapeUtils.triangulateShape(ps,[])){let [i,u,v]=tri;const read=k=>V(...xyz.slice(3*(base+k),3*(base+k)+3));if(read(u).sub(read(i)).cross(read(v).sub(read(i))).dot(tan)<0)[u,v]=[v,u];ind.push(base+i,base+u,base+v);caps++}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();mesh.geometry=g;rec.rimBreaks.push({mesh:mesh.name,sectors:voids,capTriangles:caps});}
 chip(find('raised cast bead with uneven ridges'),8,[[17,20],[82,84],[111,115]]);chip(find('inner partly polished bezel edge'),8,[[85,87],[111,114]]);
 const zTest=['deep sculpted raised front casting','raised cast bead with uneven ridges','inner partly polished bezel edge'].map(n=>new T.Mesh(find(n).geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))),ray=new T.Raycaster();
 function top(r,a){ray.set(V(r*Math.cos(a),r*Math.sin(a),.45),V(0,0,-1));let hit=ray.intersectObjects(zTest,false)[0];return hit?.point.z??.208}
 function solid(pp,uv,ix){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const pos=g.attributes.position;let volume=0;for(let j=0;j<ix.length;j+=3){const a=V().fromBufferAttribute(pos,ix[j]),b=V().fromBufferAttribute(pos,ix[j+1]),c=V().fromBufferAttribute(pos,ix[j+2]);volume+=a.dot(b.cross(c))/6}if(volume<0){for(let j=0;j<ix.length;j+=3)[ix[j+1],ix[j+2]]=[ix[j+2],ix[j+1]]}g.setIndex(ix);g.computeVertexNormals();return g}
 // Local cast leaves follow the actual seating surface rather than floating at a fixed depth.
 function sprig(gr,a0,span,r0,sgn,strength,cut,id){
 let n=17,K=8,pp=[],uv=[],ix=[];for(let j=0;j<=n;j++){
  let t=j/n,bulk=Math.pow(Math.max(.004,Math.sin(Math.PI*t)),.68),cen=r0+sgn*(.0065*Math.sin(t*Math.PI*2-.6)+.003*Math.sin(t*3.3)),a=a0+span*t;
  let wd=(.002+.012*bulk)*strength*(1-.23*(cut&&j>n*.7)),height=(.003+.020*bulk)*strength;let profile=[[-1,-.004],[-1,.06],[-.73,.46],[-.17,1],[.30,.78],[.85,.38],[1,.08],[1,-.004]];
  let zz=profile.map(([p])=>top(cen+p*wd,a)),base=Math.min(...zz)-.0045;for(let [k,[p,h]] of profile.entries()){let ang=a,rr=cen+p*wd,z=h<0?base:zz[k]+height*h;pp.push(rr*Math.cos(ang),rr*Math.sin(ang),z);uv.push(t*.45,(p+1)/2+.18*id)}}
 for(let j=0;j<n;j++)for(let k=0;k<K;k++){let l=(k+1)%K,a=j*K+k,b=(j+1)*K+k,c=(j+1)*K+l,d=j*K+l;ix.push(a,b,c,a,c,d)}for(let j=1;j<K-1;j++){ix.push(0,j,j+1,n*K,n*K+j+1,n*K+j)}
 let g=solid(pp,uv,ix);const o=new T.Mesh(g,id%4===0?m.copper:m.bronze);o.name='seated cast acanthus flute '+id;o.castShadow=o.receiveShadow=true;gr.add(o);rec.newSolid.push(o.name);rec.castReliefs++;}
 // Old exposed ridges are abraded locally; keep the shadowed cavities in the donor casting.
 const bezel=find('layered front bezel and dial');let ringTargets=bezel.children.filter(o=>o.name==='cast acanthus leaf relief');ringTargets.forEach(o=>{o.traverse(x=>{if(x.isMesh)rec.sourceRemoved.push(x.name)});o.removeFromParent()});
 let sprigN=0;for(let [a,len,scale]of [[.22,.44,1.12],[.75,.34,.79],[1.30,.44,1.05],[1.83,.29,.99],[2.36,.42,1.08],[2.89,.29,1.16],[3.43,.41,.87],[4.0,.23,1.13],[4.48,.48,.79],[5.04,.23,1.06],[5.53,.48,1.1]]){
 sprig(bezel,a,len,.883,1,scale,false,sprigN++);sprig(bezel,a+.035,len*.76,.935,-1,scale*.49,true,sprigN++);}
 // The original crown's pin is a solid-sided factory cylinder. Replace its own geometry
 // by a cast and fluted hollow shoulder, bounded by the original bearing radius and planes.
 const crownMount=find('thick original style former mounting crown');
 // Rotate only the collar's original seat around the cast housing axis. Never touch the
 // selected world pose or the lower support. This puts the broken support to the left
 // like the reference, rather than lost behind XII. Tested against actual pier triangles.
 crownMount.position.applyAxisAngle(V(0,0,1),crownAngle);crownMount.rotation.z+=crownAngle;rec.crownSeatAzimuthDelta=crownAngle;
 // The original removable upper-left clamp shares this circumference. Adjust only that clamp
 // on its seat to avoid the newly positioned collar; the two ground-bearing feet do not move.
 const clampSeat=all.find(o=>o.name==='heavy cast mounting lug block'&&o.parent.position.x<0&&o.parent.position.y>0)?.parent;
 if(!clampSeat)throw Error('missing original upper-left clamp');
 clampSeat.position.applyAxisAngle(V(0,0,1),lugDelta);clampSeat.rotation.z+=lugDelta;rec.upperClampAzimuthDelta=lugDelta;
 const pin=find('crown former pin guide');{let pp=[],uv=[],ix=[],N=96,K=11,P=[[.03,-.0425],[.090,-.0425],[.104,-.038],[.102,-.030],[.097,-.02],[.092,.009],[.095,.022],[.098,.032],[.094,.0425],[.03,.0425],[.03,-.0425]];
 for(let j=0;j<=N;j++){let a=j*tau/N;for(let [r,y]of P){let reed=(r>.08?1:0)*.0061*(.5+.5*Math.cos(12*a+.18*Math.sin(3*a)))**3*clamp((.041-Math.abs(y))/.016);let R=r-reed;pp.push(R*Math.cos(a),y,R*Math.sin(a));uv.push(j/N,(y+.0425)/.085)}}
 for(let j=0;j<N;j++)for(let k=0;k<K-1;k++){let a=j*K+k,b=(j+1)*K+k;ix.push(a,b,b+1,a,b+1,a+1)}pin.geometry=solid(pp,uv,ix);rec.crown={reedCount:12,throughBoreDiameter:.06,originalGroup:pin.parent.name,originalHeight:.085};}
 const face=find('genuine cut aged enamel clockface'),dial=face.parent,lines=all.filter(o=>o.name==='fine true raised hairline enamel fracture'),lip=find('broken enamel jagged lip'),outline=lip.geometry.parameters.path.points.map(v=>[v.x,v.y]);outline.push(outline[0]);const porcelain=enamel(T,face.material,lines.map(o=>o.geometry.parameters.path.getPoints(22).map(v=>[v.x,v.y])),outline);face.material=porcelain;
 for(let o of [lip,...lines]){o.removeFromParent();rec.sourceRemoved.push(o.name)}

 let fg=face.geometry.clone(),pa=fg.attributes.position,uu=fg.attributes.uv;for(let i=0;i<pa.count;i++)uu.setXY(i,.5+pa.getX(i)*.615,.5+pa.getY(i)*.615);face.geometry=fg;
 for(let o of all.filter(o=>o.name==='separate chipped dial fragment'))o.material=porcelain;
 const backing=find('dark recessed backing seen through dial hole');backing.material=backing.material.clone();backing.material.name='station-clock-dark-movement-cavity';backing.material.color.setHex(0x3b4241);backing.material.metalness=.75;backing.material.roughness=1;
 const contours={
 I:[[-.49,-.5],[.47,-.5],[.47,-.472],[.21,-.442],[.19,.432],[.47,.464],[.47,.5],[-.49,.5],[-.49,.466],[-.22,.431],[-.22,-.44],[-.49,-.47]],
 V:[[-.52,.5],[.12,.5],[.12,.463],[-.035,.439],[.123,-.21],[.344,.443],[.205,.47],[.205,.5],[.53,.5],[.53,.465],[.46,.43],[.09,-.50],[-.075,-.50],[-.38,.437],[-.52,.468]],
 X:[[-.55,.5],[.085,.5],[.085,.465],[-.018,.44],[.112,.13],[.35,.437],[.20,.467],[.20,.5],[.54,.5],[.54,.466],[.45,.44],[.16,.04],[.40,-.437],[.55,-.468],[.55,-.5],[-.095,-.5],[-.095,-.467],[.016,-.438],[-.131,-.11],[-.34,-.437],[-.21,-.465],[-.21,-.50],[-.54,-.50],[-.54,-.465],[-.448,-.44],[-.182,-.026],[-.39,.433],[-.55,.466]]};
 // Separate solid glyph contours: traditional contrast and serifs, not crossed rectangular strokes.
 const roman=dial.children.filter(o=>o.name.startsWith('raised Roman '));if(roman.length!==12)throw Error('incomplete original Roman clock');
 for(let i=0;i<roman.length;i++){let g=roman[i],str=g.name.split(' ').at(-1);clear(g);let a=i*tau/12;g.position.set(.565*Math.sin(a),.565*Math.cos(a),.1684);let widths=[...str].map(c=>c==='I'?.043:.080),space=.007,total=widths.reduce((x,y)=>x+y,0)+(str.length-1)*space,x=-total*.5;for(let j=0;j<str.length;j++){let w=widths[j],h=.182+.011*Math.sin(i*2.8+j);let glyph=contours[str[j]].map(([u,v])=>[x+w*(.5+u),h*v]),hole=insetHole(outline.slice(0,-1),.0015).map(([u,v])=>{u-=g.position.x;v-=g.position.y;let c=Math.cos(g.rotation.z),s=Math.sin(g.rotation.z);return [c*u+s*v,-s*u+c*v]}),cut=subjectMinusHole(glyph,hole);for(let [id,region]of cut.entries()){if(wound(region).area<=0)throw Error('unexpected enclosed cut in typography');plate('serif '+str[j]+' at '+i+':'+j+(id?' remnant '+id:''),g,region,.0030,m.ink,.0000,[],.00030)}x+=w+space;rec.serifGlyphs++}}
 for(let [r,w]of [[.682,.0028],[.736,.0037]]){let pp=[],uv=[],ix=[],K=4,N=160;for(let i=0;i<N;i++){let a=i*tau/N;for(let [dr,z]of [[-w,.1662],[w,.1662],[w,.1681],[-w,.1681]]){pp.push((r+dr)*Math.cos(a),(r+dr)*Math.sin(a),z);uv.push(i/N,(dr/w+1)*.5)}}for(let i=0;i<N;i++)for(let k=0;k<K;k++){let a=i*K+k,b=(i+1)%N*K+k,c=(i+1)%N*K+(k+1)%K,d=i*K+(k+1)%K;ix.push(a,b,c,a,c,d)}let mesh=new T.Mesh(solid(pp,uv,ix),m.ink);mesh.name='incised enamel chapter fillet '+r;mesh.receiveShadow=true;dial.add(mesh);rec.newSolid.push(mesh.name);rec.chapterFillets++}
 const hour=find('ornate hour hand'),minute=find('long minute hand');clear(hour);clear(minute);
 const handMat=m.iron.clone();handMat.color.setHex(0x666d70);handMat.roughness=.72;handMat.name='station-clock-blued-hands';
 function newHand(gr,len,hour){let w=hour?.034:.019,l=len,c=hour?.58:.76;let cont=[[-.011,-.124],[-.027,-.096],[-.025,-.073],[-.012,-.040],[-.012,.056],[-w*.46,l*(c-.20)],[-w,l*c],[-w*.84,l*(c+.09)],[-w*.29,l*(c+.18)],[0,l],[w*.36,l*(c+.18)],[w*.89,l*(c+.09)],[w,l*c],[w*.42,l*(c-.20)],[.012,.056],[.012,-.040],[.024,-.073],[.026,-.096],[.009,-.124],[0,-.134]];let holes=[poly(1,10,.010,.016,0,-.088),poly(1,12,w*.36,l*.056,0,l*c)];plate(hour?'openwork hour spade':'openwork minute lance',gr,cont,hour?.009:.007,handMat,0,holes,.0005);rec.handPiercings+=holes.length}
 hour.rotation.z=1.02;minute.rotation.z=-.105;newHand(hour,.416,true);newHand(minute,.614,false);
 const glass=find('independent broken glass retained in front rim');clear(glass);
 const clearGlass=m['glass-retained'].clone(),milk=m['glass-clouded'].clone();clearGlass.opacity=.075;clearGlass.roughness=.135;milk.opacity=.135;milk.roughness=.28;
 for(let [j,[a,span,rIn,deep]]of [[.03,1.06,.49,.12],[1.18,.42,.66,.058],[1.92,.82,.57,.08],[3.02,.31,.65,.07],[3.43,.68,.57,.13],[4.52,.29,.67,.07],[5.25,.29,.63,.092],[5.69,.40,.61,.11]].entries()){let p=[],N=7;for(let i=0;i<=N;i++){let t=i/N,an=a+span*t,r=.797+.002*Math.sin(i+2*j);p.push([Math.cos(an)*r,Math.sin(an)*r])}for(let i=N;i>=0;i--){let t=i/N,an=a+span*t,r=mix(.738,rIn,Math.pow(Math.sin(Math.PI*t),.60))-(i===2||i===5?deep:0)+.015*hv(i,j,88);p.push([r*Math.cos(an),r*Math.sin(an)])}let o=plate('retained bevelled cracked lens '+j,glass,p,.0065,j===1||j===6?milk:clearGlass,.244,[],.00038);o.castShadow=false;rec.retainedGlass++}
 root.updateWorldMatrix(true,true);root.userData.forged=rec;return rec;
}
