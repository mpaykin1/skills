import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const [source,candidate,contactFile]=process.argv.slice(2);
if(!source||!candidate||!contactFile) throw Error('Usage: source.glb candidate.glb contacts.json');
const deps=process.env.MESH_PREP_NODE_DEPS;
if(!deps) throw Error('Missing dependency directory');
const req=createRequire(path.resolve(deps,'package.json'));
const {NodeIO}=await import(pathToFileURL(req.resolve('@gltf-transform/core')).href);
const {ALL_EXTENSIONS}=await import(pathToFileURL(req.resolve('@gltf-transform/extensions')).href);
const {MeshoptDecoder}=await import(pathToFileURL(req.resolve('meshoptimizer')).href);
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const [a,b]=await Promise.all([io.read(source),io.read(candidate)]);
const contacts=JSON.parse(fs.readFileSync(contactFile,'utf8'));
if(!Array.isArray(contacts)||!contacts.length||contacts.some(x=>typeof x!=='string'||!x)) throw Error('Explicit contact bone names required');
function capture(d){
 const r=d.getRoot(), nodes=r.listNodes(), skins=r.listSkins(), clips=r.listAnimations();
 if(!skins.length||!clips.length) throw Error('Animated skeletal asset required');
 const joints=[...new Set(skins.flatMap(s=>s.listJoints()))];
 const names=joints.map(n=>n.getName());
 if(names.some(n=>!n)||new Set(names).size!==names.length||contacts.some(n=>!names.includes(n))) throw Error('Unique named joints and all contacts required');
 return {nodes,joints,names,clips};
}
const A=capture(a),B=capture(b);
if(JSON.stringify(A.names)!==JSON.stringify(B.names)||A.clips.length!==B.clips.length) throw Error('Skeleton or clip mismatch');
function signature(d,c){
 const r=d.getRoot(), nodes=r.listNodes();
 return c.listChannels().map(ch=>{
 const s=ch.getSampler(),i=s.getInput(),o=s.getOutput();
 return [nodes.indexOf(ch.getTargetNode()),ch.getTargetPath(),s.getInterpolation(),Array.from(i.getArray()),Array.from(o.getArray())];
 });
}
function rig(d){
 const r=d.getRoot(),ns=r.listNodes();
 return {nodes:ns.map(n=>[n.getName(),n.getMatrix(),n.listChildren().map(c=>ns.indexOf(c))]),skins:r.listSkins().map(s=>[s.listJoints().map(j=>ns.indexOf(j)),Array.from(s.getInverseBindMatrices()?.getArray()??[])])};
}
if(JSON.stringify(rig(a))!==JSON.stringify(rig(b))) throw Error('Rest transforms or inverse bind matrices changed');
for(let i=0;i<A.clips.length;i++){
 const x=A.clips[i],y=B.clips[i];
 if(x.getName()!==y.getName()||JSON.stringify(signature(a,x))!==JSON.stringify(signature(b,y))) throw Error('Animation timeline or values changed');
}
console.log(JSON.stringify({status:'exact_skeletal_input_parity',clips:A.clips.length,joints:A.names.length,contacts,model_space_sampling:'pending',solid_motion_guard:'required',publication:'blocked_until_independent_playback'}));
