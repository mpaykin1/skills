const fs=require('fs'),vm=require('vm'),T=require('three'),{MeshBVH}=require('three-mesh-bvh'),{triangleContactWitness,withinAnyJoint}=require('./triangle-contact-witness.cjs'),{trimHiddenRootPrefixes}=require('./root-hidden-prefix-trim.cjs'),{trimHiddenBranchPrefixes}=require('./branch-hidden-prefix-trim-v3-rejected.cjs');
const profiles=JSON.parse(fs.readFileSync('./donor-profiles-private.json','utf8')),gen=vm.runInNewContext(fs.readFileSync('./forest-R2.js','utf8')+'\nVioletForest',{THREE:T});
const identity=new T.Matrix4(),line=new T.Line3();
function shape(b,s){const n=(s.steps+1)*s.sides,pos=new Float32Array(b.position.slice(s.first*3,(s.first+n)*3)),g=new T.BufferGeometry();g.setIndex(b.index.slice(s.start,s.end).map(i=>i-s.first));g.setAttribute('position',new T.BufferAttribute(pos.slice(),3));const tree=new MeshBVH(g,{indirect:true});return {s,geo:g,tree,pos,flow:b.motion.slice(s.first*3,(s.first+n)*3)};}
function update(x,t){const p=x.geo.attributes.position.array;for(let i=0;i<p.length;i+=3){let w=x.flow[i],a=1.32*t+x.flow[i+1];p[i]=x.pos[i]+w*.077*Math.sin(a);p[i+1]=x.pos[i+1];p[i+2]=x.pos[i+2]+w*.035*Math.cos(a*.72+x.flow[i+1]*.4);}x.tree.refit();}
function radius(x,p){const ring=x.s.rings.reduce((c,q,i,rs)=>q.distanceToSquared(p)<rs[c].distanceToSquared(p)?i:c,0),off=ring*x.s.sides*3;let r=0;for(let k=0;k<x.s.sides;k++)r=Math.max(r,new T.Vector3().fromArray(x.pos,off+k*3).distanceTo(x.s.rings[ring]));return r;}
const out=[];
for(const mode of ['v2','v3']){
 const world=gen.generate(7,profiles);trimHiddenRootPrefixes(world);if(mode==='v3')trimHiddenBranchPrefixes(world);
 const bb=world.grove.find(t=>t.id===7).wood,ss=bb.spans[7],vs=world.vines.spans[403],a=shape(bb,ss),b=shape(world.vines,vs),direct=vs.parent===ss;
 const joint=direct?[vs.rings[0],...(vs.endSocket?[vs.rings.at(-1)]:[])].map(p=>({p,r:radius(a,p)+radius(b,p)})):[];
 const rows=[];for(const t of [0,1,2,3,4,5]){
  update(b,t);let same=0,unplanned=0,caps=0,side=0,ex=[];
  a.tree.bvhcast(b.tree,identity,{intersectsTriangles(t1,t2,i,j){
   if(!t1.intersectsTriangle(t2,line,true))return false;const w=triangleContactWitness(t1,t2);if(w.kind==='none')return false;
   if(withinAnyJoint(w,joint)){same++;return false;}
   unplanned++;i=a.tree.resolveTriangleIndex(i);j=b.tree.resolveTriangleIndex(j);const sideCount=ss.steps*ss.sides*2,newCap=i>=sideCount&&(i-sideCount)%2===0;if(newCap)caps++;else side++;
   if(ex.length<6)ex.push({branchTriangle:i,vineTriangle:j,newHiddenStartCap:newCap,kind:w.kind,points:w.points?.length});
   return false;
  }});rows.push({t,allowed:same,unplanned,caps,side,ex});
 }
 out.push({mode,directParent:direct,branchSteps:ss.steps,vineKind:vs.kind,rows});
}
fs.writeFileSync('./evidence/branch-v3-negative-target-pair-diagnostic.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));
