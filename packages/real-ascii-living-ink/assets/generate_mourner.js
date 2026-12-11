// Atlas-style procedural rebuild of the original Blender-authored Mourner.
// Identical profile parameters, vertex ordering, mesh parts and tessellation density.
function generateMourner(T,topology){
 const {sin,cos,PI,abs}=Math,parts=[];
 const cat=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
 function profile(p,u){let x=u*(p.length-1),i=Math.min(p.length-2,Math.floor(x)),t=x-i;return p[i].map((_,j)=>cat(p[Math.max(0,i-1)][j],p[i][j],p[i+1][j],p[Math.min(p.length-1,i+2)][j],t));}
 function mesh(name,v,faces,kind){
  const pos=new Float32Array(v.flat()),norm=new Float32Array(pos.length),idx=[];
  const part=topology[parts.length],exceptions=new Map(part.exceptions);
  for(let fi=0;fi<faces.length;fi++){
   const f=faces[fi],n=new T.Vector3();
   for(let i=0;i<f.length;i++){let a=f[i]*3,b=f[(i+1)%f.length]*3;n.x+=(pos[a+1]-pos[b+1])*(pos[a+2]+pos[b+2]);n.y+=(pos[a+2]-pos[b+2])*(pos[a]+pos[b]);n.z+=(pos[a]-pos[b])*(pos[a+1]+pos[b+1]);}
   n.normalize();
   for(let i=0;i<f.length;i++){let a=f[i]*3,b=f[(i+1)%f.length]*3,c=f[(i+f.length-1)%f.length]*3;let v1=new T.Vector3(pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]),v2=new T.Vector3(pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]);let w=v1.angleTo(v2);norm[a]+=w*n.x;norm[a+1]+=w*n.y;norm[a+2]+=w*n.z;}
   if(fi>=part.quads)continue;
   idx.push(...(exceptions.get(fi)||[f[0],f[1],f[2],f[0],f[2],f[3]]));
  }
  idx.push(...part.caps);
  for(let i=0;i<norm.length;i+=3){let l=Math.hypot(norm[i],norm[i+1],norm[i+2])||1;norm[i]/=l;norm[i+1]/=l;norm[i+2]/=l;}
  if(pos.length/3!==part.vertices||idx.length/3!==part.triangles)throw Error('Mourner topology mismatch '+name);
  parts.push({name,kind,positions:pos,normals:norm,indices:new Uint16Array(idx),vertices:pos.length/3,triangles:idx.length/3});
 }
 function loft(name,points,kind,levels,sides,fold){
  const v=[],f=[];
  for(let i=0;i<=levels;i++){let t=i/levels,[y,x,z,rx,rz]=profile(points,t);for(let j=0;j<sides;j++){let a=j/sides*2*PI,ripple=fold*(.25+.75*(1-t)**1.7)*(sin(11*a+y*3.1)+.44*sin(21*a-y*4.8)+.23*sin(37*a+y*6.2)),asym=1+.055*sin(a*3+y*1.4)+.024*cos(a*7-y*4),dy=(1-t)**9*.035*(1+sin(a*3+.8));v.push([x+cos(a)*(rx*asym+ripple),y+dy,z+sin(a)*(rz*asym+ripple*.66)]);}}
  for(let i=0;i<levels;i++)for(let j=0;j<sides;j++){let a=i*sides+j,b=i*sides+(j+1)%sides;f.push([a,a+sides,b+sides,b]);}
  f.push(Array.from({length:sides},(_,j)=>sides-1-j),Array.from({length:sides},(_,j)=>levels*sides+j));mesh(name,v,f,kind);
 }
 loft('Full-length torn woven robe',[[.025,-.16,.025,.77,.39],[.14,-.10,.01,.58,.32],[.42,-.05,0,.42,.26],[.78,-.01,0,.31,.19],[1.02,0,0,.255,.17],[1.25,.02,0,.213,.15],[1.47,.03,0,.27,.19],[1.65,.035,0,.317,.205],[1.75,.02,-.01,.218,.16],[1.82,.01,-.01,.12,.105]],0,100,112,.035);
 loft('Sculpted hood and covered head',[[1.64,.02,.008,.19,.15],[1.76,.025,.005,.155,.133],[1.89,.029,.01,.155,.154],[2.08,.025,.012,.161,.168],[2.23,.015,.018,.138,.145],[2.32,.005,.025,.070,.076],[2.365,.0,.026,.012,.015]],1,56,88,.009);
 loft('Draped folded cowl',[[1.60,.02,0,.29,.21],[1.66,.02,0,.302,.225],[1.73,.02,0,.24,.18],[1.80,.02,0,.15,.14]],0,30,88,.018);
 function tube(name,pts,radii,kind,sides,steps,fold=0){
  const v=[],f=[],vec=t=>new T.Vector3(...profile(pts,t).map(Math.fround));
  for(let j=0;j<=steps;j++){let t=j/steps,p=vec(t),a=vec(Math.max(0,t-.008)),b=vec(Math.min(1,t+.008)),axis=b.sub(a).normalize(),n=new T.Vector3().crossVectors(axis,new T.Vector3(0,0,1)).normalize(),q=new T.Vector3().crossVectors(axis,n);let k=t*(radii.length-1),i=Math.min(radii.length-2,Math.floor(k)),r=radii[i]*(1-(k-i))+radii[i+1]*(k-i);for(let i=0;i<sides;i++){let ang=2*PI*i/sides,rr=r+fold*(sin(ang*8+t*12)+.4*sin(ang*15-t*7));v.push(p.clone().addScaledVector(n,cos(ang)*rr).addScaledVector(q,sin(ang)*rr*.83).toArray());}}
  for(let j=0;j<steps;j++)for(let i=0;i<sides;i++){let a=j*sides+i,b=j*sides+(i+1)%sides;f.push([a,b,b+sides,a+sides]);}f.push(Array.from({length:sides},(_,i)=>sides-1-i),Array.from({length:sides},(_,i)=>steps*sides+i));mesh(name,v,f,kind);
 }
 for(const side of [-1,1]){
  let kind=side<0?2:3;
  tube(side<0?'Left sleeve':'Right sleeve',[[side*.225,1.62,0],[side*.31,1.53,.015],[side*.36,1.33,.025],[side*.39,1.14,.015],[side*.405,1.00,.01],[side*.42,.86,.015]],[.114,.109,.086,.070,.067,.052],kind,40,60,.010);
  tube('Covered hand',[[side*.42,.91,.012],[side*.425,.85,.009],[side*.425,.79,.004],[side*.412,.76,.0]],[.046,.050,.039,.012],kind,24,26);
  for(let k=0;k<4;k++){let x=side*(.401+k*.013),y=.815-.008*abs(k-1.5);tube('Hand finger',[[x,y,.01],[x+side*.008,y-.044,.018],[x-side*.004,y-.078+.008*abs(k-1.5),.013]],[.011,.009,.004],kind,10,14);}
 }
 for(let k=0;k<5;k++){let v=[],f=[],n=46,m=18,angle=-.6+k*.44;
  for(let j=0;j<=n;j++){let t=j/n;for(let i=0;i<=m;i++){let u=i/m-.5;v.push([.23*cos(angle)+u*(.12+.32*t)-(.20+.08*k)*t*t,1.40-(1.34+.035*sin(k))*t,.19*sin(angle)+.14*t+.045*sin(u*18+t*5)+.035*sin(t*9+k)]);}}
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){let a=j*(m+1)+i;f.push([a,a+1,a+m+2,a+m+1]);}mesh('Loose layered cloth panel '+k,v,f,0);
 }
 return {authoring:'Procedural reconstruction of original Blender model',parts};
}
