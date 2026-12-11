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
