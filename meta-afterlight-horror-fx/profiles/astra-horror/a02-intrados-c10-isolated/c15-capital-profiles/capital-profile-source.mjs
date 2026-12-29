// C15: real recut stone molding tiers in the original pier capitals, no new meshes or light.
// Only source SIDE faces are recut. Original top/bottom triangles, all source prefixes and
// actual masonry material/transform remain byte-exact. Off restores the original geometry.
export function installCapitalProfiles(T,root,{enabled=true}={}){
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),point=(g,i)=>V().fromBufferAttribute(g.attributes.position,i);
  const chosen=[],profiles=[
    {owner:'arcade pier 2',name:'weathered ashlar',ordinal:5,kind:'deep cyma and eroded neck',levels:[0,.10,.21,.37,.50,.66,.81,.93,1],depth:[0,0,.011,.045,.050,.040,.008,0,0],phase:2.11},
    {owner:'arcade pier 3',name:'weathered ashlar',ordinal:5,kind:'shallower asymmetric double bevel',levels:[0,.11,.25,.41,.50,.59,.74,.89,1],depth:[0,0,.022,.037,.034,.032,.014,0,0],phase:5.21},
    {owner:'near floodgate right eroded stone pier',name:'chipped moulded pier band',ordinal:2,kind:'separate worn scotia neck',levels:[0,.12,.27,.43,.50,.64,.79,.91,1],depth:[0,0,.019,.052,.057,.038,.008,0,0],phase:1.73}
  ];
  root.updateMatrixWorld(true);
  for(const def of profiles){
    const owner=root.getObjectByName(def.owner),q=owner?.children.filter(o=>o.name===def.name)[def.ordinal];
    if(!q||!q.geometry.index||q.geometry.type!=='BoxGeometry'||!q.geometry.parameters||q.material?.userData?.std08?.role!=='limestone')throw Error('named original C15 molding no longer exact');
    const src=q.geometry,par=src.parameters,at=src.attributes,orig=at.position.count,faces=src.index.array,w=par.width,h=par.height,d=par.depth;
    if(par.widthSegments!==par.depthSegments||![1,2].includes(par.widthSegments)||par.heightSegments!==par.widthSegments||src.groups.length!==6||orig!==(par.widthSegments===2?54:24))throw Error('source stone face topology changed '+def.owner);
    // Match the original pre-jitter grid levels only. The generated points continue to lie
    // on the actual, already weathered, individual source triangles prior to displacement.
    function station(p){let u=p.y/h+.5;return par.heightSegments===1?(u<.5?0:1):(u<.25?0:u>.75?1:.5);}
    const arrays={};for(const [k,a] of Object.entries(at))arrays[k]=Array.from(a.array);
    const index=[],groupInfo=[],removed=[],retained=[],movements=new Map();
    const key=p=>p.toArray().map(a=>a.toFixed(10)).join(',');
    function lerp(a,b,t){if(key(a.p)>key(b.p))[a,b]=[b,a];const v=(t-a.t)/(b.t-a.t);return {p:a.p.clone().lerp(b.p,v),t,w:a.w.map((x,j)=>x+(b.w[j]-x)*v)}}
    function clip(poly,t,above){const out=[],eps=1e-10;for(let k=0;k<poly.length;k++){
      const a=poly[k],b=poly[(k+1)%poly.length],x=(a.t-t)*(above?1:-1),y=(b.t-t)*(above?1:-1);
      if(x>=-eps)out.push(a);if((x>eps&&y< -eps)||(x< -eps&&y>eps))out.push(lerp(a,b,t));
    }return out.filter((v,j)=>!j||v.p.distanceToSquared(out[j-1].p)>1e-19);}
    function nominalDepth(t){for(let i=1;i<def.levels.length;i++)if(t<=def.levels[i]+1e-10){const f=(t-def.levels[i-1])/(def.levels[i]-def.levels[i-1]);return Math.max(0,def.depth[i-1]+(def.depth[i]-def.depth[i-1])*f);}return 0;}
    function displace(v){
      let depth=nominalDepth(v.t);const p=v.p.clone();if(depth<1e-10)return {...v,new:p,depth:0};
      const theta=Math.atan2(p.z/(d*.5),p.x/(w*.5)); // unequal naturally eroded sectors, no identical profiles
      const variation=.90+.09*Math.sin(theta*3+def.phase)+.06*Math.sin(theta*7-def.phase)+.04*Math.sin(v.t*15+theta*2);
      depth*=variation;let x=p.x/(w*.5),z=p.z/(d*.5);
      p.x-=depth*x;p.z-=depth*z;
      const out={...v,new:p,depth};movements.set(key(v.p),{before:v.p.toArray(),after:p.toArray(),t:v.t,depth});
      return out;
    }
    function append(v,ids,n){
      let i=arrays.position.length/3;
      for(const [k,a]of Object.entries(at)){
        if(k==='position'){arrays[k].push(...v.new.toArray());continue}
        if(k==='legacyRest'){arrays[k].push(...v.new.clone().applyMatrix4(q.matrixWorld).toArray());continue}
        if(k==='normal'&&n){arrays[k].push(...n.toArray());continue}
        for(let j=0;j<a.itemSize;j++){let val=0;for(let k0=0;k0<3;k0++)val+=v.w[k0]*a.array[ids[k0]*a.itemSize+j];arrays[k].push(val)}
      }return i;
    }
    for(const [gi,group] of src.groups.entries()){
      const start=index.length,cap=gi===2||gi===3;
      for(let k=group.start;k<group.start+group.count;k+=3){
        const ids=Array.from(faces.slice(k,k+3));
        if(cap){index.push(...ids);retained.push(...ids);continue}
        removed.push(k/3);
        const verts=ids.map((id,j)=>{let p=point(src,id);return {p,t:station(p),w:[0,1,2].map(x=>j===x?1:0)};});
        const ref=verts[1].p.clone().sub(verts[0].p).cross(verts[2].p.clone().sub(verts[0].p));
        for(let i=1;i<def.levels.length;i++){
          let poly=clip(clip(verts,def.levels[i-1],true),def.levels[i],false);
          if(poly.length>1&&poly[0].p.distanceToSquared(poly.at(-1).p)<1e-19)poly.pop();
          if(poly.length<3)continue;
          poly=poly.map(displace);
          for(let j=1;j+1<poly.length;j++){
            const tri=[poly[0],poly[j],poly[j+1]],a=tri[0].new,b=tri[1].new,c=tri[2].new;
            let n=b.clone().sub(a).cross(c.clone().sub(a));if(n.lengthSq()<1e-17)continue;
            if(n.dot(ref)<=0)throw Error('side face inversion '+def.owner+' '+k/3);
            n.normalize();index.push(...tri.map(v=>append(v,ids,tri.some(u=>u.depth>0)?n:null)));
          }
        }
      }groupInfo.push({start,count:index.length-start,materialIndex:group.materialIndex});
    }
    const dst=new T.BufferGeometry();for(const [k,a] of Object.entries(at))dst.setAttribute(k,new T.BufferAttribute(new a.array.constructor(arrays[k]),a.itemSize,a.normalized));
    dst.setIndex(index);for(const g of groupInfo)dst.addGroup(g.start,g.count,g.materialIndex);
    dst.computeBoundingBox();dst.computeBoundingSphere();
    const r={...def,position:q.position.toArray(),sourceParameters:{...par},oldVertices:orig,vertices:dst.attributes.position.count,oldTriangles:faces.length/3,newTriangles:index.length/3,removedSideTriangles:removed,retainedCapTriplets:retained,actualDisplacedPoints:[...movements.values()]};
    chosen.push({o:q,src,dst,r});if(enabled)q.geometry=dst;
  }
  let active=!!enabled;
  return {chosen,mode(v){active=!!v;for(const q of chosen)q.o.geometry=active?q.dst:q.src;return active;},probe(){return{scope:'actual three original limestone neck tiers, true different recut profiles; no new meshes; plinth/vegetation excluded',enabled:active,records:chosen.map(q=>q.r)}}};
}
