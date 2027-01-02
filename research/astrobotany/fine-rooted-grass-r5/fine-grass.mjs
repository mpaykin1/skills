// Same sixteen source-sampled root sites; two distinct blades per root.
// 32 x 4 triangles = 128, no additional triangle budget versus the previous 16 x 8.
export function buildFineGrass(T,prior){
 const p=[],uv=[],offset=[],ix=[],roots=prior.userData.roots;
 for(let j=0;j<16;j++)for(let b=0;b<2;b++){
  const [rx,rz]=roots[j],a=j*2.39996323+b*1.37+.31*Math.sin(j*1.31+b),
   h=1.045*((b===0?.44:.30)+(.10+(b===0?.09:.06))*(.5+.5*Math.sin(j*1.21+b*2.4))),
   lean=(b===0?.13:.24)+.09*(.5+.5*Math.cos(j*1.77+b)), 
   width=1.43*((b===0?.019:.014)+.008*(.5+.5*Math.cos(j*2.39+b))),
   crook=.27*Math.sin(j*1.39+b*2.7),
   start=p.length/3;
  const add=(t,w)=>{let yaw=a+crook*t,run=lean*t*t; p.push(rx+Math.cos(yaw)*run-Math.sin(yaw)*w,h*t,rz+Math.sin(yaw)*run+Math.cos(yaw)*w);uv.push(j/15,t);offset.push(rx,rz)};
  add(0,0);add(.25,-width*.82);add(.25,width);add(.66,-width*.52);add(.66,width*.65);add(1,0);
  ix.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4,start+3,start+5,start+4);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('agRoot',new T.Float32BufferAttribute(offset,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();g.userData.roots=roots;return g;
}

// Shared static vertex/index buffers; per-macro mutable instanced heights remain separate.
// All sharing views must have a common lifetime: never dispose one while another is active.
export function bindFineMacro(T,prototype,heights){
 if(!prototype?.index||!prototype.boundingSphere||heights.length!==4)throw Error('invalid fine prototype or height channels');
 if(heights.some(a=>!a?.isInstancedBufferAttribute||a.itemSize!==4||!a.array||a.array.length!==heights[0].array.length))throw Error('invalid height channels');
 const g=new T.BufferGeometry();for(const [k,a] of Object.entries(prototype.attributes))g.setAttribute(k,a);g.setIndex(prototype.index);g.boundingSphere=prototype.boundingSphere.clone();heights.forEach((a,k)=>g.setAttribute('agHeight'+k,a));return g;
}
