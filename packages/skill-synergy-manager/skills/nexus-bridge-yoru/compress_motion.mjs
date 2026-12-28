import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const [source,output]=process.argv.slice(2);
if(!source||!output||path.resolve(source)===path.resolve(output)||fs.existsSync(output)) throw Error('Distinct new output required');
const deps=process.env.MESH_PREP_NODE_DEPS;
if(!deps) throw Error('Missing dependency directory');
const req=createRequire(path.resolve(deps,'package.json'));
const load=n=>import(pathToFileURL(req.resolve(n)).href);
const {NodeIO}=await load('@gltf-transform/core');
const {ALL_EXTENSIONS,EXTMeshoptCompression}=await load('@gltf-transform/extensions');
const {MeshoptEncoder,MeshoptDecoder}=await load('meshoptimizer');
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const original=fs.readFileSync(source);
const doc=await io.readBinary(original);
const root=doc.getRoot();
if(!root.listAnimations().length&&!root.listSkins().length) throw Error('Animated or skinned model required');
function snapshot(d){
 const r=d.getRoot(), acc=r.listAccessors(), nodes=r.listNodes();
 return JSON.stringify({
 accessors:acc.map(a=>[a.getType(),a.getComponentType(),a.getNormalized(),Buffer.from(a.getArray().buffer,a.getArray().byteOffset,a.getArray().byteLength).toString('base64')]),
 nodes:nodes.map(n=>[n.getName(),n.getMatrix(),n.listChildren().map(c=>nodes.indexOf(c))]),
 skins:r.listSkins().map(s=>[s.listJoints().map(j=>nodes.indexOf(j)),acc.indexOf(s.getInverseBindMatrices())]),
 animations:r.listAnimations().map(a=>[a.getName(),a.listChannels().map(c=>[nodes.indexOf(c.getTargetNode()),c.getTargetPath(),c.getSampler().getInterpolation(),acc.indexOf(c.getSampler().getInput()),acc.indexOf(c.getSampler().getOutput())])])
 });
}
const before=snapshot(doc);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
const bytes=await io.writeBinary(doc);
const decoded=await io.readBinary(bytes);
if(snapshot(decoded)!==before) throw Error('Decoded accessor or skeletal parity failed');
if(bytes.byteLength>=original.length) throw Error('No size reduction');
if(!fs.readFileSync(source).equals(original)) throw Error('Source changed');
fs.writeFileSync(output,bytes,{flag:'wx'});
console.log(JSON.stringify({status:'candidate_only',before:original.length,after:bytes.byteLength,next:'Independent model-space motion and visual parity; verify Meshopt decoder in game'}));
