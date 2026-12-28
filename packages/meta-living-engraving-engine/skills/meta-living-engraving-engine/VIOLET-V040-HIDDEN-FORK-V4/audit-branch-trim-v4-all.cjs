'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const T=require('three');
const {MeshBVH}=require('three-mesh-bvh');
const {triangleContactWitness,withinAnyJoint}=require('./triangle-contact-witness.cjs');
const {trimHiddenRootPrefixes}=require('./root-hidden-prefix-trim.cjs');
const {trimHiddenBranchPrefixes}=require('./branch-hidden-prefix-trim.cjs');
function stats(){return {upstreamHitCallbacks:0,actualWitnessCallbacks:0,coplanarWitnessCallbacks:0,coplanarPolygonCallbacks:0,noncoplanarWitnessCallbacks:0,geometricNoContactAfterUpstream:0,unresolvedAfterUpstream:0,validJointWitnessCallbacks:0,unplannedWitnessCallbacks:0}}
function checked(t1,t2,line,st){if(!t1.intersectsTriangle(t2,line,true))return null;st.upstreamHitCallbacks++;const w=triangleContactWitness(t1,t2);if(w.kind==='none'){st.geometricNoContactAfterUpstream++;return null;}if(w.kind==='unresolved'){st.unresolvedAfterUpstream++;return w;}st.actualWitnessCallbacks++;if(w.coplanar){st.coplanarWitnessCallbacks++;if(w.kind==='polygon')st.coplanarPolygonCallbacks++;}else st.noncoplanarWitnessCallbacks++;return w;}
const donorLine=';const DONORS='+fs.readFileSync(path.join(__dirname,'donor-profiles-private.json'),'utf8')+';';
const generator=vm.runInNewContext(donorLine+'\n'+fs.readFileSync(path.join(__dirname,'forest-R2.js'),'utf8')+
  '\nVioletForest',{THREE:T});
const profiles=vm.runInNewContext(donorLine+'\nDONORS');

function wind(w,p,t) {
  const a=1.32*t+p;
  return [w*.077*Math.sin(a),0,w*.035*Math.cos(a*.72+p*.4)];
}
function shape(batch,span,owner,id) {
  const count=(span.steps+1)*span.sides;
  const pos=new Float32Array(batch.position.slice(span.first*3,(span.first+count)*3));
  const geo=new T.BufferGeometry();
  geo.setIndex(batch.index.slice(span.start,span.end).map(i=>i-span.first));
  geo.setAttribute('position',new T.BufferAttribute(pos.slice(),3));
  const tree=new MeshBVH(geo,{indirect:true});
  const box=tree.getBoundingBox(new T.Box3());
  return {span,owner,id,tree,box,geo,pos,flow:batch.motion.slice(span.first*3,(span.first+count)*3)};
}
const identity=new T.Matrix4(), line=new T.Line3();

function update(s,t) {
  const p=s.geo.attributes.position.array;
  for(let i=0;i<p.length;i+=3){
    const move=wind(s.flow[i],s.flow[i+1],t);
    for(let axis=0;axis<3;axis++)p[i+axis]=s.pos[i+axis]+move[axis];
  }
  s.tree.refit();
  s.tree.getBoundingBox(s.box);
}
function parentJoint(a,b) {
  const first=a.span.rings[0], last=a.span.rings.at(-1);
  if(a.span.parent===b.span)return a.span.endSocket?[first,last]:[first];
  if(b.span.kind==='trunk'&&a.span.kind==='arch'&&[0,1].includes(b.owner)){
    return [b.owner===0?first:last];
  }
  return [];
}
function jointRadius(s,p) {
  const ring=s.span.rings.reduce((closest,c,i,rings)=>
    c.distanceToSquared(p)<rings[closest].distanceToSquared(p)?i:closest,0);
  const offset=ring*s.span.sides*3;
  let radius=0;
  for(let i=0;i<s.span.sides;i++){
    const j=offset+i*3;
    radius=Math.max(radius,new T.Vector3().fromArray(s.pos,j).distanceTo(s.span.rings[ring]));
  }
  return radius;
}

function selfContacts(shapes) {
  const hits=[],st=stats();
  for(const s of shapes){
    const index=s.geo.index.array;
    const touching=s.tree.bvhcast(s.tree,identity,{intersectsTriangles(t1,t2,i,j){
      if(i>=j)return false;
      i=s.tree.resolveTriangleIndex(i);j=s.tree.resolveTriangleIndex(j);
      const ids=[index[3*i],index[3*i+1],index[3*i+2]];
      if(ids.includes(index[3*j])||ids.includes(index[3*j+1])||ids.includes(index[3*j+2]))return false;
      return !!checked(t1,t2,line,st);
    }});
    if(touching)hits.push(s.id);
  }
  return {count:hits.length,examples:hits.slice(0,12),allHits:hits,witnessStats:st};
}

