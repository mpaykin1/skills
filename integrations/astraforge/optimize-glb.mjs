import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune} from '@gltf-transform/functions';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {validateGeneratedMesh} from './upstream/3d/server/mesh-validation.mjs';
export async function optimizeGLB(source,destination){
 if(resolve(source)===resolve(destination))throw Error('Original must be preserved');
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
 const original=await readFile(source);
 const before=validateGeneratedMesh(original);
 const doc=await io.readBinary(original);
 const signature=d=>{const r=d.getRoot();return JSON.stringify([r.listSkins().map(s=>s.listJoints().length),r.listAnimations().map(a=>[a.getName(),a.listChannels().length,a.listSamplers().map(s=>s.getInput().getCount())]),r.listMeshes().map(m=>m.listPrimitives().length)])};
 const sig=signature(doc);
 await doc.transform(dedup(),prune({keepAttributes:true,keepLeaves:true,keepSolidTextures:true}));
 const candidate=Buffer.from(await io.writeBinary(doc));
 const after=validateGeneratedMesh(candidate);
 if(signature(await io.readBinary(candidate))!==sig||before.triangles!==after.triangles)throw Error('Structural parity failed');
 if(candidate.length>=original.length)return {ok:false,reason:'No size improvement',beforeBytes:original.length,afterBytes:candidate.length};
 await mkdir(dirname(resolve(destination)),{recursive:true});
 await writeFile(destination,candidate,{flag:'wx'});
 return {ok:true,artifact:{path:destination},beforeBytes:original.length,afterBytes:candidate.length,originalPreserved:true,structuralParity:true,parityApproved:false};
}
