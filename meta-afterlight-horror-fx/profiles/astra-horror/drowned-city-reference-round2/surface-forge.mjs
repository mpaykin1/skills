// Independent architectural adaptation of W10's recipe/closed-volume principle.
// Seed/semantic plane -> original indexed clipped plates. No imported mesh or shared scute silhouette.
export const rng=seed=>()=>{seed|=0;seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const mix=(a,b,t)=>a+(b-a)*t;
class Region {
 constructor(T,parent,mat,frame,name){this.T=T;this.mat=mat;this.parent=parent;this.frame=frame;this.name=name;this.pos=[];this.uv=[];this.colors=[];this.indices=[];this.parts=[];this.roles={}}
 vert(p,u,v,c){const i=this.pos.length/3;this.pos.push(...p);this.uv.push(u,v);this.colors.push(...c);return i}
 plate({x,y,w,h,z,depth,relief,wear,seed,role,color,bevel=.10}){
  const r=rng(seed),{origin,u,v,n}=this.frame,T=this.T,hw=w*.5,hh=h*.5,cut=()=>.055+r()*.25;
  const c=[cut(),cut(),cut(),cut(),cut(),cut(),cut(),cut()],b= Math.min(w,h)*bevel,margin=Math.min(w,h)*.012;
  const q=[[-hw+c[0]*w,-hh],[hw-c[1]*w,-hh],[hw,-hh+c[2]*h],[hw,hh-c[3]*h],[hw-c[4]*w,hh],[-hw+c[5]*w,hh],[-hw,hh-c[6]*h],[-hw,-hh+c[7]*h]];
  for(let i=0;i<q.length;i++){q[i][0]=Math.max(-hw+margin,Math.min(hw-margin,q[i][0]+(r()-.5)*w*.02));q[i][1]=Math.max(-hh+margin,Math.min(hh-margin,q[i][1]+(r()-.5)*h*.02))}
  const start=this.pos.length/3,first=this.indices.length/3,shade=.75+r()*.30;const Tcolor=color.map(c=>c*shade);
  const P=(a,b,d)=>origin.clone().addScaledVector(u,x+a).addScaledVector(v,y+b).addScaledVector(n,z+d).toArray();
  for(let ring=0;ring<3;ring++)for(let i=0;i<8;i++){
    const [a,b0]=q[i],d=ring===0?-depth:ring===1?0:relief+(r()-.5)*wear*.39,scale=ring===2?1-bevel:1;const k=ring===0?.58:ring===1?.74:1;const col=Tcolor.map(cl=>cl*k*(.92+r()*.14));
    this.vert(P(a*scale,b0*scale,d),(x+a*scale)*.7+seed*.00124,(y+b0*scale)*.7+seed*.00061,col)
  }
  const top=this.vert(P(0,0,relief-wear*(.10+r()*.47)),x*.7+seed*.00124,y*.7+seed*.00061,Tcolor);
  const bottom=this.vert(P(0,0,-depth),x*.7,y*.7,Tcolor.map(v=>v*.45));const tri=(a,b,c)=>this.indices.push(a,b,c);
  for(let j=0;j<8;j++){const k=(j+1)%8;tri(bottom,start+k,start+j);tri(top,start+16+j,start+16+k);for(let ring=0;ring<2;ring++){const a=start+ring*8+j,b=start+ring*8+k;tri(a,b,b+8);tri(a,b+8,a+8)}}
  this.parts.push({role,first,count:this.indices.length/3-first,start,vertices:26,center:P(0,0,relief*.5),seed,z,depth,relief});this.roles[role]=(this.roles[role]||0)+1;
 }
 finish(){
  if(!this.parts.length)return null;const T=this.T,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,this.mat);m.name=this.name;m.castShadow=true;m.receiveShadow=true;m.userData.surfaceParts=this.parts;m.userData.roles=this.roles;this.parent.add(m);return m;
 }
}
export function makeRegion(T,parent,mat,frame,name){const u=frame.u.clone().normalize(),v=frame.v.clone().normalize(),n=frame.n.clone().normalize();if(u.clone().cross(v).dot(n)<.999)throw Error('invalid surface basis');return new Region(T,parent,mat,{origin:frame.origin.clone(),u,v,n},name)}
export function tiles(reg,layer,{W,H,seed=17,role='floor',row=[.6,1.2],width=[.68,1.8],gap=.03,relief=[.035,.10],depth=.10,wear=.08,color=[.8,.84,.78],plasterChance=0}){
 const r=rng(seed);let y=0,j=0;
 while(y<H-.035){let h=Math.min(H-y,mix(...row,r()));if(H-y-h<row[0]*.5)h=H-y;let x=0,i=0;
  while(x<W-.035){let w=Math.min(W-x,mix(...width,r()));if(W-x-w<width[0]*.44)w=W-x;const gx=gap*(.7+r()*.7),gy=gap*(.7+r()*.7),sx=x+w/2,sy=y+h/2,seed2=(seed*8191+j*1013+i*311)|0,hl=mix(...relief,r());if(w>gx+.06&&h>gy+.06){
    reg.plate({x:sx,y:sy,w:w-gx,h:h-gy,z:0,depth,relief:hl,wear,seed:seed2,role,color,bevel:.055+r()*.13});
    if(layer&&r()<plasterChance){let sw=(w-gx)*(.48+r()*.37),sh=(h-gy)*(.42+r()*.43);layer.plate({x:sx+(r()-.5)*(w-sw)*.7,y:sy+(r()-.5)*(h-sh)*.7,w:sw,h:sh,z:hl-.008,depth:.045,relief:.035+r()*.040,wear:.05,seed:seed2^923,role:'plaster-shell',color:[.75,.81,.72],bevel:.10+r()*.09})}
  }x+=w;i++}y+=h;j++}
}
export function extractPlate(T,mesh,face){
 const part=mesh.userData.surfaceParts?.find(p=>face>=p.first&&face<p.first+p.count);if(!part)return null;const g=mesh.geometry,k=part.start,geo=new T.BufferGeometry();for(const [name,a] of Object.entries(g.attributes)){let buf=a.array.slice(k*a.itemSize,(k+part.vertices)*a.itemSize);geo.setAttribute(name,new T.BufferAttribute(buf,a.itemSize,a.normalized))}geo.setIndex(Array.from(g.index.array.slice(part.first*3,(part.first+part.count)*3),i=>i-k));geo.computeBoundingBox();geo.computeBoundingSphere();return {mesh:new T.Mesh(geo,mesh.material),part}
}
export function topology(mesh){const g=mesh.geometry,ix=g.index.array,edges=new Map();for(let i=0;i<ix.length;i+=3){for(const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){let k=Math.min(a,b)+','+Math.max(a,b);edges.set(k,(edges.get(k)||0)+1)}}return{name:mesh.name,plates:mesh.userData.surfaceParts.length,roles:mesh.userData.roles,verts:g.attributes.position.count,triangles:ix.length/3,nonManifoldEdges:[...edges.values()].filter(x=>x!==2).length,rawBytes:Object.values(g.attributes).reduce((a,b)=>a+b.array.byteLength,ix.byteLength)}}