function terrainContacts(shapes,terrain) {
  const contact={intentional:0,unplanned:0,examples:[]};
  for(const s of shapes) {
    if(!s.box.intersectsBox(terrain.box))continue;
    const hit=terrain.tree.bvhcast(s.tree,identity,{intersectsTriangles(t1,t2){
      return t1.intersectsTriangle(t2,line,true);
    }});
    if(!hit)continue;
    if(s.span.kind==='root'||s.span.kind==='trunk')contact.intentional++;
    else{
      contact.unplanned++;
      if(contact.examples.length<12)contact.examples.push(s.id);
    }
  }
  return contact;
}
const ground=new T.PlaneGeometry(100,100,100,100).rotateX(-Math.PI/2);
const vertices=ground.attributes.position;
for(let i=0;i<vertices.count;i++)vertices.setY(i,generator.terrainVertex(Math.round(vertices.getX(i)),Math.round(vertices.getZ(i))));
const groundTree=new MeshBVH(ground,{indirect:true});
const terrain={tree:groundTree,box:groundTree.getBoundingBox(new T.Box3())};

function scan(shapes,dynamic) {
  const ordered=shapes.slice().sort((a,b)=>a.box.min.x-b.box.min.x);
  const out={candidatePairs:0,jointPairs:0,unplannedPairs:0,examples:[],allUnplannedPairs:[],allJointPairs:[],witnessStats:stats()};
  for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++){
    const a=ordered[i],b=ordered[j];
    if(b.box.min.x>a.box.max.x)break;
    if(!a.box.intersectsBox(b.box)||Boolean(a.dynamic||b.dynamic)!==dynamic)continue;
    out.candidatePairs++;
    const joint=[...parentJoint(a,b),...parentJoint(b,a)].map(p=>({p,r:jointRadius(a,p)+jointRadius(b,p)}));
    let contact=false,unplanned=false;
    a.tree.bvhcast(b.tree,identity,{intersectsTriangles(t1,t2){
      const w=checked(t1,t2,line,out.witnessStats);if(!w)return false;
      contact=true;
      // Identical source joint radii: ALL vertices of a true overlap polygon/segment
      // must lie in an original permitted convex sphere. No thresholds widened.
      if(withinAnyJoint(w,joint)){out.witnessStats.validJointWitnessCallbacks++;return false;}
      unplanned=true;out.witnessStats.unplannedWitnessCallbacks++;
      return true;
    }});
    if(!contact)continue;
    if(!unplanned){out.jointPairs++;out.allJointPairs.push([a.id,b.id].sort());continue;}
    out.unplannedPairs++;out.allUnplannedPairs.push([a.id,b.id].sort());
    if(out.examples.length<12)out.examples.push([a.id,b.id]);
  }
  return out;
}

const results=[];
for(const seed of [45173,7,920104]){
  const world=generator.generate(seed,profiles);
  const trim=trimHiddenRootPrefixes(world),branchTrim=trimHiddenBranchPrefixes(world);
  const staticShapes=[...world.grove.map(t=>[t.wood,t.id]),[world.arch,'arch']]
    .flatMap(([batch,owner])=>batch.spans.map((span,i)=>shape(batch,span,owner,owner+':'+span.kind+':'+i)));
  const moving=world.vines.spans.map((span,i)=>Object.assign(shape(world.vines,span,'vines','vine:'+i),{dynamic:true}));
  const report={seed,trim,branchTrim,staticSpans:staticShapes.length,movingSpans:moving.length,static:scan(staticShapes,false),staticSelf:selfContacts(staticShapes),
    terrain:terrainContacts(staticShapes,terrain),samples:[]};
  for(const t of [0,1,2,3,4,5]){
    for(const s of moving)update(s,t);
    report.samples.push({t,...scan([...staticShapes,...moving],true),
      self:selfContacts(moving),terrain:terrainContacts(moving,terrain)});
  }
  results.push(report);
  console.log(seed,report.static.unplannedPairs,report.samples.map(s=>s.unplannedPairs));
}
fs.writeFileSync(path.join(__dirname,'evidence','branch-trim-v4-all.json'),JSON.stringify(results,null,2)+'\n');
